/**
 * TNS2027 sponsor forms.
 *
 * Source: "TNS2027 Sponsor Forms: Tables for Kasra v1" (28 November 2026).
 * One table per form, one row per question, one column per tier. This file
 * is the single source of truth for the questions, the per-tier numbers and
 * the validation, and is used by both the client forms and the API routes.
 *
 * Forms 1, 3, 4 and 5 open with wording from "TNS2027 Sponsor Form
 * Templates", which has not been received yet. Those intros start with a
 * `placeholder` block. TODO: replace each placeholder with that wording.
 */

import { countWords, isValidEmail, isValidUrl } from "./abstractForm";

// ---------------------------------------------------------------------------
// Tiers
// ---------------------------------------------------------------------------

export const SPONSOR_TIERS = [
  { slug: "panorama", label: "Panorama" },
  { slug: "spatial", label: "Spatial" },
  { slug: "connectome", label: "Connectome" },
  { slug: "cellular", label: "Cellular" },
  { slug: "organelle", label: "Organelle" },
] as const;

export type TierSlug = (typeof SPONSOR_TIERS)[number]["slug"];

const ALL_TIERS: readonly TierSlug[] = SPONSOR_TIERS.map((t) => t.slug);

export function isTierSlug(value: unknown): value is TierSlug {
  return typeof value === "string" && (ALL_TIERS as readonly string[]).includes(value);
}

export function tierLabel(tier: TierSlug) {
  return SPONSOR_TIERS.find((t) => t.slug === tier)?.label ?? tier;
}

// ---------------------------------------------------------------------------
// Answers
// ---------------------------------------------------------------------------

export interface UploadedFile {
  url: string;
  key: string | null;
  name: string;
  size: number;
}

/** An upload field holds uploaded files, a link, or both. */
export interface FileAnswer {
  files: UploadedFile[];
  link: string;
}

export type RepeatRow = Record<string, string>;
export type AnswerValue = string | boolean | FileAnswer | RepeatRow[];
export type SponsorAnswers = Record<string, AnswerValue>;
export type FieldErrors = Partial<Record<string, string>>;

// ---------------------------------------------------------------------------
// Field definitions
// ---------------------------------------------------------------------------

interface BaseField {
  key: string;
  label: string;
  hint?: string;
  required?: boolean;
  /** Shown only for these tiers. Omitted means every tier. */
  tiers?: readonly TierSlug[];
  /** Half width; two half fields sit side by side. */
  half?: boolean;
  /** Temporarily hidden from every tier. Saved answers are kept. */
  hidden?: boolean;
}

export interface TextFieldDef extends BaseField {
  type: "text" | "email" | "url";
  placeholder?: string;
  autoComplete?: string;
  /** Filled from the sponsor record and shown read-only. */
  readOnly?: boolean;
}

export interface LongTextFieldDef extends BaseField {
  type: "longtext";
  maxWords?: number;
  rows?: number;
  placeholder?: string;
}

export interface ChoiceFieldDef extends BaseField {
  type: "choice";
  options: readonly { value: string; label: string; description?: string }[];
  /** "radio" (default) or a dropdown. */
  display?: "radio" | "select";
}

export interface CheckboxFieldDef extends BaseField {
  type: "checkbox";
}

export interface FileFieldDef extends BaseField {
  type: "file";
  /** Lowercase extensions without the dot, e.g. ["mp4"]. */
  extensions: readonly string[];
  maxSizeMb: number;
  multiple?: boolean;
  /** Lets the sponsor share a link instead of uploading. */
  allowLink?: boolean;
}

export interface SubFieldDef {
  key: string;
  label: string;
  type: "text" | "email" | "url";
  required?: boolean;
  placeholder?: string;
}

export interface RepeatFieldDef extends BaseField {
  type: "repeat";
  /** Label for one row, numbered on screen, e.g. "Guest" → "Guest 1". */
  itemLabel: string;
  fields: readonly SubFieldDef[];
  /** Rows per tier. A tier missing here, or set to 0, hides the question. */
  count: Partial<Record<TierSlug, number>>;
  /** "fixed" shows every row; "addable" starts with one and adds up to the count. */
  mode: "fixed" | "addable";
  /** Rows that must be filled in. */
  min: number;
}

export type SponsorField =
  | TextFieldDef
  | LongTextFieldDef
  | ChoiceFieldDef
  | CheckboxFieldDef
  | FileFieldDef
  | RepeatFieldDef;

export interface SponsorSection {
  title: string;
  description?: string;
  fields: readonly SponsorField[];
}

export type IntroBlock =
  | { kind: "placeholder" }
  | { kind: "p"; text: string }
  | { kind: "heading"; text: string }
  | { kind: "list"; items: readonly string[] }
  | { kind: "callout"; text: string };

/**
 * Per-sponsor limits that replace a repeat question's tier count, keyed by
 * question key. Used for Guest Passes, where the admin enters the number of
 * guest passes the sponsor has left.
 */
export type CountOverrides = Partial<Record<string, number>>;

export const INTRO_PLACEHOLDER_TEXT =
  "[Introduction text to be added from TNS2027 Sponsor Form Templates]";

export type SponsorFormSlug =
  | "pre-summit-video"
  | "visibility"
  | "digital-abstracts"
  | "live-talk"
  | "guest-passes"
  | "co-branded-video";

/** Config shared by the six forms and the Pre-Summit Video upload step. */
export interface SponsorFormDef {
  /** Page heading. Receives the tier label, or null when the tier is not fixed. */
  title: (tier: string | null) => string;
  intro: (tier: TierSlug | null, overrides?: CountOverrides) => IntroBlock[];
  /** Hides the "Introduction" heading above the intro blocks. */
  hideIntroHeading?: boolean;
  sections: readonly SponsorSection[];
  submitLabel: string;
  /** Extra checks across fields. */
  validate?: (
    answers: SponsorAnswers,
    tier: TierSlug | null,
    overrides?: CountOverrides
  ) => FieldErrors;
}

export interface SponsorFormConfig extends SponsorFormDef {
  slug: SponsorFormSlug;
  /** Short name, used on the sponsor page, in the admin and in page metadata. */
  name: string;
  /** One line for the sponsor page card. */
  summary: string;
  /** Tiers that receive this form. The tier always comes from the sponsor record. */
  tiers: readonly TierSlug[];
  /** Hidden from the sponsor until the admin opens it (Guest Passes). */
  opensLater?: boolean;
  /** Sponsors may submit several (Digital Abstracts); otherwise one per sponsor. */
  multiple?: boolean;
  thankYou: {
    lead: string;
    body: readonly string[];
  };
}

// ---------------------------------------------------------------------------
// Shared questions
// ---------------------------------------------------------------------------

const EVENT = "True North Spatial 2027";

const companyName: TextFieldDef = {
  key: "companyName",
  type: "text",
  label: "Sponsor company name",
  required: true,
  readOnly: true,
};

const contactName: TextFieldDef = {
  key: "contactName",
  type: "text",
  label: "Primary contact: full name",
  required: true,
  half: true,
  autoComplete: "name",
};

const contactEmail: TextFieldDef = {
  key: "contactEmail",
  type: "email",
  label: "Primary contact: email address",
  required: true,
  half: true,
  autoComplete: "email",
};

const sponsorDetails = (): SponsorSection => ({
  title: "Sponsor details",
  fields: [companyName, contactName, contactEmail],
});

const PASS_OPTIONS = [
  { value: "delegate", label: "A delegate pass" },
  { value: "guest", label: "A guest pass" },
] as const;

const VIDEO_EXTENSIONS = ["mp4"] as const;
const VIDEO_MAX_MB = 2048;
const VIDEO_SPEC = "MP4, 16:9 widescreen, 1920 × 1080 pixels.";
const LINK_HINT =
  "You can upload the file, or share a link to it (for example Google Drive, Dropbox or WeTransfer). Please make sure the link opens without signing in.";

function perTier<T>(values: readonly T[]): Record<TierSlug, T> {
  return Object.fromEntries(ALL_TIERS.map((t, i) => [t, values[i]])) as Record<
    TierSlug,
    T
  >;
}

function numberWord(n: number) {
  return ["no", "one", "two", "three", "four", "five", "six"][n] ?? String(n);
}

// ---------------------------------------------------------------------------
// Form 1 (shared): Pre-Summit Video
// ---------------------------------------------------------------------------

export const PRE_SUMMIT_ABSTRACT_MAX_WORDS = 150;

const preSummitVideo: SponsorFormConfig = {
  slug: "pre-summit-video",
  name: "Pre-Summit Video",
  summary: "Tell us about your video. The video upload button opens once your abstract is approved.",
  tiers: ALL_TIERS,
  title: () => `Pre-Summit Video for our Sponsors, ${EVENT}`,
  intro: () => [
    // TODO: wording from "TNS2027 Sponsor Form Templates". Placeholder hidden until the text arrives.
    // { kind: "placeholder" },
    { kind: "p", text: "This form is the same for every sponsorship tier and has two steps." },
    {
      kind: "list",
      items: [
        "Step 1, this form: tell us about your video, including its format, title, abstract and speakers.",
        "Step 2: once your abstract has been approved, the upload step opens on your sponsor page, where you can upload the finished video.",
      ],
    },
    {
      kind: "p",
      text: `The video is in English, delivered as an MP4 file in 16:9 widescreen format at 1920 × 1080 pixels. You are welcome to provide a French version as well. It will appear on the same ${EVENT} YouTube playlist as the French version.`,
    },
  ],
  sections: [
    sponsorDetails(),
    {
      title: "Your video",
      fields: [
        {
          key: "format",
          type: "choice",
          label: "Video format",
          required: true,
          options: [
            {
              value: "kawasaki",
              label: "Modified Kawasaki (10/5/30)",
              description: `The original Kawasaki format is the 10/20/30 rule from Guy Kawasaki, a venture capitalist and former Apple evangelist: a pitch should have 10 slides, last 20 minutes and use no text smaller than 30 point. The idea is that a small number of slides and large text force the speaker to keep only the essential message. For ${EVENT} we use a modified version, 10/5/30: 10 slides, 5 minutes, and no text smaller than 30 point.`,
            },
            {
              value: "pecha-kucha",
              label: "Pecha Kucha (20×20)",
              description: `Pecha Kucha, Japanese for "chit-chat", was created in Tokyo in 2003 by the architects Astrid Klein and Mark Dytham to keep presentations short. The talk has 20 slides, each shown for 20 seconds, and the slides advance automatically, so the speaker cannot stop or go back. The talk runs exactly 6 minutes and 40 seconds. Slides are mostly images with very little text.`,
            },
          ],
        },
        { key: "videoTitle", type: "text", label: "Video title", required: true },
        {
          key: "abstract",
          type: "longtext",
          label: "Abstract",
          required: true,
          maxWords: PRE_SUMMIT_ABSTRACT_MAX_WORDS,
          rows: 7,
          hint: `Maximum ${PRE_SUMMIT_ABSTRACT_MAX_WORDS} words. The video upload button opens once your abstract is approved.`,
        },
      ],
    },
    {
      title: "Speakers",
      fields: [
        {
          key: "speakerNames",
          type: "text",
          label: "Speaker name(s)",
          required: true,
          hint: "Please list every speaker who appears in the video.",
        },
        {
          key: "speakerAffiliations",
          type: "text",
          label: "Speaker affiliation(s)",
          required: true,
          hint: "Please list the affiliations in the same order as the speaker names.",
        },
        {
          key: "speakerBackground",
          type: "longtext",
          label: "Brief background of each speaker",
          required: true,
          rows: 6,
          hint: "A few sentences for each speaker, covering their role and expertise.",
        },
      ],
    },
  ],
  submitLabel: "Submit video details",
  thankYou: {
    lead: "We have received your video details.",
    body: [
      "We will review your abstract. Once it is approved, the video upload button will open on your sponsor page.",
    ],
  },
};

/** Step 2 of Form 1. Opened by a personal link once the abstract is approved. */
export const PRE_SUMMIT_VIDEO_UPLOAD: SponsorFormDef = {
  title: () => `Pre-Summit Video Upload, ${EVENT}`,
  intro: () => [
    {
      kind: "p",
      text: "Your abstract has been approved. Please upload your finished video below, or share a link to it.",
    },
  ],
  sections: [
    {
      title: "Video files",
      fields: [
        {
          key: "englishVideo",
          type: "file",
          label: "English video",
          required: true,
          extensions: VIDEO_EXTENSIONS,
          maxSizeMb: VIDEO_MAX_MB,
          allowLink: true,
          hint: `${VIDEO_SPEC} ${LINK_HINT}`,
        },
        {
          key: "frenchVideo",
          type: "file",
          label: "French version (optional)",
          extensions: VIDEO_EXTENSIONS,
          maxSizeMb: VIDEO_MAX_MB,
          allowLink: true,
          hint: `Same format as the English video. It will appear on the same ${EVENT} YouTube playlist.`,
        },
      ],
    },
  ],
  submitLabel: "Submit video",
};

// ---------------------------------------------------------------------------
// Form 2 (tiered): Visibility
// ---------------------------------------------------------------------------

export const COMPANY_DESCRIPTION_MAX_WORDS = 60;

const LEAD_CAPTURE_USERS = { panorama: 2, spatial: 2, connectome: 1, cellular: 1 } as const;
const BAG_INSERTS = { panorama: 5, spatial: 3, connectome: 1 } as const;

const BADGE_BRANDING_TEXT =
  `Badge Branding is an optional add-on, open to all sponsors. Your logo is featured on the official ${EVENT} summit badge worn by every attendee. The reverse of the badge carries a custom QR code linking to content of your choice, subject to our approval. It is $2,500 CAD per sponsor and limited to three sponsors. If you select Yes, we will contact you to confirm availability.`;

const VISIBILITY_TIER_NOTES: Record<TierSlug, string[]> = {
  panorama: [
    "Your co-branded video has its own form on your sponsor page, so you can complete this one first. The co-branded video is shown on LinkedIn twice before and twice after the summit, on our holding slides, and immediately before your live talk.",
    "Your vox pop is an exclusive one-on-one interview, filmed on Day 1.",
  ],
  spatial: ["Your vox pop is an exclusive one-on-one interview, filmed on Day 1."],
  connectome: [
    "You will be featured in an on-site live vox pop interview, as part of our sponsor spotlight series.",
  ],
  cellular: [
    "You will be featured in an on-site live vox pop interview, as part of our sponsor spotlight series.",
  ],
  organelle: [
    "You will be featured in an on-site live vox pop interview, as part of our sponsor spotlight series.",
  ],
};

const visibility: SponsorFormConfig = {
  slug: "visibility",
  name: "Visibility",
  summary: "Your logo, company profile, LinkedIn promotion, lead capture and delegate bag inserts.",
  tiers: ALL_TIERS,
  title: (tier) => `Visibility for our ${tier} Sponsors, ${EVENT}`,
  intro: (tier) => [
    {
      kind: "p",
      text: `Thank you for sponsoring ${EVENT}. This form collects everything our team needs to deliver your visibility benefits${
        tier ? ` as a ${tierLabel(tier)} Sponsor` : ""
      }: your company profile and logo, LinkedIn promotion, mentions from the stage, lead capture and delegate bag inserts.`,
    },
    ...(tier ? VISIBILITY_TIER_NOTES[tier].map((text) => ({ kind: "callout" as const, text })) : []),
    {
      kind: "p",
      text: "There is no need to choose interviewees in advance. On the day, our team will come to you and ask who would like to be interviewed.",
    },
  ],
  sections: [
    sponsorDetails(),
    {
      title: "Company profile",
      fields: [
        {
          key: "displayName",
          type: "text",
          label: "Company name exactly as it should appear",
          required: true,
          hint: "Please enter it exactly as it should appear on our website, on screen and in printed materials, including capitalization and punctuation.",
        },
        {
          key: "logoVector",
          type: "file",
          label: "Company logo: vector file",
          required: true,
          half: true,
          extensions: ["svg", "eps", "ai"],
          maxSizeMb: 50,
          hint: "SVG, EPS or AI format.",
        },
        {
          key: "logoPng",
          type: "file",
          label: "Company logo: PNG file(s)",
          required: true,
          half: true,
          extensions: ["png"],
          maxSizeMb: 50,
          multiple: true,
          hint: "High resolution, ideally with a transparent background. You can add more than one logo.",
        },
        {
          key: "description",
          type: "longtext",
          label: "Short company description",
          required: true,
          maxWords: COMPANY_DESCRIPTION_MAX_WORDS,
          rows: 4,
          hint: `Maximum ${COMPANY_DESCRIPTION_MAX_WORDS} words.`,
        },
        {
          key: "website",
          type: "url",
          label: "Company website",
          required: true,
          half: true,
          placeholder: "https://",
        },
        {
          key: "linkedinPage",
          type: "url",
          label: "Company LinkedIn page",
          required: true,
          half: true,
          placeholder: "https://www.linkedin.com/company/...",
        },
      ],
    },
    {
      title: "LinkedIn promotion",
      fields: [
        {
          key: "peopleToTag",
          type: "longtext",
          label: "People to tag on LinkedIn",
          rows: 4,
          hint: "Please list one person per line, with their full name and a link to their LinkedIn profile.",
          placeholder: "Jane Doe, https://www.linkedin.com/in/...",
        },
        {
          key: "brandVisuals",
          type: "file",
          label: "Brand visuals for LinkedIn posts",
          hidden: true, // Hidden for now.
          tiers: ["panorama", "spatial", "connectome"],
          extensions: ["png", "jpg", "jpeg", "webp", "gif", "svg"],
          maxSizeMb: 50,
          multiple: true,
          allowLink: true,
          hint: "Upload images we may use in posts about your company, or share a link to a folder.",
        },
      ],
    },
    {
      title: "At the summit",
      fields: [
        {
          key: "pronunciation",
          type: "text",
          label: "How is your company name pronounced?",
          required: true,
          hint: "Please write it out phonetically, so our MC can introduce you correctly.",
        },
        {
          key: "leadCaptureUsers",
          type: "repeat",
          label: "Lead capture users",
          itemLabel: "Lead capture user",
          mode: "fixed",
          min: 1,
          count: LEAD_CAPTURE_USERS,
          hint: "Please name the people from your team who will use lead capture at the summit.",
          fields: [
            { key: "name", label: "Full name", type: "text", required: true },
            { key: "email", label: "Email address", type: "email", required: true },
          ],
        },
        {
          key: "bagInserts",
          type: "repeat",
          label: "Delegate bag inserts",
          itemLabel: "Bag insert",
          mode: "addable",
          min: 0,
          count: BAG_INSERTS,
          hint: "Please describe each item you would like to include in the delegate bag.",
          fields: [
            {
              key: "description",
              label: "What is the item?",
              type: "text",
              required: true,
              placeholder: "For example, a brochure, a flyer or a small branded item",
            },
          ],
        },
      ],
    },
    {
      title: "Optional add-on",
      fields: [
        {
          key: "badgeBranding",
          type: "choice",
          label: "Would you like to add Badge Branding?",
          hidden: true, // Hidden for now, with its "Optional add-on" section.
          required: true,
          hint: BADGE_BRANDING_TEXT,
          options: [
            { value: "yes", label: "Yes" },
            { value: "no", label: "No" },
          ],
        },
      ],
    },
  ],
  submitLabel: "Submit visibility details",
  thankYou: {
    lead: "We have received your visibility details.",
    body: [
      "Our team will be in touch if we need anything further.",
      // Restore with the Badge Branding question:
      // "If you selected Badge Branding, we will contact you to confirm availability.",
    ],
  },
};

// ---------------------------------------------------------------------------
// Form 3 (tiered): Digital Abstracts
// ---------------------------------------------------------------------------

export const SPONSOR_ABSTRACT_MAX_WORDS = 250;

const GUEST_PASS_NOTE = `Note: Guest passes are reserved for invited scientists and VIP guests, and are separate from standard delegate passes. All recipients are subject to pre-approval by the ${EVENT} organizing committee.`;

export const ABSTRACT_ALLOWANCE = perTier([5, 3, 2, 1, 1]);

const digitalAbstracts: SponsorFormConfig = {
  slug: "digital-abstracts",
  name: "Digital Abstracts",
  summary: "Submit an abstract for each digital poster or 5-slide deck in the Digital Gallery.",
  tiers: ALL_TIERS,
  multiple: true,
  title: (tier) => `Digital Abstracts for our ${tier} Sponsors, ${EVENT}`,
  hideIntroHeading: true,
  intro: (tier) => {
    const n = tier ? ABSTRACT_ALLOWANCE[tier] : 0;
    return [
      // TODO: wording from "TNS2027 Sponsor Form Templates". Placeholder hidden until the text arrives.
      // { kind: "placeholder" },
      ...(tier
        ? [
            {
              kind: "callout" as const,
              text:
                n === 1
                  ? `As a ${tierLabel(tier)} Sponsor, you may submit one abstract.`
                  : `As a ${tierLabel(tier)} Sponsor, you may submit up to ${numberWord(n)} abstracts. Please complete this form once for each abstract.`,
            },
          ]
        : []),
      { kind: "heading", text: "Before you begin" },
      {
        kind: "list",
        items: [
          "An abstract submission is required for every digital poster.",
          `Accepted work is shown in the ${EVENT} Digital Gallery, before and during the summit, with a custom QR code on the presenting author's badge.`,
          "You may present one digital poster or a 5-slide deck. Both are designed for a screen: widescreen 16:9, landscape, 1920 × 1080 pixels or larger, saved as a PDF.",
          "Sponsor abstracts are not eligible for selection as oral presentations.",
          "You may invite a guest to present. A guest presenter counts toward your tier's guest passes.",
          "Once your abstract is confirmed, the presenting author will receive a link to register.",
        ],
      },
      { kind: "callout", text: GUEST_PASS_NOTE },
    ];
  },
  sections: [
    sponsorDetails(),
    {
      title: "Abstract",
      fields: [
        { key: "abstractTitle", type: "text", label: "Abstract title", required: true },
        {
          key: "abstract",
          type: "longtext",
          label: "Abstract",
          required: true,
          maxWords: SPONSOR_ABSTRACT_MAX_WORDS,
          rows: 10,
          hint: `Maximum ${SPONSOR_ABSTRACT_MAX_WORDS} words, excluding the title, authors and affiliations.`,
        },
        {
          key: "authors",
          type: "longtext",
          label: "Authors and affiliations, in order of authorship",
          required: true,
          rows: 4,
          hint: "Please list one author per line with their affiliation, in the order they should appear.",
        },
        {
          key: "presentationFormat",
          type: "choice",
          label: "Presentation format",
          required: true,
          options: [
            { value: "poster", label: "One digital poster (a single screen)" },
            { value: "deck", label: "A 5-slide deck" },
          ],
        },
      ],
    },
    {
      title: "Presenting author",
      fields: [
        { key: "presenterName", type: "text", label: "Full name", required: true, half: true },
        { key: "presenterEmail", type: "email", label: "Email address", required: true, half: true },
        { key: "presenterAffiliation", type: "text", label: "Affiliation", required: true },
        {
          key: "presenterBackground",
          type: "longtext",
          label: "Brief background of the presenting author",
          required: true,
          rows: 4,
          hint: "A few sentences covering their role and expertise.",
        },
        {
          key: "presenterPass",
          type: "choice",
          label: "Which pass will the presenting author use?",
          required: true,
          options: PASS_OPTIONS,
          hint: "Choose a guest pass if the presenting author is a guest you have invited to present. Guest presenters count toward your tier's guest passes.",
        },
        {
          key: "attendanceConfirmed",
          type: "checkbox",
          label: `I confirm that the presenting author will attend ${EVENT} in person.`,
          required: true,
        },
      ],
    },
  ],
  submitLabel: "Submit abstract",
  thankYou: {
    lead: "We have received your abstract.",
    body: [
      "Once your abstract is confirmed, the presenting author will receive a link to register.",
      "If your tier allows more than one abstract, you can add the next one from this page.",
    ],
  },
};

// ---------------------------------------------------------------------------
// Form 4 (tiered): Live Talk — Panorama and Spatial only
// ---------------------------------------------------------------------------

const TALK_MINUTES: Partial<Record<TierSlug, number>> = { panorama: 30, spatial: 15 };

const liveTalk: SponsorFormConfig = {
  slug: "live-talk",
  name: "Live Talk",
  summary: "Your talk title, abstract and speaker details.",
  tiers: ["panorama", "spatial"],
  title: (tier) => `Live Talk for our ${tier} Sponsors, ${EVENT}`,
  hideIntroHeading: true,
  intro: (tier) => [
    // TODO: wording from "TNS2027 Sponsor Form Templates". Placeholder hidden until the text arrives.
    // { kind: "placeholder" },
    ...(tier && TALK_MINUTES[tier]
      ? [
          {
            kind: "callout" as const,
            text: `As a ${tierLabel(tier)} Sponsor, you have a live talk of up to ${TALK_MINUTES[tier]} minutes in the ${EVENT} program.${
              tier === "panorama"
                ? " Your co-branded video is screened immediately before your talk."
                : ""
            }`,
          },
        ]
      : []),
  ],
  sections: [
    sponsorDetails(),
    {
      title: "Talk",
      fields: [
        { key: "talkTitle", type: "text", label: "Talk title", required: true },
        {
          key: "abstract",
          type: "longtext",
          label: "Abstract",
          required: true,
          maxWords: SPONSOR_ABSTRACT_MAX_WORDS,
          rows: 10,
          hint: `Maximum ${SPONSOR_ABSTRACT_MAX_WORDS} words.`,
        },
      ],
    },
    {
      title: "Speaker",
      fields: [
        { key: "speakerName", type: "text", label: "Full name", required: true, half: true },
        { key: "speakerEmail", type: "email", label: "Email address", required: true, half: true },
        { key: "speakerAffiliation", type: "text", label: "Affiliation", required: true },
        {
          key: "speakerBackground",
          type: "longtext",
          label: "Brief background of the speaker",
          required: true,
          rows: 4,
          hint: "A few sentences covering their role and expertise.",
        },
        {
          key: "speakerHeadshot",
          type: "file",
          label: "Speaker headshot",
          required: true,
          extensions: ["jpg", "jpeg", "png"],
          maxSizeMb: 25,
          hint: "A professional portrait in JPG or PNG format, at high resolution.",
        },
        {
          key: "speakerPass",
          type: "choice",
          label: "Which pass will the speaker use?",
          required: true,
          options: PASS_OPTIONS,
          hint: "Choose a guest pass if the speaker is a guest you have invited. Guest speakers count toward your tier's guest passes. A Luma registration link will be sent to the speaker directly upon abstract approval and speaker review.",
        },
      ],
    },
  ],
  submitLabel: "Submit talk details",
  thankYou: {
    lead: "We have received your live talk details.",
    body: ["Our team will be in touch if we need anything further."],
  },
};

// ---------------------------------------------------------------------------
// Form 5 (tiered): Guest Passes and VIP Dinner
// ---------------------------------------------------------------------------

/** Full tier allowance, before any presenter passes are deducted. */
const GUEST_PASSES = perTier([4, 2, 2, 2, 2]);
const VIP_INVITEES = perTier([2, 2, 2, 1, 1]);

function guestPassesFor(tier: TierSlug | null, overrides?: CountOverrides) {
  if (!tier) return 0;
  const full = GUEST_PASSES[tier];
  const left = overrides?.guests;
  return left === undefined ? full : Math.max(0, Math.min(left, full));
}

function plural(n: number, one: string, many: string) {
  return `${numberWord(n)} ${n === 1 ? one : many}`;
}

function guestAllowanceText(tier: TierSlug, overrides?: CountOverrides) {
  const full = GUEST_PASSES[tier];
  const left = guestPassesFor(tier, overrides);
  const passes = plural(full, "guest pass", "guest passes");
  const vip = plural(VIP_INVITEES[tier], "VIP dinner invitation", "VIP dinner invitations");
  if (left === full) {
    return `Your ${tierLabel(tier)} sponsorship includes ${passes} and ${vip}.`;
  }
  return `Your ${tierLabel(tier)} sponsorship includes ${passes}. After the passes used for presenting authors and speakers, you have ${plural(left, "guest pass", "guest passes")} remaining. You also have ${vip}.`;
}

const guestPasses: SponsorFormConfig = {
  slug: "guest-passes",
  name: "Guest Passes and VIP Dinner",
  summary: "Name your guests and your VIP dinner invitees.",
  tiers: ALL_TIERS,
  opensLater: true,
  title: (tier) => `Guest Passes and VIP Dinner for our ${tier} Sponsors, ${EVENT}`,
  intro: (tier, overrides) => [
    // TODO: wording from "TNS2027 Sponsor Form Templates". Placeholder hidden until the text arrives.
    // { kind: "placeholder" },
    ...(tier ? [{ kind: "callout" as const, text: guestAllowanceText(tier, overrides) }] : []),
    { kind: "heading", text: "Delegate passes" },
    {
      kind: "p",
      text: "Your delegates register themselves through the Luma link in our email. For reference, conference passes by tier are: Panorama 6, Spatial 4, Connectome 4, Cellular 2 and Organelle 1.",
    },
    { kind: "heading", text: "Guest passes" },
    {
      kind: "list",
      items: [
        "Guest passes are for invited scientists and guests, and are separate from delegate passes.",
        "Every guest needs approval from the Organizing Committee. Guests are not registered through this form: we will review the names you submit, and each approved guest will receive a link to register directly.",
        "A guest already named as a presenting author or speaker does not need to be listed again.",
      ],
    },
    { kind: "heading", text: "VIP dinner" },
    {
      kind: "list",
      items: [
        `VIP dinner invitations can only go to people registered for ${EVENT}.`,
        "Invitees are named in advance, and invitations cannot be passed on to someone else.",
      ],
    },
    ...(tier !== "organelle"
      ? [
          { kind: "heading" as const, text: "Additional exhibit support passes" },
          {
            kind: "p" as const,
            text: "Additional exhibit support passes are available at $350 each. If you need them, please let us know and we will send you a link.",
          },
        ]
      : []),
  ],
  sections: [
    sponsorDetails(),
    {
      title: "Guests",
      fields: [
        {
          key: "guests",
          type: "repeat",
          label: "Guests",
          itemLabel: "Guest",
          mode: "addable",
          min: 0,
          count: GUEST_PASSES,
          fields: [
            { key: "fullName", label: "Full name", type: "text", required: true },
            { key: "email", label: "Email address", type: "email", required: true },
            { key: "affiliation", label: "Affiliation", type: "text", required: true },
          ],
        },
      ],
    },
    {
      title: "VIP dinner",
      fields: [
        {
          key: "vipInvitees",
          type: "repeat",
          label: "VIP dinner invitees",
          itemLabel: "VIP dinner invitee",
          mode: "fixed",
          min: 0,
          count: VIP_INVITEES,
          fields: [
            { key: "fullName", label: "Full name", type: "text", required: true },
            { key: "jobTitle", label: "Job title", type: "text", required: true },
            { key: "email", label: "Email address", type: "email", required: true },
            {
              key: "dietary",
              label: "Dietary requirements",
              type: "text",
              placeholder: "For example vegetarian, nut allergy, or none",
            },
          ],
        },
      ],
    },
  ],
  validate: (answers, tier, overrides) => {
    const filled = (key: string) =>
      Array.isArray(answers[key]) && (answers[key] as RepeatRow[]).some(rowHasContent);
    if (filled("guests") || filled("vipInvitees")) return {};
    return guestPassesFor(tier, overrides) > 0
      ? { guests: "Please add at least one guest or VIP dinner invitee." }
      : { vipInvitees: "Please add at least one VIP dinner invitee." };
  },
  submitLabel: "Submit names",
  thankYou: {
    lead: "We have received your guest and VIP dinner details.",
    body: [
      "The Organizing Committee will review the names you have submitted. Each approved guest will receive a link to register directly.",
    ],
  },
};

// ---------------------------------------------------------------------------
// Form 6 (Panorama only): Co-Branded Video
// ---------------------------------------------------------------------------

const coBrandedVideo: SponsorFormConfig = {
  slug: "co-branded-video",
  name: "Co-Branded Video",
  summary: "Send us your 60-second company video for the co-branded video.",
  tiers: ["panorama"],
  title: () => `Co-Branded Video for our Panorama Sponsors, ${EVENT}`,
  intro: () => [
    { kind: "p", text: "Please send us your own 60-second company video." },
    {
      kind: "p",
      text: `We add the Panoramics and ${EVENT} covers at the front and back, followed by 30 seconds from Panoramics. Your video plays first.`,
    },
    {
      kind: "p",
      text: "The finished co-branded video is shown on LinkedIn twice before and twice after the summit, on our holding slides throughout the summit, and immediately before your live talk.",
    },
    {
      kind: "p",
      text: "This form is separate from the Visibility form, so you do not need to hold that one back while your video is in production.",
    },
  ],
  sections: [
    {
      title: "Sponsor details",
      fields: [
        companyName,
        { ...contactName, label: "Contact for questions about the video: full name" },
        { ...contactEmail, label: "Contact for questions about the video: email address" },
      ],
    },
    {
      title: "Your video",
      fields: [
        {
          key: "companyVideo",
          type: "file",
          label: "Your 60-second company video",
          required: true,
          extensions: VIDEO_EXTENSIONS,
          maxSizeMb: VIDEO_MAX_MB,
          hint: VIDEO_SPEC,
        },
      ],
    },
  ],
  submitLabel: "Submit video",
  thankYou: {
    lead: "We have received your company video.",
    body: ["We will be in touch if we have any questions about the video."],
  },
};

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------

export const SPONSOR_FORMS: Record<SponsorFormSlug, SponsorFormConfig> = {
  "pre-summit-video": preSummitVideo,
  visibility,
  "digital-abstracts": digitalAbstracts,
  "live-talk": liveTalk,
  "guest-passes": guestPasses,
  "co-branded-video": coBrandedVideo,
};

export function getSponsorForm(slug: unknown): SponsorFormConfig | null {
  return typeof slug === "string" && slug in SPONSOR_FORMS
    ? SPONSOR_FORMS[slug as SponsorFormSlug]
    : null;
}

/** The forms a tier receives, in the order of the sponsor forms document. */
export function formsForTier(tier: TierSlug) {
  return Object.values(SPONSOR_FORMS).filter((f) => f.tiers.includes(tier));
}

// ---------------------------------------------------------------------------
// Visibility, initial state, validation
// ---------------------------------------------------------------------------

export function repeatCount(
  field: RepeatFieldDef,
  tier: TierSlug | null,
  overrides?: CountOverrides
) {
  if (!tier) return 0;
  const tierCount = field.count[tier] ?? 0;
  const override = overrides?.[field.key];
  // An override can lower the tier allowance, never raise it.
  return override === undefined ? tierCount : Math.max(0, Math.min(override, tierCount));
}

export function isFieldVisible(
  field: SponsorField,
  tier: TierSlug | null,
  overrides?: CountOverrides
) {
  if (field.hidden) return false;
  if (field.tiers && (!tier || !field.tiers.includes(tier))) return false;
  if (field.type === "repeat") return repeatCount(field, tier, overrides) > 0;
  return true;
}

export function visibleFields(
  def: SponsorFormDef,
  tier: TierSlug | null,
  overrides?: CountOverrides
) {
  return def.sections.flatMap((s) =>
    s.fields.filter((f) => isFieldVisible(f, tier, overrides))
  );
}

export const emptyFileAnswer = (): FileAnswer => ({ files: [], link: "" });

export function emptyRow(field: RepeatFieldDef): RepeatRow {
  return Object.fromEntries(field.fields.map((f) => [f.key, ""]));
}

function initialRowCount(
  field: RepeatFieldDef,
  tier: TierSlug | null,
  overrides?: CountOverrides
) {
  const max = repeatCount(field, tier, overrides);
  return field.mode === "fixed" ? max : Math.min(max, Math.max(field.min, 1));
}

export function emptyAnswers(
  def: SponsorFormDef,
  tier: TierSlug | null,
  overrides?: CountOverrides
): SponsorAnswers {
  const answers: SponsorAnswers = {};
  for (const field of def.sections.flatMap((s) => s.fields)) {
    switch (field.type) {
      case "checkbox":
        answers[field.key] = false;
        break;
      case "file":
        answers[field.key] = emptyFileAnswer();
        break;
      case "repeat":
        answers[field.key] = Array.from({ length: initialRowCount(field, tier, overrides) }, () =>
          emptyRow(field)
        );
        break;
      default:
        answers[field.key] = "";
    }
  }
  return answers;
}

export function rowHasContent(row: RepeatRow) {
  return Object.values(row).some((v) => typeof v === "string" && v.trim() !== "");
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

function checkFormat(type: "text" | "email" | "url", value: string): string | null {
  if (!value) return null;
  if (type === "email" && !isValidEmail(value)) return "Please enter a valid email address.";
  if (type === "url" && !isValidUrl(value)) return "Please enter a full link, starting with https://";
  return null;
}

function fileExtension(name: string) {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot + 1).toLowerCase();
}

/** Client-side check before a file is uploaded. Returns an error or null. */
export function checkFileForField(field: FileFieldDef, file: { name: string; size: number }) {
  if (!field.extensions.includes(fileExtension(file.name))) {
    return `Please choose a ${formatExtensions(field.extensions)} file.`;
  }
  if (file.size > field.maxSizeMb * 1024 * 1024) {
    return `This file is larger than ${formatSize(field.maxSizeMb)}. Please choose a smaller file${
      field.allowLink ? ", or share a link instead" : ""
    }.`;
  }
  return null;
}

export function formatExtensions(extensions: readonly string[]) {
  const upper = extensions.map((e) => e.toUpperCase());
  return upper.length <= 1
    ? upper.join("")
    : `${upper.slice(0, -1).join(", ")} or ${upper[upper.length - 1]}`;
}

function formatSize(mb: number) {
  return mb >= 1024 ? `${mb / 1024} GB` : `${mb} MB`;
}

/** Returns a map of field key (or "key.row.sub") to message; empty means valid. */
export function validateSponsorAnswers(
  def: SponsorFormDef,
  tier: TierSlug | null,
  answers: SponsorAnswers,
  overrides?: CountOverrides
): FieldErrors {
  const errors: FieldErrors = {};

  for (const field of visibleFields(def, tier, overrides)) {
    const value = answers[field.key];

    switch (field.type) {
      case "text":
      case "email":
      case "url": {
        const v = str(value);
        if (field.required && !v) errors[field.key] = "This field is required.";
        else {
          const formatError = checkFormat(field.type, v);
          if (formatError) errors[field.key] = formatError;
        }
        break;
      }
      case "longtext": {
        const v = str(value);
        if (field.required && !v) errors[field.key] = "This field is required.";
        else if (field.maxWords && countWords(v) > field.maxWords) {
          errors[field.key] = `Please keep this to ${field.maxWords} words or fewer.`;
        }
        break;
      }
      case "choice": {
        const v = str(value);
        if (v && !field.options.some((o) => o.value === v)) {
          errors[field.key] = "Please choose one of the options.";
        } else if (field.required && !v) {
          errors[field.key] = "Please choose an option.";
        }
        break;
      }
      case "checkbox":
        if (field.required && value !== true) errors[field.key] = "Please confirm to continue.";
        break;
      case "file": {
        const answer = value as FileAnswer | undefined;
        const link = str(answer?.link);
        const hasFiles = (answer?.files?.length ?? 0) > 0;
        if (link && !isValidUrl(link)) {
          errors[field.key] = "Please enter a full link, starting with https://";
        } else if (field.required && !hasFiles && !link) {
          errors[field.key] = field.allowLink
            ? "Please upload a file or share a link."
            : "Please upload a file.";
        }
        break;
      }
      case "repeat": {
        const rows = Array.isArray(value) ? (value as RepeatRow[]) : [];
        const max = repeatCount(field, tier, overrides);
        if (rows.length > max) {
          errors[field.key] = `You can add up to ${max}.`;
          break;
        }
        rows.forEach((row, i) => {
          const mustFill = i < field.min;
          if (!mustFill && !rowHasContent(row)) return;
          for (const sub of field.fields) {
            const v = str(row[sub.key]);
            const path = `${field.key}.${i}.${sub.key}`;
            if (sub.required && !v) errors[path] = "Required.";
            else {
              const formatError = checkFormat(sub.type, v);
              if (formatError) errors[path] = formatError;
            }
          }
        });
        break;
      }
    }
  }

  return { ...def.validate?.(answers, tier, overrides), ...errors };
}

// ---------------------------------------------------------------------------
// Server-side clean-up
// ---------------------------------------------------------------------------

function cleanFileAnswer(value: unknown): FileAnswer {
  const raw = (value ?? {}) as Partial<FileAnswer>;
  const files = Array.isArray(raw.files) ? raw.files : [];
  return {
    files: files
      .filter((f) => f && typeof f.url === "string" && isValidUrl(f.url))
      .map((f) => ({
        url: f.url,
        key: typeof f.key === "string" ? f.key : null,
        name: str(f.name),
        size: typeof f.size === "number" ? f.size : 0,
      })),
    link: str(raw.link),
  };
}

/**
 * Keeps only the questions shown for this tier, trims text and lowercases
 * emails. Unknown keys from the client are dropped.
 */
export function cleanSponsorAnswers(
  def: SponsorFormDef,
  tier: TierSlug | null,
  raw: Record<string, unknown>,
  overrides?: CountOverrides
): SponsorAnswers {
  const answers: SponsorAnswers = {};

  for (const field of visibleFields(def, tier, overrides)) {
    const value = raw[field.key];
    switch (field.type) {
      case "checkbox":
        answers[field.key] = value === true;
        break;
      case "file":
        answers[field.key] = cleanFileAnswer(value);
        break;
      case "repeat": {
        const rows = Array.isArray(value) ? value : [];
        answers[field.key] = rows.map((row) =>
          Object.fromEntries(
            field.fields.map((sub) => {
              const v = str((row as Record<string, unknown>)?.[sub.key]);
              return [sub.key, sub.type === "email" ? v.toLowerCase() : v];
            })
          )
        );
        break;
      }
      default: {
        const v = str(value);
        answers[field.key] = field.type === "email" ? v.toLowerCase() : v;
      }
    }
  }

  return answers;
}

/** Every uploaded file in a set of answers, for the admin view. */
export function collectFiles(
  def: SponsorFormDef,
  tier: TierSlug | null,
  answers: SponsorAnswers,
  overrides?: CountOverrides
) {
  return visibleFields(def, tier, overrides)
    .filter((f): f is FileFieldDef => f.type === "file")
    .flatMap((f) => {
      const answer = answers[f.key] as FileAnswer | undefined;
      return (answer?.files ?? []).map((file) => ({ field: f.key, ...file }));
    });
}

// ---------------------------------------------------------------------------
// Plain-text answers (admin view and CSV)
// ---------------------------------------------------------------------------

/** Every question of a form, across tiers, for CSV columns. */
export function allFields(def: SponsorFormDef) {
  return def.sections.flatMap((s) => s.fields);
}

/** A plain-text version of one answer. Empty string when there is none. */
export function answerToText(field: SponsorField, value: unknown): string {
  if (value === undefined || value === null) return "";
  switch (field.type) {
    case "checkbox":
      return value === true ? "Yes" : "No";
    case "choice":
      return field.options.find((o) => o.value === value)?.label ?? String(value);
    case "file": {
      const answer = value as Partial<FileAnswer>;
      return [...(answer.files ?? []).map((f) => f.url), ...(answer.link ? [answer.link] : [])].join(
        "\n"
      );
    }
    case "repeat": {
      const rows = Array.isArray(value) ? (value as RepeatRow[]) : [];
      return rows
        .filter(rowHasContent)
        .map((row) =>
          field.fields
            .map((sub) => str(row[sub.key]))
            .filter(Boolean)
            .join(", ")
        )
        .join("\n");
    }
    default:
      return typeof value === "string" ? value : String(value);
  }
}

/** The full guest-pass allowance for a tier, before presenter passes are deducted. */
export function guestPassAllowance(tier: TierSlug) {
  return GUEST_PASSES[tier];
}
