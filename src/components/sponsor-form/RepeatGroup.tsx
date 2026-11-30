"use client";

import {
  emptyRow,
  type FieldErrors,
  type RepeatFieldDef,
  type RepeatRow,
} from "@/lib/sponsorForms";
import { TextField, base, styles } from "@/components/abstract-form/AbstractFormParts";
import local from "./SponsorForm.module.css";

/** "Guest" → "guest", but "VIP dinner invitee" keeps its acronym. */
function lowerFirst(label: string) {
  return /^[A-Z]{2}/.test(label) ? label : label.charAt(0).toLowerCase() + label.slice(1);
}

function allowanceText(field: RepeatFieldDef, max: number) {
  const noun = lowerFirst(field.itemLabel);
  if (field.mode === "fixed") {
    return max === 1
      ? `Your tier includes one ${noun}.`
      : `Your tier includes ${max} ${noun}s.`;
  }
  return max === 1
    ? `Your tier includes one ${noun}.`
    : `Your tier includes up to ${max} ${noun}s.`;
}

/** Numbered rows of sub-fields, up to the tier's limit. */
export default function RepeatGroup(props: {
  field: RepeatFieldDef;
  max: number;
  rows: RepeatRow[];
  onChange: (rows: RepeatRow[]) => void;
  errors: FieldErrors;
  disabled?: boolean;
}) {
  const { field, max, rows, onChange, errors } = props;

  function setCell(index: number, key: string, value: string) {
    onChange(rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)));
  }

  const canAdd = field.mode === "addable" && rows.length < max;
  const canRemove = (i: number) => field.mode === "addable" && rows.length > Math.max(field.min, 1) && i >= field.min;

  return (
    <fieldset
      className={`${base.field} ${base.fieldFull}`}
      data-invalid={errors[field.key] ? "true" : undefined}
    >
      <legend className={base.label}>
        {field.label}
        {field.min > 0 && <span className={base.required}>*</span>}
      </legend>
      <p className={base.hint}>
        {allowanceText(field, max)}
        {field.hint ? ` ${field.hint}` : ""}
      </p>

      <div className={local.repeatList}>
        {rows.map((row, i) => (
          <div key={i} className={local.repeatItem}>
            <div className={local.repeatHeader}>
              <span className={local.repeatTitle}>
                {field.itemLabel} {rows.length > 1 || max > 1 ? i + 1 : ""}
                {i >= field.min && <span className={local.optional}> (optional)</span>}
              </span>
              {canRemove(i) && (
                <button
                  type="button"
                  className={local.linkButton}
                  onClick={() => onChange(rows.filter((_, j) => j !== i))}
                  disabled={props.disabled}
                >
                  Remove
                </button>
              )}
            </div>
            <div className={base.grid2}>
              {field.fields.map((sub) => {
                const path = `${field.key}.${i}.${sub.key}`;
                return (
                  <TextField
                    key={sub.key}
                    name={path}
                    label={sub.label}
                    value={row[sub.key] ?? ""}
                    onChange={(e) => setCell(i, sub.key, e.target.value)}
                    type={sub.type}
                    required={sub.required && i < field.min}
                    placeholder={sub.placeholder}
                    error={errors[path]}
                    disabled={props.disabled}
                    full={field.fields.length === 1}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {canAdd && (
        <button
          type="button"
          className={local.addButton}
          onClick={() => onChange([...rows, emptyRow(field)])}
          disabled={props.disabled}
        >
          + Add {rows.length === 0 ? "a" : "another"} {lowerFirst(field.itemLabel)}
        </button>
      )}

      {errors[field.key] && <p className={styles.fieldError}>{errors[field.key]}</p>}
    </fieldset>
  );
}
