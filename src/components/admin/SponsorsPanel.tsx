"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  ABSTRACT_ALLOWANCE,
  PRE_SUMMIT_VIDEO_UPLOAD,
  SPONSOR_FORMS,
  SPONSOR_TIERS,
  allFields,
  answerToText,
  formsForTier,
  getSponsorForm,
  guestPassAllowance,
  tierLabel,
  type FileAnswer,
  type SponsorField,
  type SponsorFormSlug,
  type TierSlug,
} from "@/lib/sponsorForms";
import {
  adminStatusLabel,
  formStatuses,
  type FormStatus,
  type SubmissionSummary,
} from "@/lib/sponsorStatus";

// ---------------------------------------------------------------------------
// Types (as returned by the admin API)
// ---------------------------------------------------------------------------

interface SponsorRow {
  _id: string;
  companyName: string;
  tier: TierSlug;
  contactName: string;
  contactEmail: string;
  token: string;
  active: boolean;
  locked: boolean;
  guestPassesOpen: boolean;
  guestPassesRemaining: number | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
  submissions: SubmissionSummary[];
}

interface FullSubmission {
  _id: string;
  sponsorId: string;
  form: string;
  tier: string;
  companyName: string;
  contact: { name: string; email: string };
  answers: Record<string, unknown>;
  approval?: "pending" | "approved" | "declined";
  approvedAt?: string | null;
  step2?: { englishVideo: FileAnswer; frenchVideo: FileAnswer | null; submittedAt: string } | null;
  notes: string;
  submittedAt: string;
  updatedAt: string;
}

type Patch = Record<string, unknown>;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDate(value: string | null | undefined) {
  if (!value) return "";
  return new Date(value).toLocaleString("en-CA", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Toronto",
  });
}

function sponsorLink(token: string) {
  return `${window.location.origin}/sponsor-forms/${token}`;
}

function statusesFor(s: SponsorRow) {
  return formStatuses({ tier: s.tier, guestPassesOpen: s.guestPassesOpen }, s.submissions);
}

function badgeClass(status: FormStatus) {
  switch (status.state) {
    case "todo":
    case "upload-video":
      return "admin-badge admin-badge-pending";
    case "awaiting-approval":
      return "admin-badge sponsor-badge-review";
    case "not-open":
    case "declined":
      return "admin-badge sponsor-badge-muted";
    default:
      return "admin-badge admin-badge-approved";
  }
}

/** The warning shown before a sponsor's tier is changed. */
function tierChangeMessage(s: SponsorRow, next: TierSlug) {
  const lines = [
    `This will change the tier of ${s.companyName} from ${tierLabel(s.tier)} to ${tierLabel(next)}.`,
    "",
    `Their private link stays the same, and their page will show the ${tierLabel(next)} forms and limits straight away.`,
  ];
  const before = formsForTier(s.tier).map((f) => f.slug);
  const after = formsForTier(next).map((f) => f.slug);
  const added = after.filter((f) => !before.includes(f));
  const removed = before.filter((f) => !after.includes(f));
  const submitted = (slug: string) => s.submissions.filter((x) => x.form === slug).length;

  if (added.length) {
    lines.push("", `New forms for them: ${added.map((f) => SPONSOR_FORMS[f].name).join(", ")}.`);
  }
  if (removed.length) {
    const withData = removed.filter((f) => submitted(f) > 0);
    lines.push("", `No longer part of their tier: ${removed.map((f) => SPONSOR_FORMS[f].name).join(", ")}.`);
    if (withData.length) {
      lines.push(
        `What they already submitted for ${withData.map((f) => SPONSOR_FORMS[f].name).join(", ")} is kept and stays visible here, but is hidden from the sponsor. It comes back if you change the tier back.`
      );
    }
  }
  const abstracts = submitted("digital-abstracts");
  if (abstracts > ABSTRACT_ALLOWANCE[next]) {
    lines.push(
      "",
      `They have ${abstracts} digital abstracts, but ${tierLabel(next)} includes ${ABSTRACT_ALLOWANCE[next]}. All ${abstracts} are kept; they cannot add more.`
    );
  }
  const passes = guestPassAllowance(next);
  if (s.guestPassesRemaining !== null && s.guestPassesRemaining > passes) {
    lines.push("", `Guest passes left will be lowered from ${s.guestPassesRemaining} to ${passes}, the ${tierLabel(next)} allowance.`);
  }
  lines.push(
    "",
    "Answers to questions the new tier does not ask are kept too. Where the new tier allows fewer entries (for example, guests), the sponsor will only see that many when they next edit the form.",
    "",
    "Change the tier?"
  );
  return lines.join("\n");
}

function TierEditor({
  sponsor,
  onPatch,
  onDone,
  saving,
}: {
  sponsor: SponsorRow;
  onPatch: (id: string, patch: Patch) => Promise<boolean>;
  onDone: () => void;
  saving: boolean;
}) {
  const [next, setNext] = useState<TierSlug>(sponsor.tier);

  async function apply() {
    if (next === sponsor.tier) return;
    if (!window.confirm(tierChangeMessage(sponsor, next))) return;
    if (await onPatch(sponsor._id, { tier: next })) onDone();
  }

  return (
    <div className="sponsor-guest sponsor-tier-edit">
      <label>
        <span>Tier</span>
        <select className="admin-select" value={next} onChange={(e) => setNext(e.target.value as TierSlug)}>
          {SPONSOR_TIERS.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.label}{t.slug === sponsor.tier ? " (current)" : ""}
            </option>
          ))}
        </select>
      </label>
      <button type="button" className="admin-action admin-action-save" disabled={saving || next === sponsor.tier}
        onClick={apply}>
        Change tier
      </button>
      <button type="button" className="admin-action admin-action-pending" disabled={saving} onClick={onDone}>
        Cancel
      </button>
    </div>
  );
}

const VIDEO_FIELDS = PRE_SUMMIT_VIDEO_UPLOAD.sections.flatMap((s) => s.fields);

function csvCell(v: unknown) {
  const text = v === null || v === undefined ? "" : String(v);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function downloadCsv(slug: SponsorFormSlug, rows: FullSubmission[]) {
  const def = SPONSOR_FORMS[slug];
  const fields = allFields(def);
  const isVideo = slug === "pre-summit-video";
  const header = [
    "Company", "Tier", "Submitted (ET)", "Last updated (ET)",
    ...(isVideo ? ["Approval"] : []),
    ...fields.map((f) => f.label),
    ...(isVideo ? VIDEO_FIELDS.map((f) => f.label) : []),
    "Team notes",
  ];
  const lines = rows.map((r) =>
    [
      r.companyName,
      tierLabel(r.tier as TierSlug),
      formatDate(r.submittedAt),
      formatDate(r.updatedAt),
      ...(isVideo ? [r.approval ?? ""] : []),
      ...fields.map((f) => answerToText(f, r.answers[f.key])),
      ...(isVideo
        ? VIDEO_FIELDS.map((f) =>
            answerToText(f, r.step2?.[f.key as "englishVideo" | "frenchVideo"] ?? undefined)
          )
        : []),
      r.notes,
    ]
      .map(csvCell)
      .join(",")
  );
  const csv = [header.map(csvCell).join(","), ...lines].join("\r\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `tns2027-sponsors-${slug}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (res.status === 401) {
    window.location.href = "/admin/login";
    throw new Error("Please log in again.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || "Request failed.");
  return data as T;
}

const jsonInit = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

// ---------------------------------------------------------------------------
// Answer display
// ---------------------------------------------------------------------------

function FileLinks({ value }: { value: FileAnswer | null | undefined }) {
  if (!value || (value.files.length === 0 && !value.link)) return <span className="admin-muted">None</span>;
  return (
    <span className="sponsor-file-links">
      {value.files.map((f) => (
        <a key={f.url} href={f.url} target="_blank" rel="noreferrer">
          {f.name || "File"}
        </a>
      ))}
      {value.link && (
        <a href={value.link} target="_blank" rel="noreferrer">
          {value.link}
        </a>
      )}
    </span>
  );
}

function AnswerList({ fields, answers }: { fields: readonly SponsorField[]; answers: Record<string, unknown> }) {
  return (
    <dl>
      {fields
        .filter((f) => answers[f.key] !== undefined)
        .map((f) => (
          <div key={f.key} className="admin-detail-item">
            <dt>{f.label}</dt>
            <dd className="sponsor-answer">
              {f.type === "file" ? (
                <FileLinks value={answers[f.key] as FileAnswer} />
              ) : (
                answerToText(f, answers[f.key]) || <span className="admin-muted">Not given</span>
              )}
            </dd>
          </div>
        ))}
    </dl>
  );
}

function SubmissionCard({
  sub,
  tier,
  onPatch,
  saving,
}: {
  sub: FullSubmission;
  tier: TierSlug;
  onPatch: (id: string, patch: Patch) => Promise<boolean>;
  saving: boolean;
}) {
  const def = getSponsorForm(sub.form);
  if (!def) return null;
  const inTier = def.tiers.includes(tier);
  const isVideo = sub.form === "pre-summit-video";
  const title =
    sub.form === "digital-abstracts" && typeof sub.answers.abstractTitle === "string"
      ? `${def.name}: ${sub.answers.abstractTitle}`
      : def.name;

  return (
    <section className="sponsor-submission">
      <div className="sponsor-submission-head">
        <div>
          <h4>
            {title}
            {!inTier && (
              <>
                {" "}
                <span className="admin-badge sponsor-badge-muted">Not in {tierLabel(tier)} tier, kept</span>
              </>
            )}
          </h4>
          <p className="admin-muted">
            Submitted {formatDate(sub.submittedAt)}
            {sub.updatedAt !== sub.submittedAt ? ` · last updated ${formatDate(sub.updatedAt)}` : ""}
          </p>
        </div>
        {isVideo && (
          <div className="admin-card-actions">
            <span className={`admin-badge ${
              sub.approval === "approved" ? "admin-badge-approved"
                : sub.approval === "declined" ? "admin-badge-rejected"
                  : "admin-badge-pending"
            }`}>
              {sub.approval === "approved" ? "Approved" : sub.approval === "declined" ? "Declined" : "Awaiting approval"}
            </span>
            {sub.approval !== "approved" && (
              <button type="button" className="admin-action admin-action-approve" disabled={saving}
                onClick={() => onPatch(sub._id, { approval: "approved" })}>
                Approve abstract
              </button>
            )}
            {sub.approval !== "declined" && (
              <button type="button" className="admin-action admin-action-status-rejected" disabled={saving}
                onClick={() => {
                  if (window.confirm("Decline this abstract? The sponsor will not be able to upload a video.")) {
                    onPatch(sub._id, { approval: "declined" });
                  }
                }}>
                Decline
              </button>
            )}
            {sub.approval !== "pending" && (
              <button type="button" className="admin-action admin-action-pending" disabled={saving}
                onClick={() => onPatch(sub._id, { approval: "pending" })}>
                Back to review
              </button>
            )}
          </div>
        )}
      </div>

      <AnswerList fields={allFields(def)} answers={sub.answers} />

      {isVideo && (
        <div className="sponsor-video">
          <h4>Video upload (step 2)</h4>
          {sub.step2 ? (
            <dl>
              <div className="admin-detail-item"><dt>Received</dt><dd>{formatDate(sub.step2.submittedAt)}</dd></div>
              <div className="admin-detail-item"><dt>English video</dt><dd><FileLinks value={sub.step2.englishVideo} /></dd></div>
              <div className="admin-detail-item"><dt>French version</dt><dd><FileLinks value={sub.step2.frenchVideo} /></dd></div>
            </dl>
          ) : (
            <p className="admin-muted">
              {sub.approval === "approved"
                ? "Approved. The upload step is open on the sponsor's page; no video yet."
                : "Opens on the sponsor's page once the abstract is approved."}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// One sponsor
// ---------------------------------------------------------------------------

function SponsorDetail({
  sponsor,
  onPatchSponsor,
  saving,
}: {
  sponsor: SponsorRow;
  onPatchSponsor: (id: string, patch: Patch) => Promise<boolean>;
  saving: boolean;
}) {
  const [subs, setSubs] = useState<FullSubmission[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savingSub, setSavingSub] = useState<string | null>(null);
  const [details, setDetails] = useState({
    companyName: sponsor.companyName,
    contactName: sponsor.contactName,
    contactEmail: sponsor.contactEmail,
    notes: sponsor.notes,
  });

  useEffect(() => {
    api<{ submissions: FullSubmission[] }>(`/api/admin/sponsor-submissions?sponsorId=${sponsor._id}`)
      .then((d) => setSubs(d.submissions))
      .catch((e) => setError(e.message));
    // Reload when the sponsor's submission summary changes (e.g. after an approval).
  }, [sponsor._id, sponsor.submissions]);

  async function patchSubmission(id: string, patch: Patch) {
    setSavingSub(id);
    setError(null);
    try {
      const d = await api<{ submission: FullSubmission }>(
        `/api/admin/sponsor-submissions/${id}`,
        jsonInit("PATCH", patch)
      );
      setSubs((prev) => prev?.map((s) => (s._id === id ? d.submission : s)) ?? null);
      // Refresh the summary so the status badges update.
      await onPatchSponsor(sponsor._id, {});
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed.");
      return false;
    } finally {
      setSavingSub(null);
    }
  }

  const changed =
    details.companyName !== sponsor.companyName ||
    details.contactName !== sponsor.contactName ||
    details.contactEmail !== sponsor.contactEmail ||
    details.notes !== sponsor.notes;

  // Same order as the sponsor's page.
  const order = Object.keys(SPONSOR_FORMS);
  const sorted = subs ? [...subs].sort((a, b) => order.indexOf(a.form) - order.indexOf(b.form)) : null;

  return (
    <div className="admin-detail">
      <div className="admin-detail-grid">
        <section>
          <h4>Sponsor details</h4>
          <div className="sponsor-edit">
            <label>
              <span>Company name</span>
              <input className="admin-input" value={details.companyName}
                onChange={(e) => setDetails({ ...details, companyName: e.target.value })} />
            </label>
            <label>
              <span>Contact name</span>
              <input className="admin-input" value={details.contactName}
                onChange={(e) => setDetails({ ...details, contactName: e.target.value })} />
            </label>
            <label>
              <span>Contact email</span>
              <input className="admin-input" type="email" value={details.contactEmail}
                onChange={(e) => setDetails({ ...details, contactEmail: e.target.value })} />
            </label>
            <label>
              <span>Team notes (never shown to the sponsor)</span>
              <textarea className="admin-textarea" rows={3} value={details.notes}
                onChange={(e) => setDetails({ ...details, notes: e.target.value })} />
            </label>
            <div className="admin-card-actions">
              <button type="button" className="admin-action admin-action-save" disabled={!changed || saving}
                onClick={() => onPatchSponsor(sponsor._id, details)}>
                Save details
              </button>
            </div>
          </div>
        </section>
      </div>

      {error && <p className="admin-error admin-inline-error" role="alert">{error}</p>}

      <h4 className="sponsor-subhead">Submissions</h4>
      {!sorted ? (
        !error && <div className="admin-spinner" />
      ) : sorted.length === 0 ? (
        <p className="admin-muted">Nothing submitted yet.</p>
      ) : (
        sorted.map((sub) => (
          <SubmissionCard key={sub._id} sub={sub} tier={sponsor.tier} onPatch={patchSubmission} saving={savingSub === sub._id} />
        ))
      )}
    </div>
  );
}

function GuestPassControl({
  sponsor,
  onPatch,
  saving,
}: {
  sponsor: SponsorRow;
  onPatch: (id: string, patch: Patch) => Promise<boolean>;
  saving: boolean;
}) {
  const allowance = guestPassAllowance(sponsor.tier);
  const [value, setValue] = useState(String(sponsor.guestPassesRemaining ?? allowance));
  const n = Number(value);
  const valid = value !== "" && Number.isInteger(n) && n >= 0 && n <= allowance;
  const remaining = valid ? (n === allowance ? null : n) : undefined;

  return (
    <div className="sponsor-guest">
      <label>
        <span>Guest passes left (of {allowance})</span>
        <input className="admin-input sponsor-number" type="number" min={0} max={allowance}
          value={value} onChange={(e) => setValue(e.target.value)} />
      </label>
      {sponsor.guestPassesOpen ? (
        <>
          <button type="button" className="admin-action admin-action-save"
            disabled={saving || !valid || remaining === sponsor.guestPassesRemaining}
            onClick={() => onPatch(sponsor._id, { guestPassesRemaining: remaining })}>
            Update
          </button>
          <button type="button" className="admin-action admin-action-pending" disabled={saving}
            onClick={() => onPatch(sponsor._id, { guestPassesOpen: false })}>
            Close Guest Passes
          </button>
        </>
      ) : (
        <button type="button" className="admin-action admin-action-approve" disabled={saving || !valid}
          onClick={() => onPatch(sponsor._id, { guestPassesOpen: true, guestPassesRemaining: remaining })}>
          Open Guest Passes
        </button>
      )}
    </div>
  );
}

function SponsorCard({
  sponsor,
  open,
  onToggle,
  onPatch,
  saving,
}: {
  sponsor: SponsorRow;
  open: boolean;
  onToggle: () => void;
  onPatch: (id: string, patch: Patch) => Promise<boolean>;
  saving: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [editingTier, setEditingTier] = useState(false);
  const statuses = statusesFor(sponsor);

  async function copyLink() {
    await navigator.clipboard.writeText(sponsorLink(sponsor.token));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <article className={`sponsor-card ${sponsor.active ? "" : "sponsor-card-inactive"}`}>
      <div className="sponsor-card-head">
        <div>
          <h3>
            {sponsor.companyName}{" "}
            <span className="admin-badge sponsor-badge-tier">{tierLabel(sponsor.tier)}</span>
            {sponsor.locked && <span className="admin-badge sponsor-badge-muted">Locked</span>}
            {!sponsor.active && <span className="admin-badge admin-badge-rejected">Link turned off</span>}
          </h3>
          <p className="admin-muted">
            {sponsor.contactName} · <span className="admin-email">{sponsor.contactEmail}</span>
          </p>
        </div>
        <div className="admin-card-actions">
          {sponsor.active && (
            <>
              <button type="button" className="admin-doc" onClick={copyLink}>
                {copied ? "Copied" : "Copy link"}
              </button>
              <a className="admin-action admin-action-pending" href={`/sponsor-forms/${sponsor.token}`}
                target="_blank" rel="noreferrer">
                Open page
              </a>
            </>
          )}
          <button type="button" className="admin-doc" aria-expanded={editingTier}
            onClick={() => setEditingTier(!editingTier)}>
            Edit tier
          </button>
          <button type="button" className="admin-btn sponsor-toggle" aria-expanded={open} onClick={onToggle}>
            {open ? "Hide" : "Details"}
          </button>
        </div>
      </div>

      {editingTier && (
        <TierEditor sponsor={sponsor} onPatch={onPatch} saving={saving} onDone={() => setEditingTier(false)} />
      )}

      <ul className="sponsor-statuses">
        {statuses.map((st) => (
          <li key={st.form.slug}>
            <span className="sponsor-status-name">{st.form.name}</span>
            <span className={badgeClass(st)}>{adminStatusLabel(st)}</span>
          </li>
        ))}
      </ul>

      <div className="sponsor-card-controls">
        <GuestPassControl key={`${sponsor.tier}-${sponsor.guestPassesRemaining}`} sponsor={sponsor} onPatch={onPatch} saving={saving} />
        <div className="admin-card-actions">
          <button type="button" className="admin-action admin-action-pending" disabled={saving}
            onClick={() => onPatch(sponsor._id, { locked: !sponsor.locked })}>
            {sponsor.locked ? "Unlock forms" : "Lock forms"}
          </button>
          <button type="button" className="admin-action admin-action-pending" disabled={saving}
            onClick={() => {
              if (window.confirm(`Create a new link for ${sponsor.companyName}? The current link will stop working immediately.`)) {
                onPatch(sponsor._id, { regenerateToken: true });
              }
            }}>
            New link
          </button>
          <button type="button" className="admin-action admin-action-status-rejected" disabled={saving}
            onClick={() => {
              if (!sponsor.active || window.confirm(`Turn off the link for ${sponsor.companyName}? Their submissions are kept, and you can turn it back on.`)) {
                onPatch(sponsor._id, { active: !sponsor.active });
              }
            }}>
            {sponsor.active ? "Turn off link" : "Turn link back on"}
          </button>
        </div>
      </div>

      {open && <SponsorDetail sponsor={sponsor} onPatchSponsor={onPatch} saving={saving} />}
    </article>
  );
}

// ---------------------------------------------------------------------------
// Add sponsor
// ---------------------------------------------------------------------------

const EMPTY_NEW = { companyName: "", tier: "", contactName: "", contactEmail: "" };

function AddSponsorForm({ onCreated }: { onCreated: (s: SponsorRow) => void }) {
  const [form, setForm] = useState(EMPTY_NEW);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setErrors({});
    try {
      const res = await fetch("/api/admin/sponsors", jsonInit("POST", form));
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (data?.fieldErrors) setErrors(data.fieldErrors);
        throw new Error(data?.error || "Could not add the sponsor.");
      }
      onCreated(data.sponsor);
      setForm(EMPTY_NEW);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add the sponsor.");
    } finally {
      setSaving(false);
    }
  }

  const field = (key: keyof typeof EMPTY_NEW, label: string, type = "text") => (
    <label>
      <span>{label}</span>
      <input className="admin-input" type={type} value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
      {errors[key] && <small className="sponsor-field-error">{errors[key]}</small>}
    </label>
  );

  return (
    <form className="sponsor-add" onSubmit={submit} noValidate>
      {field("companyName", "Company name")}
      <label>
        <span>Tier</span>
        <select className="admin-select" value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })}>
          <option value="">Choose a tier</option>
          {SPONSOR_TIERS.map((t) => (
            <option key={t.slug} value={t.slug}>{t.label}</option>
          ))}
        </select>
        {errors.tier && <small className="sponsor-field-error">{errors.tier}</small>}
      </label>
      {field("contactName", "Contact name")}
      {field("contactEmail", "Contact email", "email")}
      <div className="sponsor-add-actions">
        <button type="submit" className="admin-btn" disabled={saving}>
          {saving ? "Adding..." : "Add sponsor"}
        </button>
        {error && <span className="sponsor-field-error">{error}</span>}
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Panel
// ---------------------------------------------------------------------------

export default function SponsorsPanel() {
  const [sponsors, setSponsors] = useState<SponsorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const [search, setSearch] = useState("");
  const [tier, setTier] = useState<"" | TierSlug>("");
  const [outstandingOnly, setOutstandingOnly] = useState(false);
  const [csvForm, setCsvForm] = useState<SponsorFormSlug>("visibility");
  const [exporting, setExporting] = useState(false);

  async function load() {
    try {
      const d = await api<{ sponsors: SponsorRow[] }>("/api/admin/sponsors");
      setSponsors(d.sponsors);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load sponsors.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  /** Updates a sponsor, then reloads the list so statuses stay current. */
  async function patchSponsor(id: string, patch: Patch) {
    setSavingId(id);
    setActionError(null);
    try {
      if (Object.keys(patch).length > 0) {
        await api(`/api/admin/sponsors/${id}`, jsonInit("PATCH", patch));
      }
      await load();
      return true;
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Update failed.");
      return false;
    } finally {
      setSavingId(null);
    }
  }

  async function exportCsv() {
    setExporting(true);
    setActionError(null);
    try {
      const d = await api<{ submissions: FullSubmission[] }>(`/api/admin/sponsor-submissions?form=${csvForm}`);
      downloadCsv(csvForm, d.submissions);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setExporting(false);
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sponsors.filter((s) => {
      if (tier && s.tier !== tier) return false;
      if (outstandingOnly && statusesFor(s).every((st) => st.complete)) return false;
      if (q && ![s.companyName, s.contactName, s.contactEmail].join(" ").toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [sponsors, search, tier, outstandingOnly]);

  const counts = useMemo(() => {
    let complete = 0;
    let awaiting = 0;
    for (const s of sponsors) {
      if (!s.active) continue;
      const st = statusesFor(s);
      if (st.every((x) => x.complete)) complete++;
      awaiting += st.filter((x) => x.state === "awaiting-approval").length;
    }
    return { total: sponsors.filter((s) => s.active).length, complete, awaiting };
  }, [sponsors]);

  if (loading) {
    return (
      <div className="admin-panel admin-empty">
        <div className="admin-spinner" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="admin-panel admin-empty">
        <h3>Could not load sponsors</h3>
        <p>{loadError}</p>
      </div>
    );
  }

  return (
    <>
      <div className="admin-stats">
        <div className="admin-stat"><span>Sponsors</span><strong>{counts.total}</strong><small>With an active link</small></div>
        <div className="admin-stat"><span>All forms in</span><strong>{counts.complete}</strong><small>Of the forms open now</small></div>
        <div className="admin-stat"><span>Awaiting approval</span><strong>{counts.awaiting}</strong><small>Pre-summit video abstracts</small></div>
      </div>

      <div className="admin-panel">
        <div className="admin-panel-head admin-panel-head-row">
          <h2 className="tx-dark">TNS2027 Sponsors ({filtered.length}{filtered.length !== sponsors.length ? ` of ${sponsors.length}` : ""})</h2>
          <div className="admin-card-actions">
            <select className="admin-select" value={csvForm} aria-label="Form to export"
              onChange={(e) => setCsvForm(e.target.value as SponsorFormSlug)}>
              {Object.values(SPONSOR_FORMS).map((f) => (
                <option key={f.slug} value={f.slug}>{f.name}</option>
              ))}
            </select>
            <button type="button" className="admin-btn" onClick={exportCsv} disabled={exporting}>
              {exporting ? "Exporting..." : "Export CSV"}
            </button>
            <button type="button" className="admin-btn" onClick={() => setShowAdd(!showAdd)}>
              {showAdd ? "Close" : "Add sponsor"}
            </button>
          </div>
        </div>

        {showAdd && (
          <AddSponsorForm
            onCreated={(s) => {
              setSponsors((prev) => [...prev, s].sort((a, b) => a.companyName.localeCompare(b.companyName)));
              setOpenId(null);
              setShowAdd(false);
            }}
          />
        )}

        <div className="admin-filters">
          <input type="search" className="admin-input" placeholder="Search company or contact"
            value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search sponsors" />
          <select className="admin-select" value={tier} aria-label="Tier"
            onChange={(e) => setTier(e.target.value as typeof tier)}>
            <option value="">All tiers</option>
            {SPONSOR_TIERS.map((t) => (
              <option key={t.slug} value={t.slug}>{t.label}</option>
            ))}
          </select>
          <label className="sponsor-filter-check">
            <input type="checkbox" checked={outstandingOnly} onChange={(e) => setOutstandingOnly(e.target.checked)} />
            Outstanding forms only
          </label>
        </div>

        {actionError && <p className="admin-error admin-inline-error" role="alert">{actionError}</p>}

        {filtered.length === 0 ? (
          <div className="admin-empty">
            <h3>{sponsors.length === 0 ? "No sponsors yet" : "No sponsors match these filters"}</h3>
            <p>
              {sponsors.length === 0
                ? "Add a sponsor to create their private link."
                : "Try clearing a filter."}
            </p>
          </div>
        ) : (
          <div className="sponsor-list">
            {filtered.map((s) => (
              <SponsorCard
                key={s._id}
                sponsor={s}
                open={openId === s._id}
                onToggle={() => setOpenId(openId === s._id ? null : s._id)}
                onPatch={patchSponsor}
                saving={savingId === s._id}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
