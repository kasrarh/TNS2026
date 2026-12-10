import Link from "next/link";
import base from "@/components/SpeakerDetailsForm.module.css";
import { getSponsorForm, tierLabel, type TierSlug } from "@/lib/sponsorForms";
import type { FormStatus } from "@/lib/sponsorStatus";
import local from "./SponsorForm.module.css";

const UPLOAD_THANK_YOU = {
  lead: "We have received your pre-summit video.",
  body: ["Our team will be in touch if we have any questions about the video."],
};

export function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString("en-CA", {
    dateStyle: "medium",
    timeZone: "America/Toronto",
  });
}

function badgeClass(status: FormStatus) {
  if (status.state === "todo" || status.state === "upload-video") return local.badgeTodo;
  if (status.state === "awaiting-approval") return local.badgeWaiting;
  if (status.state === "declined") return local.badgeMuted;
  return local.badgeDone;
}

function actions(status: FormStatus, home: string, locked: boolean) {
  const slug = status.form.slug;
  const formHref = slug === "digital-abstracts" ? `${home}/digital-abstracts` : `${home}/${slug}`;
  const uploadHref = `${home}/pre-summit-video/upload`;

  switch (status.state) {
    case "todo":
      return locked
        ? []
        : [{ href: formHref, label: slug === "digital-abstracts" ? "Add an abstract" : "Start", primary: true }];
    case "upload-video":
      return locked
        ? [{ href: formHref, label: "View details", primary: false }]
        : [
            { href: uploadHref, label: "Upload your video", primary: true },
            { href: formHref, label: "View details", primary: false },
          ];
    case "video-received":
      return [
        { href: uploadHref, label: locked ? "View video" : "View or replace video", primary: false },
        { href: formHref, label: "View details", primary: false },
      ];
    case "declined":
      return [{ href: formHref, label: "View", primary: false }];
    default:
      return [
        {
          href: formHref,
          label:
            slug === "digital-abstracts"
              ? "View your abstracts"
              : locked || status.state === "awaiting-approval"
                ? "View"
                : "View or edit",
          primary: false,
        },
      ];
  }
}

/** The sponsor's own page: their forms and where each one stands. */
export default function SponsorHome(props: {
  token: string;
  companyName: string;
  tier: TierSlug;
  locked: boolean;
  statuses: FormStatus[];
  saved?: string;
}) {
  const home = `/sponsor-forms/${encodeURIComponent(props.token)}`;
  const savedForm = getSponsorForm(props.saved);
  const thankYou =
    props.saved === "pre-summit-video-upload" ? UPLOAD_THANK_YOU : savedForm?.thankYou;
  const visible = props.statuses.filter((s) => s.state !== "not-open");
  const outstanding = visible.filter((s) => !s.complete).length;

  return (
    <section className={base.page}>
      <div className={base.shell}>
        <div className={base.hero}>
          <p className={base.kicker}>True North Spatial 2027 · {tierLabel(props.tier)} Sponsor</p>
          <h1>{props.companyName}</h1>
          <p>
            Welcome to your sponsor page. It lists every form for your {tierLabel(props.tier)}{" "}
            sponsorship, and shows which ones we have received. You can return here at any time
            using the same link.
          </p>
        </div>

        <div className={base.card}>
          <div className={local.home}>
            {thankYou && (
              <div className={local.banner} role="status">
                <p>
                  <strong>Thank you.</strong> {thankYou.lead}
                </p>
                {thankYou.body.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            )}

            {props.locked ? (
              <div className={local.note}>
                <p>
                  Your forms are now closed for editing. If you need to make a change, please
                  contact the True North Spatial 2027 team.
                </p>
              </div>
            ) : (
              <p className={local.homeLead}>
                {outstanding === 0
                  ? "You have completed every form that is currently open. Thank you."
                  : `${outstanding === 1 ? "One form needs" : `${outstanding} forms need`} your attention. You can complete them in any order, and edit your answers until our team closes the forms.`}
              </p>
            )}

            <ul className={local.formCards}>
              {visible.map((status) => (
                <li key={status.form.slug} className={local.formCard}>
                  <div className={local.formCardText}>
                    <div className={local.formCardTitle}>
                      <h2>{status.form.name}</h2>
                      <span className={`${local.badge} ${badgeClass(status)}`}>{status.label}</span>
                    </div>
                    <p>{status.form.summary}</p>
                    {status.updatedAt && (
                      <p className={local.formCardMeta}>Last updated {formatDay(status.updatedAt)}</p>
                    )}
                  </div>
                  <div className={local.formCardActions}>
                    {actions(status, home, props.locked).map((a) => (
                      <Link
                        key={a.label}
                        href={a.href}
                        className={a.primary ? base.lumaButton : local.secondaryButton}
                      >
                        {a.label}
                      </Link>
                    ))}
                  </div>
                </li>
              ))}
            </ul>

            <p className={local.privacy}>
              Please keep this link private: anyone who has it can view and edit your forms.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Shown for an unknown or deactivated link. */
export function InactiveSponsorLink() {
  return (
    <section className={base.page}>
      <div className={base.shell}>
        <div className={base.hero}>
          <p className={base.kicker}>True North Spatial 2027 · Sponsors</p>
          <h1>This link is no longer active</h1>
        </div>
        <div className={base.card}>
          <div className={base.thankYouBody}>
            <p>
              Please check that you have used the most recent link from our email, or contact the
              True North Spatial 2027 team and we will send you a new one.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
