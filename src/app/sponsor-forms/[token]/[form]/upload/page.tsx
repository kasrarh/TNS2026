import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SponsorForm from "@/components/sponsor-form/SponsorForm";
import { InactiveSponsorLink } from "@/components/sponsor-form/SponsorHome";
import {
  LOCKED_MESSAGE,
  loadSponsorPage,
  sponsorForForm,
} from "@/lib/sponsorServer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pre-Summit Video Upload | TNS2027",
};

/**
 * Step 2 of the Pre-Summit Video form, at /sponsor-forms/[token]/pre-summit-video/upload.
 * Opens once the admin has approved the sponsor's abstract.
 */
export default async function PreSummitVideoUploadPage({
  params,
}: {
  params: Promise<{ token: string; form: string }>;
}) {
  const { token, form } = await params;
  const loaded = await loadSponsorPage(token);
  if (!loaded) return <InactiveSponsorLink />;

  const home = `/sponsor-forms/${encodeURIComponent(token)}`;
  if (form !== "pre-summit-video") redirect(home);

  const { sponsor, submissions } = loaded;
  const step1 = submissions.find((s) => s.form === "pre-summit-video");
  if (!step1 || step1.approval !== "approved") redirect(home);

  const answers = step1.answers as Record<string, unknown>;
  const previous = step1.step2
    ? (JSON.parse(
        JSON.stringify({
          englishVideo: step1.step2.englishVideo,
          frenchVideo: step1.step2.frenchVideo ?? { files: [], link: "" },
        })
      ) as Record<string, unknown>)
    : undefined;

  return (
    <SponsorForm
      token={token}
      mode={{
        kind: "pre-summit-upload",
        videoTitle: typeof answers.videoTitle === "string" ? answers.videoTitle : "",
      }}
      sponsor={sponsorForForm(sponsor)}
      initialAnswers={previous}
      readOnlyMessage={sponsor.locked ? LOCKED_MESSAGE : undefined}
      notice={
        previous && !sponsor.locked
          ? "We have already received your video. Submitting again will replace it."
          : undefined
      }
    />
  );
}
