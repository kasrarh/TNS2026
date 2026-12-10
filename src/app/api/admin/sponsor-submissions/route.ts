import { NextRequest, NextResponse } from "next/server";
import { ObjectId, type Filter } from "mongodb";
import { requireAdmin } from "@/lib/auth/adminSession";
import type { SponsorFormSubmission2027Document } from "@/lib/db/schema";
import { getSponsorForm } from "@/lib/sponsorForms";
import { sponsorCollections } from "@/lib/sponsorServer";

/**
 * Full sponsor form submissions, oldest first. Admin only.
 * Filter with ?sponsorId=… and/or ?form=… (at least one is required).
 */
export async function GET(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const sponsorId = request.nextUrl.searchParams.get("sponsorId");
    const form = request.nextUrl.searchParams.get("form");

    const filter: Filter<SponsorFormSubmission2027Document> = {};
    if (sponsorId) {
      if (!ObjectId.isValid(sponsorId)) {
        return NextResponse.json({ error: "Invalid sponsorId" }, { status: 400 });
      }
      filter.sponsorId = new ObjectId(sponsorId);
    }
    if (form) {
      if (!getSponsorForm(form)) {
        return NextResponse.json({ error: "Unknown form" }, { status: 400 });
      }
      filter.form = form;
    }
    if (!sponsorId && !form) {
      return NextResponse.json({ error: "Give a sponsorId or a form" }, { status: 400 });
    }

    const { submissions } = await sponsorCollections();
    const rows = await submissions.find(filter).sort({ submittedAt: 1 }).toArray();

    return NextResponse.json({
      success: true,
      submissions: rows.map((s) => ({
        ...s,
        _id: s._id.toString(),
        sponsorId: s.sponsorId.toString(),
        notes: s.notes ?? "",
      })),
    });
  } catch (error) {
    console.error("Error fetching sponsor submissions:", error);
    return NextResponse.json({ error: "Failed to fetch submissions" }, { status: 500 });
  }
}
