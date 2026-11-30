/**
 * Where each sponsor stands on each of their forms. Pure functions, used by
 * the sponsor's own page and by the admin checklist so both always agree.
 */

import {
  ABSTRACT_ALLOWANCE,
  formsForTier,
  type SponsorFormConfig,
  type SponsorFormSlug,
  type TierSlug,
} from "./sponsorForms";

/** The parts of a submission that decide its status. */
export interface SubmissionSummary {
  id: string;
  form: string;
  approval?: "pending" | "approved" | "declined";
  hasVideo: boolean;
  submittedAt: string;
  updatedAt: string;
}

export type FormState =
  | "todo"
  | "submitted"
  | "not-open"
  | "awaiting-approval"
  | "upload-video"
  | "video-received"
  | "declined";

export interface FormStatus {
  form: SponsorFormConfig;
  state: FormState;
  /** Short text for badges, e.g. "Submitted", "2 of 5". */
  label: string;
  /** Digital Abstracts only. */
  count?: number;
  allowance?: number;
  /** Latest submission or edit. */
  updatedAt?: string;
  /** True when nothing more is expected from the sponsor. */
  complete: boolean;
}

export interface SponsorStatusInput {
  tier: TierSlug;
  guestPassesOpen: boolean;
}

export function formStatuses(
  sponsor: SponsorStatusInput,
  submissions: readonly SubmissionSummary[]
): FormStatus[] {
  return formsForTier(sponsor.tier).map((form) => {
    const mine = submissions.filter((s) => s.form === form.slug);
    const latest = mine
      .map((s) => s.updatedAt)
      .sort()
      .at(-1);

    if (form.opensLater && !sponsor.guestPassesOpen) {
      return { form, state: "not-open", label: "Not open yet", complete: true };
    }

    if (form.multiple) {
      const allowance = ABSTRACT_ALLOWANCE[sponsor.tier];
      const count = mine.length;
      return {
        form,
        state: count === 0 ? "todo" : "submitted",
        label: count === 0 ? "To do" : `${count} of ${allowance}`,
        count,
        allowance,
        updatedAt: latest,
        // Sponsors are not required to use every abstract slot.
        complete: count > 0,
      };
    }

    const submission = mine[0];
    if (!submission) return { form, state: "todo", label: "To do", complete: false };

    if (form.slug === ("pre-summit-video" satisfies SponsorFormSlug)) {
      if (submission.approval === "declined") {
        return { form, state: "declined", label: "Not approved", updatedAt: latest, complete: true };
      }
      if (submission.approval !== "approved") {
        return {
          form,
          state: "awaiting-approval",
          label: "Awaiting approval",
          updatedAt: latest,
          complete: false,
        };
      }
      return submission.hasVideo
        ? { form, state: "video-received", label: "Video received", updatedAt: latest, complete: true }
        : { form, state: "upload-video", label: "Upload your video", updatedAt: latest, complete: false };
    }

    return { form, state: "submitted", label: "Submitted", updatedAt: latest, complete: true };
  });
}

/** Admin wording for the same states (the sponsor sees "Upload your video"). */
export function adminStatusLabel(status: FormStatus) {
  switch (status.state) {
    case "upload-video":
      return "Approved, no video yet";
    case "declined":
      return "Declined";
    default:
      return status.label;
  }
}
