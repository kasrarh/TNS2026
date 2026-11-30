import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { requireAdmin } from "@/lib/auth/adminSession";
import type {
  SponsorApprovalStatus,
  SponsorFormSubmission2027Document,
} from "@/lib/db/schema";
import { sponsorCollections } from "@/lib/sponsorServer";

const NOTES_MAX_CHARS = 5000;
const APPROVALS: readonly SponsorApprovalStatus[] = ["pending", "approved", "declined"];

/**
 * Updates one sponsor submission. Admin only. Body may include:
 * approval ("pending" | "approved" | "declined", Pre-Summit Video only) and notes.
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

    const { submissions } = await sponsorCollections();
    const _id = new ObjectId(id);
    const existing = await submissions.findOne({ _id }, { projection: { form: 1 } });
    if (!existing) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 });
    }

    const body = (await request.json()) as Record<string, unknown>;
    const now = new Date();
    const set: Partial<SponsorFormSubmission2027Document> = {};

    if (body.approval !== undefined) {
      if (existing.form !== "pre-summit-video") {
        return NextResponse.json({ error: "Only the Pre-Summit Video needs approval" }, { status: 400 });
      }
      if (!APPROVALS.includes(body.approval as SponsorApprovalStatus)) {
        return NextResponse.json({ error: "Invalid approval" }, { status: 400 });
      }
      set.approval = body.approval as SponsorApprovalStatus;
      set.approvedAt = body.approval === "approved" ? now : null;
    }
    if (body.notes !== undefined) {
      if (typeof body.notes !== "string") {
        return NextResponse.json({ error: "Invalid notes" }, { status: 400 });
      }
      set.notes = body.notes.slice(0, NOTES_MAX_CHARS);
    }
    if (Object.keys(set).length === 0) {
      return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
    }

    const updated = await submissions.findOneAndUpdate(
      { _id },
      { $set: set },
      { returnDocument: "after" }
    );
    if (!updated) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      submission: {
        ...updated,
        _id: updated._id.toString(),
        sponsorId: updated.sponsorId.toString(),
        notes: updated.notes ?? "",
      },
    });
  } catch (error) {
    console.error("Error updating sponsor submission:", error);
    return NextResponse.json({ error: "Failed to update submission" }, { status: 500 });
  }
}
