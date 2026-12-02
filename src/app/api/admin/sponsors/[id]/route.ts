import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { isValidEmail } from "@/lib/abstractForm";
import { requireAdmin } from "@/lib/auth/adminSession";
import { normalizeEmail } from "@/lib/db/roles";
import type { Sponsor2027Document } from "@/lib/db/schema";
import { guestPassAllowance, isTierSlug } from "@/lib/sponsorForms";
import { newSponsorToken, sponsorCollections } from "@/lib/sponsorServer";

const NOTES_MAX_CHARS = 5000;

/**
 * Updates one sponsor. Admin only. Body may include any of:
 * companyName, contactName, contactEmail, tier, notes, locked, active,
 * guestPassesOpen, guestPassesRemaining (number or null), regenerateToken.
 *
 * Changing the tier never deletes submissions or answers: forms the new tier
 * does not include are hidden from the sponsor but kept, and come back if the
 * tier is changed back.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid id" }, { status: 400 });
    }

    const { sponsors, submissions } = await sponsorCollections();
    const _id = new ObjectId(id);
    const existing = await sponsors.findOne({ _id });
    if (!existing) {
      return NextResponse.json({ error: "Sponsor not found" }, { status: 404 });
    }

    const body = (await request.json()) as Record<string, unknown>;
    const set: Partial<Sponsor2027Document> = { updatedAt: new Date() };
    const bad = (error: string) => NextResponse.json({ error }, { status: 400 });

    for (const key of ["companyName", "contactName"] as const) {
      if (body[key] === undefined) continue;
      const value = typeof body[key] === "string" ? (body[key] as string).trim() : "";
      if (!value) return bad(`${key} cannot be empty`);
      set[key] = value;
    }
    if (body.contactEmail !== undefined) {
      if (typeof body.contactEmail !== "string" || !isValidEmail(body.contactEmail)) {
        return bad("Enter a valid email address");
      }
      set.contactEmail = normalizeEmail(body.contactEmail);
    }
    if (body.notes !== undefined) {
      if (typeof body.notes !== "string") return bad("Invalid notes");
      set.notes = body.notes.slice(0, NOTES_MAX_CHARS);
    }
    for (const key of ["locked", "active", "guestPassesOpen"] as const) {
      if (body[key] === undefined) continue;
      if (typeof body[key] !== "boolean") return bad(`Invalid ${key}`);
      set[key] = body[key] as boolean;
    }
    if (body.tier !== undefined && body.tier !== existing.tier) {
      if (!isTierSlug(body.tier)) return bad("Choose a valid tier");
      set.tier = body.tier;
      // A guest-pass limit above the new tier's allowance is lowered to it.
      const max = guestPassAllowance(body.tier);
      if (existing.guestPassesRemaining !== null && existing.guestPassesRemaining > max) {
        set.guestPassesRemaining = max;
      }
    }
    if (body.guestPassesRemaining !== undefined) {
      const value = body.guestPassesRemaining;
      const tier = set.tier ?? existing.tier;
      const max = isTierSlug(tier) ? guestPassAllowance(tier) : 0;
      if (value !== null && (!Number.isInteger(value) || (value as number) < 0 || (value as number) > max)) {
        return bad(`Guest passes remaining must be a whole number from 0 to ${max}`);
      }
      set.guestPassesRemaining = value as number | null;
    }
    if (body.regenerateToken === true) {
      set.token = newSponsorToken();
    }

    const updated = await sponsors.findOneAndUpdate(
      { _id },
      { $set: set },
      { returnDocument: "after" }
    );
    if (!updated) {
      return NextResponse.json({ error: "Sponsor not found" }, { status: 404 });
    }

    // Submissions carry a copy of the company name and tier.
    if (set.companyName && set.companyName !== existing.companyName) {
      await submissions.updateMany({ sponsorId: _id }, { $set: { companyName: set.companyName } });
    }
    if (set.tier) {
      await submissions.updateMany({ sponsorId: _id }, { $set: { tier: set.tier } });
    }

    return NextResponse.json({
      success: true,
      sponsor: { ...updated, _id: updated._id.toString() },
    });
  } catch (error) {
    console.error("Error updating sponsor:", error);
    return NextResponse.json({ error: "Failed to update sponsor" }, { status: 500 });
  }
}
