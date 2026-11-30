"use client";

import { ChangeEvent, useRef, useState } from "react";
import {
  checkFileForField,
  formatExtensions,
  type FileAnswer,
  type FileFieldDef,
} from "@/lib/sponsorForms";
import { uploadToS3 } from "@/lib/uploadToS3";
import { base, styles } from "@/components/abstract-form/AbstractFormParts";
import local from "./SponsorForm.module.css";

function formatBytes(bytes: number) {
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * Upload field. Files go straight to S3 when chosen, so submitting the form
 * only sends their URLs. With `allowLink`, the sponsor may paste a link instead.
 */
export default function FileOrLinkField(props: {
  field: FileFieldDef;
  value: FileAnswer;
  onChange: (value: FileAnswer) => void;
  onUploadState: (delta: 1 | -1) => void;
  error?: string;
  disabled?: boolean;
}) {
  const { field, value, onChange, onUploadState } = props;
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ name: string; fraction: number } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const id = `f-${field.key}`;

  async function handleFiles(e: ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (chosen.length === 0) return;
    setUploadError(null);

    for (const file of chosen) {
      const problem = checkFileForField(field, file);
      if (problem) {
        setUploadError(`${file.name}: ${problem}`);
        return;
      }
    }

    // Single-file fields replace the current file.
    let files = field.multiple ? [...value.files] : [];
    onUploadState(1);
    try {
      for (const file of chosen) {
        setProgress({ name: file.name, fraction: 0 });
        const result = await uploadToS3(file, "sponsors", (fraction) =>
          setProgress({ name: file.name, fraction })
        );
        files = [
          ...files,
          { url: result.objectUrl, key: result.key, name: file.name, size: file.size },
        ];
        onChange({ ...value, files });
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "The upload failed. Please try again.");
    } finally {
      setProgress(null);
      onUploadState(-1);
    }
  }

  function removeFile(index: number) {
    onChange({ ...value, files: value.files.filter((_, i) => i !== index) });
  }

  const shownError = uploadError ?? props.error;
  const busy = progress !== null;

  return (
    <div
      className={`${base.field} ${field.half ? "" : base.fieldFull}`}
      data-invalid={props.error ? "true" : undefined}
    >
      <label className={base.label} htmlFor={id}>
        {field.label}
        {field.required && <span className={base.required}>*</span>}
      </label>
      {field.hint && <p className={base.hint}>{field.hint}</p>}

      <div className={`${base.photoBox} ${local.uploadBox}`}>
        <div className={base.fileRow}>
          <label className={base.fileButton}>
            {busy
              ? "Uploading..."
              : value.files.length > 0 && !field.multiple
                ? "Replace file"
                : field.multiple
                  ? "Choose files"
                  : "Choose file"}
            <input
              ref={inputRef}
              id={id}
              type="file"
              className={base.fileInput}
              accept={field.extensions.map((e) => `.${e}`).join(",")}
              multiple={field.multiple}
              onChange={handleFiles}
              disabled={props.disabled || busy}
            />
          </label>
          <span className={base.fileName}>
            {formatExtensions(field.extensions)}, up to{" "}
            {field.maxSizeMb >= 1024 ? `${field.maxSizeMb / 1024} GB` : `${field.maxSizeMb} MB`}
            {field.multiple ? " each" : ""}
          </span>
        </div>

        {progress && (
          <div className={local.progress} aria-live="polite">
            <span>
              Uploading {progress.name} ({Math.round(progress.fraction * 100)}%)
            </span>
            <div className={local.progressTrack}>
              <div
                className={local.progressBar}
                style={{ width: `${Math.round(progress.fraction * 100)}%` }}
              />
            </div>
          </div>
        )}

        {value.files.length > 0 && (
          <ul className={local.fileList}>
            {value.files.map((file, i) => (
              <li key={`${file.url}-${i}`}>
                <span className={local.fileDone}>✓</span>
                <span className={local.fileListName}>{file.name}</span>
                <span className={base.fileName}>{formatBytes(file.size)}</span>
                <button
                  type="button"
                  className={local.linkButton}
                  onClick={() => removeFile(i)}
                  disabled={props.disabled || busy}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}

        {field.allowLink && (
          <div className={local.linkRow}>
            <label className={local.orLabel} htmlFor={`${id}-link`}>
              Or share a link
            </label>
            <input
              id={`${id}-link`}
              type="url"
              className={`${base.input} ${props.error ? styles.inputError : ""}`}
              placeholder="https://"
              value={value.link}
              onChange={(e) => onChange({ ...value, link: e.target.value })}
              disabled={props.disabled}
            />
          </div>
        )}
      </div>

      {shownError && <p className={styles.fieldError}>{shownError}</p>}
    </div>
  );
}
