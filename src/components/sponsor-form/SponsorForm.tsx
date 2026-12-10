"use client";

import Link from "next/link";
import { countWords } from "@/lib/abstractForm";
import {
  INTRO_PLACEHOLDER_TEXT,
  PRE_SUMMIT_VIDEO_UPLOAD,
  SPONSOR_FORMS,
  emptyAnswers,
  isFieldVisible,
  repeatCount,
  tierLabel,
  type ChoiceFieldDef,
  type CountOverrides,
  type FileAnswer,
  type IntroBlock,
  type RepeatRow,
  type SponsorAnswers,
  type SponsorField,
  type SponsorFormDef,
  type SponsorFormSlug,
  type TierSlug,
} from "@/lib/sponsorForms";
import {
  CheckboxField,
  SelectField,
  TextField,
  base,
  styles,
} from "@/components/abstract-form/AbstractFormParts";
import FileOrLinkField from "./FileOrLinkField";
import RepeatGroup from "./RepeatGroup";
import { useSponsorForm } from "./useSponsorForm";
import local from "./SponsorForm.module.css";

export interface SponsorFormProps {
  /** The sponsor's private link token. */
  token: string;
  mode:
    | { kind: "form"; slug: SponsorFormSlug; submissionId?: string }
    /** Step 2 of the Pre-Summit Video form. */
    | { kind: "pre-summit-upload"; videoTitle: string };
  sponsor: {
    companyName: string;
    tier: TierSlug;
    contactName: string;
    contactEmail: string;
  };
  /** Previous answers, when the sponsor is editing. */
  initialAnswers?: Record<string, unknown>;
  overrides?: CountOverrides;
  /** When set, the form is shown read-only with this message. */
  readOnlyMessage?: string;
  /** Shown above the questions, e.g. "submitting again replaces your video". */
  notice?: string;
}

function IntroBlocks({ blocks, hideHeading }: { blocks: IntroBlock[]; hideHeading?: boolean }) {
  if (blocks.length === 0) return null;
  return (
    <section className={base.section}>
      {!hideHeading && (
        <div className={base.sectionHeader}>
          <h2>Introduction</h2>
        </div>
      )}
      <div className={styles.prose}>
        {blocks.map((block, i) => {
          switch (block.kind) {
            case "placeholder":
              return (
                <p key={i} className={local.placeholder}>
                  {INTRO_PLACEHOLDER_TEXT}
                </p>
              );
            case "heading":
              return (
                <h3 key={i} className={styles.subhead}>
                  {block.text}
                </h3>
              );
            case "list":
              return (
                <ul key={i} className={styles.infoList}>
                  {block.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              );
            case "callout":
              return (
                <div key={i} className={local.note}>
                  <p>{block.text}</p>
                </div>
              );
            default:
              return <p key={i}>{block.text}</p>;
          }
        })}
      </div>
    </section>
  );
}

function ChoiceField(props: {
  field: ChoiceFieldDef;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}) {
  const { field } = props;
  const compact = field.options.every((o) => o.label.length <= 24);

  return (
    <fieldset
      className={`${base.field} ${base.fieldFull}`}
      data-invalid={props.error ? "true" : undefined}
    >
      <legend className={base.label}>
        {field.label}
        {field.required && <span className={base.required}>*</span>}
      </legend>
      {field.hint && <p className={base.hint}>{field.hint}</p>}
      <div className={compact ? base.radioGroup : styles.categoryOptions}>
        {field.options.map((o) => (
          <label
            key={o.value}
            className={
              compact
                ? base.radio
                : `${styles.categoryOption} ${
                    props.value === o.value ? styles.categoryOptionActive : ""
                  }`
            }
          >
            <input
              type="radio"
              name={field.key}
              value={o.value}
              checked={props.value === o.value}
              onChange={() => props.onChange(o.value)}
              disabled={props.disabled}
            />
            {compact ? (
              o.label
            ) : o.description ? (
              <span>
                <span className={styles.categoryTitle}>{o.label}</span>
                <span className={styles.categoryDesc}>{o.description}</span>
              </span>
            ) : (
              <span className={styles.categoryTitle}>{o.label}</span>
            )}
          </label>
        ))}
      </div>
      {props.error && <p className={styles.fieldError}>{props.error}</p>}
    </fieldset>
  );
}

function resolve(props: SponsorFormProps) {
  const { token, mode } = props;
  const base = `/api/sponsor-forms/${encodeURIComponent(token)}`;
  const home = `/sponsor-forms/${encodeURIComponent(token)}`;

  if (mode.kind === "pre-summit-upload") {
    return {
      def: PRE_SUMMIT_VIDEO_UPLOAD as SponsorFormDef,
      endpoint: `${base}/pre-summit-video/upload`,
      payload: {},
      redirectPath: `${home}?saved=pre-summit-video-upload`,
    };
  }
  return {
    def: SPONSOR_FORMS[mode.slug] as SponsorFormDef,
    endpoint: base,
    payload: { form: mode.slug, submissionId: mode.submissionId ?? null },
    redirectPath: `${home}?saved=${mode.slug}`,
  };
}

/** Renders any sponsor form from its config in src/lib/sponsorForms.ts. */
export default function SponsorForm(props: SponsorFormProps) {
  const { sponsor, overrides, mode, token } = props;
  const { tier } = sponsor;
  const { def, endpoint, payload, redirectPath } = resolve(props);
  const readOnly = Boolean(props.readOnlyMessage);

  const {
    answers,
    setAnswer,
    errors,
    isSubmitting,
    error,
    uploadsInProgress,
    trackUpload,
    handleSubmit,
  } = useSponsorForm({
    def,
    tier,
    overrides,
    endpoint,
    payload,
    redirectPath,
    initialAnswers: () => {
      const start = emptyAnswers(def, tier, overrides);
      if (mode.kind === "form") {
        start.companyName = sponsor.companyName;
        start.contactName = sponsor.contactName;
        start.contactEmail = sponsor.contactEmail;
      }
      // Previous answers win, but the company name always comes from the sponsor record.
      const merged: SponsorAnswers = {
        ...start,
        ...(props.initialAnswers as SponsorAnswers | undefined),
        ...(mode.kind === "form" ? { companyName: sponsor.companyName } : {}),
      };
      // After a move to a lower tier, saved rows can exceed the new limit.
      for (const field of def.sections.flatMap((s) => s.fields)) {
        if (field.type !== "repeat" || !Array.isArray(merged[field.key])) continue;
        merged[field.key] = (merged[field.key] as RepeatRow[]).slice(0, repeatCount(field, tier, overrides));
      }
      return merged;
    },
  });

  const disabled = isSubmitting || readOnly;

  function renderField(field: SponsorField) {
    const common = { error: errors[field.key], disabled };

    switch (field.type) {
      case "text":
      case "email":
      case "url":
        return (
          <TextField
            key={field.key}
            {...common}
            disabled={disabled || field.readOnly}
            name={field.key}
            label={field.label}
            value={(answers[field.key] as string) ?? ""}
            onChange={(e) => setAnswer(field.key, e.target.value)}
            type={field.type}
            required={field.required && !field.readOnly}
            hint={field.readOnly ? "Set by the True North Spatial 2027 team." : field.hint}
            full={!field.half}
            placeholder={field.placeholder}
            autoComplete={field.autoComplete}
          />
        );
      case "longtext": {
        const value = (answers[field.key] as string) ?? "";
        const words = countWords(value);
        return (
          <TextField
            key={field.key}
            {...common}
            name={field.key}
            label={field.label}
            value={value}
            onChange={(e) => setAnswer(field.key, e.target.value)}
            multiline
            rows={field.rows ?? 5}
            required={field.required}
            hint={field.hint}
            full
            placeholder={field.placeholder}
            extra={
              field.maxWords ? (
                <span
                  className={`${styles.counter} ${
                    words > field.maxWords ? styles.counterOver : ""
                  }`}
                >
                  {words} / {field.maxWords} words
                </span>
              ) : undefined
            }
          />
        );
      }
      case "choice":
        if (field.display === "select") {
          const current = field.options.find((o) => o.value === answers[field.key]);
          return (
            <SelectField
              key={field.key}
              {...common}
              name={field.key}
              label={field.label}
              value={current?.label ?? ""}
              options={field.options.map((o) => o.label)}
              onChange={(e) =>
                setAnswer(
                  field.key,
                  field.options.find((o) => o.label === e.target.value)?.value ?? ""
                )
              }
              required={field.required}
              full={!field.half}
              placeholder="Please select"
            />
          );
        }
        return (
          <ChoiceField
            key={field.key}
            {...common}
            field={field}
            value={(answers[field.key] as string) ?? ""}
            onChange={(v) => setAnswer(field.key, v)}
          />
        );
      case "checkbox":
        return (
          <div key={field.key} className={`${base.field} ${base.fieldFull}`}>
            <CheckboxField
              {...common}
              checked={answers[field.key] === true}
              onChange={(checked) => setAnswer(field.key, checked)}
              label={field.label}
              required={field.required}
            />
          </div>
        );
      case "file":
        return (
          <FileOrLinkField
            key={field.key}
            {...common}
            field={field}
            value={answers[field.key] as FileAnswer}
            onChange={(v) => setAnswer(field.key, v)}
            onUploadState={trackUpload}
          />
        );
      case "repeat":
        return (
          <RepeatGroup
            key={field.key}
            field={field}
            max={repeatCount(field, tier, overrides)}
            rows={(answers[field.key] as RepeatRow[]) ?? []}
            onChange={(rows) => setAnswer(field.key, rows)}
            errors={errors}
            disabled={disabled}
          />
        );
    }
  }

  const sections = def.sections
    .map((s) => ({ ...s, fields: s.fields.filter((f) => isFieldVisible(f, tier, overrides)) }))
    .filter((s) => s.fields.length > 0);

  return (
    <section className={base.page}>
      <div className={base.shell}>
        <div className={base.hero}>
          <p className={base.kicker}>
            True North Spatial 2027 · {tierLabel(tier)} Sponsor · {sponsor.companyName}
          </p>
          <h1>{def.title(tierLabel(tier))}</h1>
          <p>
            <Link href={`/sponsor-forms/${encodeURIComponent(token)}`} className={local.backLink}>
              ← Back to your sponsor page
            </Link>
          </p>
        </div>

        <div className={base.card}>
          <form className={base.form} onSubmit={handleSubmit} noValidate>
            {props.readOnlyMessage && (
              <div className={local.note}>
                <p>{props.readOnlyMessage}</p>
              </div>
            )}

            <IntroBlocks blocks={def.intro(tier, overrides)} hideHeading={def.hideIntroHeading} />

            {mode.kind === "pre-summit-upload" && (
              <section className={base.section}>
                <div className={local.summary}>
                  <p>
                    <strong>Company:</strong> {sponsor.companyName}
                  </p>
                  <p>
                    <strong>Video title:</strong> {mode.videoTitle}
                  </p>
                </div>
              </section>
            )}

            {props.notice && (
              <div className={local.note}>
                <p>{props.notice}</p>
              </div>
            )}

            {sections.map((section, i) => (
              <section key={section.title} className={base.section}>
                <div className={base.sectionHeader}>
                  <h2>
                    {String.fromCharCode(65 + i)}. {section.title}
                  </h2>
                </div>
                {section.description && <p className={base.hint}>{section.description}</p>}
                <div className={base.grid2}>{section.fields.map(renderField)}</div>
              </section>
            ))}

            {!readOnly && (
              <SubmitBar
                label={def.submitLabel}
                error={error}
                isSubmitting={isSubmitting}
                uploading={uploadsInProgress > 0}
              />
            )}
          </form>
        </div>
      </div>
    </section>
  );
}

/** Like SubmitActions in AbstractFormParts, with a per-form button label. */
function SubmitBar(props: {
  label: string;
  error: string | null;
  isSubmitting: boolean;
  uploading: boolean;
}) {
  return (
    <div className={base.actions}>
      {props.uploading && (
        <p className={base.hint}>Please wait for your files to finish uploading.</p>
      )}
      {props.error && (
        <p className={`${base.message} ${base.messageError}`} role="alert">
          {props.error}
        </p>
      )}
      <button
        type="submit"
        className={base.submit}
        disabled={props.isSubmitting || props.uploading}
      >
        {props.isSubmitting ? "Submitting..." : props.label}
      </button>
    </div>
  );
}
