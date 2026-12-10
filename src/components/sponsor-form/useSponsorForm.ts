"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  validateSponsorAnswers,
  type AnswerValue,
  type CountOverrides,
  type FieldErrors,
  type SponsorAnswers,
  type SponsorFormDef,
  type TierSlug,
} from "@/lib/sponsorForms";

/**
 * State, validation and submit for a sponsor form. Mirrors useAbstractForm:
 * errors show after the first submit attempt, server field errors are merged
 * in, and the page scrolls to the first invalid field.
 */
export function useSponsorForm(options: {
  def: SponsorFormDef;
  tier: TierSlug;
  overrides?: CountOverrides;
  initialAnswers: () => SponsorAnswers;
  endpoint: string;
  /** Extra body fields sent with the answers (form slug, submission id). */
  payload?: Record<string, unknown>;
  /** Where to go after a successful save. */
  redirectPath: string;
}) {
  const { def, tier, overrides } = options;
  const router = useRouter();
  const [answers, setAnswers] = useState<SponsorAnswers>(options.initialAnswers);
  const [showErrors, setShowErrors] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadsInProgress, setUploadsInProgress] = useState(0);

  const errors = useMemo(
    () => validateSponsorAnswers(def, tier, answers, overrides),
    [def, tier, answers, overrides]
  );
  const visibleErrors: FieldErrors = showErrors ? { ...serverErrors, ...errors } : {};

  function setAnswer(key: string, value: AnswerValue) {
    setAnswers((prev) => ({ ...prev, [key]: value }));
    if (error) setError(null);
    if (Object.keys(serverErrors).some((k) => k === key || k.startsWith(`${key}.`))) {
      setServerErrors((prev) =>
        Object.fromEntries(
          Object.entries(prev).filter(([k]) => k !== key && !k.startsWith(`${key}.`))
        )
      );
    }
  }

  function trackUpload(delta: 1 | -1) {
    setUploadsInProgress((n) => Math.max(0, n + delta));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setShowErrors(true);
    setError(null);

    if (uploadsInProgress > 0) {
      setError("Please wait for your files to finish uploading.");
      return;
    }

    if (Object.keys(errors).length > 0) {
      setError("Please complete the highlighted fields before submitting.");
      requestAnimationFrame(() => {
        document
          .querySelector("[data-invalid='true']")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(options.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...options.payload, answers }),
      });
      const result = await response.json().catch(() => null);

      if (!response.ok) {
        if (result?.fieldErrors) setServerErrors(result.fieldErrors);
        throw new Error(result?.error || "We could not submit your form. Please try again.");
      }

      router.push(options.redirectPath);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setIsSubmitting(false);
    }
  }

  return {
    answers,
    setAnswer,
    errors: visibleErrors,
    isSubmitting,
    error,
    uploadsInProgress,
    trackUpload,
    handleSubmit,
  };
}
