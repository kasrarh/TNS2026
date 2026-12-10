import { NextRequest, NextResponse } from "next/server";
import { isValidEmail } from "@/lib/abstractForm";
import { requireAdmin } from "@/lib/auth/adminSession";
import { normalizeEmail } from "@/lib/db/roles";
import type { Sponsor2027Document } from "@/lib/db/schema";
import { isTierSlug } from "@/lib/sponsorForms";
import { newSponsorToken, sponsorCollections, summarize } from "@/lib/sponsorServer";

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** Every sponsor with a summary of their submissions. Admin only. */
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const { sponsors, submissions } = await sponsorCollections();
    const [allSponsors, allSubmissions] = await Promise.all([
      sponsors.find({}).sort({ companyName: 1 }).toArray(),
      submissions.find({}, { projection: { answers: 0, files: 0 } }).toArray(),
    ]);

    return NextResponse.json({
      success: true,
      sponsors: allSponsors.map((s) => ({
        ...s,
        _id: s._id.toString(),
        submissions: allSubmissions
          .filter((sub) => sub.sponsorId.equals(s._id))
          .map((sub) => summarize({ ...sub, answers: {}, files: [] })),
      })),
    });
  } catch (error) {
    console.error("Error fetching sponsors:", error);
    return NextResponse.json({ error: "Failed to fetch sponsors" }, { status: 500 });
  }
}

/** Adds a sponsor and creates their private link. Admin only. */
export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const companyName = str(body.companyName);
    const tier = str(body.tier);
    const contactName = str(body.contactName);
    const contactEmail = str(body.contactEmail);

    const fieldErrors: Record<string, string> = {};
    if (!companyName) fieldErrors.companyName = "Required.";
    if (!isTierSlug(tier)) fieldErrors.tier = "Choose a tier.";
    if (!contactName) fieldErrors.contactName = "Required.";
    if (!isValidEmail(contactEmail)) fieldErrors.contactEmail = "Enter a valid email address.";
    if (Object.keys(fieldErrors).length > 0) {
      return NextResponse.json({ error: "Please fix the highlighted fields.", fieldErrors }, { status: 400 });
    }

    const now = new Date();
    const sponsor: Sponsor2027Document = {
      companyName,
      tier,
      contactName,
      contactEmail: normalizeEmail(contactEmail),
      token: newSponsorToken(),
      active: true,
      locked: false,
      guestPassesOpen: false,
      guestPassesRemaining: null,
      notes: "",
      createdAt: now,
      updatedAt: now,
    };

    const { sponsors } = await sponsorCollections();
    const result = await sponsors.insertOne(sponsor);
    return NextResponse.json(
      { success: true, sponsor: { ...sponsor, _id: result.insertedId.toString(), submissions: [] } },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating sponsor:", error);
    return NextResponse.json({ error: "Failed to create sponsor" }, { status: 500 });
  }
}
