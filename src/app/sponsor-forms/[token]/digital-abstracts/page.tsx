import type { Metadata } from "next";
import Link from "next/link";
import base from "@/components/SpeakerDetailsForm.module.css";
import { InactiveSponsorLink, formatDay } from "@/components/sponsor-form/SponsorHome";
import local from "@/components/sponsor-form/SponsorForm.module.css";
import { ABSTRACT_ALLOWANCE, tierLabel } from "@/lib/sponsorForms";
import { loadSponsorPage } from "@/lib/sponsorServer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Digital Abstracts | TNS2027",
};

const str = (v: unknown) => (typeof v === "string" ? v : "");

/** The sponsor's abstracts, with a button to add another while under the allowance. */
export default async function SponsorAbstractsPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const loaded = await loadSponsorPage(token);
  if (!loaded) return <InactiveSponsorLink />;

  const { sponsor, submissions } = loaded;
  const home = `/sponsor-forms/${encodeURIComponent(token)}`;
  const abstracts = submissions.filter((s) => s.form === "digital-abstracts");
  const allowance = ABSTRACT_ALLOWANCE[sponsor.tier];
  const canAdd = !sponsor.locked && abstracts.length < allowance;

  return (
    <section className={base.page}>
      <div className={base.shell}>
        <div className={base.hero}>
          <p className={base.kicker}>
            True North Spatial 2027 · {tierLabel(sponsor.tier)} Sponsor · {sponsor.companyName}
          </p>
          <h1>Digital Abstracts</h1>
          <p>
            <Link href={home} className={local.backLink}>
              ← Back to your sponsor page
            </Link>
          </p>
        </div>

        <div className={base.card}>
          <div className={local.home}>
            <p className={local.homeLead}>
              {allowance === 1
                ? "Your tier includes one abstract."
                : `Your tier includes up to ${allowance} abstracts. Please complete the form once for each abstract.`}{" "}
              You have submitted {abstracts.length} of {allowance}.
            </p>

            {sponsor.locked && (
              <div className={local.note}>
                <p>
                  Your forms are now closed for editing. If you need to make a change, please
                  contact the True North Spatial 2027 team.
                </p>
              </div>
            )}

            {abstracts.length > 0 && (
              <ul className={local.abstractList}>
                {abstracts.map((a, i) => {
                  const answers = a.answers as Record<string, unknown>;
                  return (
                    <li key={a._id.toString()} className={local.abstractItem}>
                      <div>
                        <p className={local.abstractTitle}>
                          {i + 1}. {str(answers.abstractTitle) || "Untitled abstract"}
                        </p>
                        <p className={local.formCardMeta}>
                          Presenting author: {str(answers.presenterName) || "Not given"} · Last
                          updated {formatDay(a.updatedAt.toISOString())}
                        </p>
                      </div>
                      <Link
                        href={`${home}/digital-abstracts/${a._id.toString()}`}
                        className={local.secondaryButton}
                      >
                        {sponsor.locked ? "View" : "View or edit"}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}

            {canAdd && (
              <div>
                <Link href={`${home}/digital-abstracts/new`} className={base.lumaButton}>
                  {abstracts.length === 0 ? "Add an abstract" : "Add another abstract"}
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
