import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SponsorForm from "@/components/sponsor-form/SponsorForm";
import { InactiveSponsorLink } from "@/components/sponsor-form/SponsorHome";
import { getSponsorForm } from "@/lib/sponsorForms";
import {
  LOCKED_MESSAGE,
  loadSponsorPage,
  plainAnswers,
  sponsorForForm,
  sponsorOverrides,
} from "@/lib/sponsorServer";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ token: string; form: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { form } = await params;
  return { title: `${getSponsorForm(form)?.name ?? "Sponsor form"} | TNS2027` };
}

/** One form (other than Digital Abstracts) for the sponsor behind the link. */
export default async function SponsorFormPage({ params }: Params) {
  const { token, form: slug } = await params;
  const loaded = await loadSponsorPage(token);
  if (!loaded) return <InactiveSponsorLink />;

  const { sponsor, submissions } = loaded;
  const home = `/sponsor-forms/${encodeURIComponent(token)}`;
  const form = getSponsorForm(slug);

  if (!form || !form.tiers.includes(sponsor.tier)) redirect(home);
  if (form.multiple) redirect(`${home}/${form.slug}`);
  if (form.opensLater && !sponsor.guestPassesOpen) redirect(home);

  const existing = submissions.find((s) => s.form === form.slug);

  let readOnlyMessage: string | undefined;
  if (sponsor.locked) readOnlyMessage = LOCKED_MESSAGE;
  else if (existing?.approval === "approved") {
    readOnlyMessage =
      "The Chair has approved your abstract, so these details can no longer be changed. You can upload your video from your sponsor page. If you need to make a change, please contact the True North Spatial 2027 team.";
  } else if (existing?.approval === "declined") {
    readOnlyMessage =
      "This submission has been reviewed and closed. If you have any questions, please contact the True North Spatial 2027 team.";
  }

  return (
    <SponsorForm
      token={token}
      mode={{ kind: "form", slug: form.slug, submissionId: existing?._id.toString() }}
      sponsor={sponsorForForm(sponsor)}
      initialAnswers={plainAnswers(existing)}
      overrides={sponsorOverrides(sponsor)}
      readOnlyMessage={readOnlyMessage}
      notice={
        existing && !readOnlyMessage
          ? "We have already received this form. Your previous answers are shown below; submitting again will replace them."
          : undefined
      }
    />
  );
}
