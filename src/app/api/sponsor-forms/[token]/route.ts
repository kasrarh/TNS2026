import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import {
  ABSTRACT_ALLOWANCE,
  allFields,
  cleanSponsorAnswers,
  isFieldVisible,
  collectFiles,
  getSponsorForm,
  validateSponsorAnswers,
} from "@/lib/sponsorForms";
import type { SponsorFormSubmission2027Document } from "@/lib/db/schema";
import {
  getSponsorByToken,
  sponsorCollections,
  sponsorOverrides,
} from "@/lib/sponsorServer";

const fail = (error: string, status: number, extra?: Record<string, unknown>) =>
  NextResponse.json({ error, ...extra }, { status });

/**
 * Saves one of the sponsor's forms. Company name and tier always come from
 * the sponsor record behind the token, never from the request.
 * Body: { form, submissionId?, answers }
 */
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

    const body = (await request.json()) as Record<string, unknown>;
    const form = getSponsorForm(body.form);
    if (!form || !form.tiers.includes(sponsor.tier)) {
      return fail("This form is not part of your sponsorship.", 400);
    }
    if (form.opensLater && !sponsor.guestPassesOpen) {
      return fail("This form is not open yet.", 403);
    }

    const tier = sponsor.tier;
    const overrides = sponsorOverrides(sponsor);
    const rawAnswers =
      body.answers && typeof body.answers === "object"
        ? { ...(body.answers as Record<string, unknown>) }
        : {};
    rawAnswers.companyName = sponsor.companyName;

    const answers = cleanSponsorAnswers(form, tier, rawAnswers, overrides);
    const fieldErrors = validateSponsorAnswers(form, tier, answers, overrides);
    if (Object.keys(fieldErrors).length > 0) {
      return fail("Please complete the highlighted fields.", 400, { fieldErrors });
    }

    const { submissions } = await sponsorCollections();
    const now = new Date();
    const fields = {
      tier,
      companyName: sponsor.companyName,
      contact: {
        name: answers.contactName as string,
        email: answers.contactEmail as string,
      },
      answers,
      files: collectFiles(form, tier, answers, overrides),
      updatedAt: now,
    };

    // Which existing submission (if any) this save replaces.
    let existing: SponsorFormSubmission2027Document | null = null;
    if (form.multiple) {
      const id = typeof body.submissionId === "string" ? body.submissionId : null;
      if (id) {
        if (!ObjectId.isValid(id)) return fail("This abstract could not be found.", 404);
        existing = await submissions.findOne({
          _id: new ObjectId(id),
          sponsorId: sponsor._id,
          form: form.slug,
        });
        if (!existing) return fail("This abstract could not be found.", 404);
      } else {
        const count = await submissions.countDocuments({
          sponsorId: sponsor._id,
          form: form.slug,
        });
        if (count >= ABSTRACT_ALLOWANCE[tier]) {
          return fail(
            "You have already submitted the number of abstracts your tier includes. You can still edit the ones you have submitted.",
            409
          );
        }
      }
    } else {
      existing = await submissions.findOne({ sponsorId: sponsor._id, form: form.slug });
    }

    if (existing?.approval === "approved" || existing?.approval === "declined") {
      return fail(
        "This submission has already been reviewed, so it can no longer be changed. Please contact the True North Spatial 2027 team.",
        403
      );
    }

    if (existing?._id) {
      // Answers to questions this tier does not show (for example, saved under
      // an earlier tier) are kept, so they return if the tier changes back.
      const kept: typeof fields.answers = {};
      for (const field of allFields(form)) {
        if (!isFieldVisible(field, tier) && existing.answers[field.key] !== undefined) {
          kept[field.key] = existing.answers[field.key] as (typeof kept)[string];
        }
      }
      fields.answers = { ...kept, ...fields.answers };
      await submissions.updateOne({ _id: existing._id }, { $set: fields });
      return NextResponse.json({ success: true, submissionId: existing._id });
    }

    const result = await submissions.insertOne({
      sponsorId: sponsor._id,
      form: form.slug,
      ...fields,
      ...(form.slug === "pre-summit-video"
        ? { approval: "pending" as const, approvedAt: null, step2: null }
        : {}),
      submittedAt: now,
    });
    return NextResponse.json({ success: true, submissionId: result.insertedId }, { status: 201 });
  } catch (error) {
    console.error("Error saving sponsor form:", error);
    return fail("We could not save your form. Please try again.", 500);
  }
}
