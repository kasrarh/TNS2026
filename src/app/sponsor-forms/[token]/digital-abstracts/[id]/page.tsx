import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SponsorForm from "@/components/sponsor-form/SponsorForm";
import { InactiveSponsorLink } from "@/components/sponsor-form/SponsorHome";
import { ABSTRACT_ALLOWANCE } from "@/lib/sponsorForms";
import {
  LOCKED_MESSAGE,
  loadSponsorPage,
  plainAnswers,
  sponsorForForm,
} from "@/lib/sponsorServer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Digital Abstract | TNS2027",
};

/** Create (`/new`) or edit one Digital Abstract. */
export default async function SponsorAbstractPage({
  params,
}: {
  params: Promise<{ token: string; id: string }>;
}) {
  const { token, id } = await params;
  const loaded = await loadSponsorPage(token);
  if (!loaded) return <InactiveSponsorLink />;

  const { sponsor, submissions } = loaded;
  const list = `/sponsor-forms/${encodeURIComponent(token)}/digital-abstracts`;
  const abstracts = submissions.filter((s) => s.form === "digital-abstracts");

  const existing = id === "new" ? undefined : abstracts.find((a) => a._id.toString() === id);
  if (id !== "new" && !existing) redirect(list);
  if (!existing && (sponsor.locked || abstracts.length >= ABSTRACT_ALLOWANCE[sponsor.tier])) {
    redirect(list);
  }

  return (
    <SponsorForm
      token={token}
      mode={{ kind: "form", slug: "digital-abstracts", submissionId: existing?._id.toString() }}
      sponsor={sponsorForForm(sponsor)}
      initialAnswers={plainAnswers(existing)}
      readOnlyMessage={sponsor.locked ? LOCKED_MESSAGE : undefined}
      notice={
        existing && !sponsor.locked
          ? "You are editing an abstract you have already submitted. Saving will replace your previous answers."
          : undefined
      }
    />
  );
}
