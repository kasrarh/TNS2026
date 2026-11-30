import { NextRequest, NextResponse } from "next/server";
import {
  PRE_SUMMIT_VIDEO_UPLOAD,
  cleanSponsorAnswers,
  validateSponsorAnswers,
  type FileAnswer,
} from "@/lib/sponsorForms";
import { getSponsorByToken, sponsorCollections } from "@/lib/sponsorServer";

const fail = (error: string, status: number, extra?: Record<string, unknown>) =>
  NextResponse.json({ error, ...extra }, { status });

/** Step 2 of the Pre-Summit Video form: saves the video once the abstract is approved. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    const sponsor = await getSponsorByToken(token);
    if (!sponsor) return fail("This link is no longer active.", 404);
    if (sponsor.locked) {
      return fail(
        "Your forms are now closed for editing. Please contact the True North Spatial 2027 team.",
        403
      );
    }

    const { submissions } = await sponsorCollections();
    const step1 = await submissions.findOne({ sponsorId: sponsor._id, form: "pre-summit-video" });
    if (!step1 || step1.approval !== "approved") {
      return fail("The video upload opens once the Chair has approved your abstract.", 403);
    }

    const body = (await request.json()) as Record<string, unknown>;
    const rawAnswers =
      body.answers && typeof body.answers === "object"
        ? (body.answers as Record<string, unknown>)
        : {};
    const answers = cleanSponsorAnswers(PRE_SUMMIT_VIDEO_UPLOAD, sponsor.tier, rawAnswers);
    const fieldErrors = validateSponsorAnswers(PRE_SUMMIT_VIDEO_UPLOAD, sponsor.tier, answers);
    if (Object.keys(fieldErrors).length > 0) {
      return fail("Please complete the highlighted fields.", 400, { fieldErrors });
    }

    const english = answers.englishVideo as FileAnswer;
    const french = answers.frenchVideo as FileAnswer;
    const now = new Date();

    await submissions.updateOne(
      { _id: step1._id },
      {
        $set: {
          step2: {
            englishVideo: english,
            frenchVideo: french.files.length > 0 || french.link ? french : null,
            submittedAt: now,
          },
          files: [
            // Keep step-1 files, replace any earlier videos.
            ...step1.files.filter((f) => f.field !== "englishVideo" && f.field !== "frenchVideo"),
            ...english.files.map((f) => ({ field: "englishVideo", ...f })),
            ...french.files.map((f) => ({ field: "frenchVideo", ...f })),
          ],
          updatedAt: now,
        },
      }
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error saving pre-summit video:", error);
    return fail("We could not save your video. Please try again.", 500);
  }
}
