/**
 * Shared rules for the TNS2027 abstract submission forms.
 * Used by both the client forms and the API route so the checks match.
 *
 * Programs:
 *  - "emerging"     Emerging Scientists (students)
 *  - "early-career" Early Career Scientists (professionals)
 */

export const ABSTRACT_PROGRAMS = ["emerging", "early-career"] as const;
export type AbstractProgram = (typeof ABSTRACT_PROGRAMS)[number];

/**
 * Submission deadlines, 11:59 PM ET (EST = UTC-5).
 * Internal fallback: either can be moved to 15 Feb 2027 (2027-02-16T04:59:59.999Z).
 */
export const ABSTRACT_DEADLINES: Record<AbstractProgram, { at: Date; label: string }> = {
  emerging: {
    at: new Date("2027-01-27T04:59:59.999Z"),
    label: "26 January 2027, 11:59 PM ET",
  },
  "early-career": {
    at: new Date("2027-02-01T04:59:59.999Z"),
    label: "31 January 2027, 11:59 PM ET",
  },
};

export function isPastDeadline(program: AbstractProgram, now = new Date()) {
  return now.getTime() > ABSTRACT_DEADLINES[program].at.getTime();
}

export const TITLE_MAX_CHARS = 180;
export const ABSTRACT_MAX_WORDS = 250;
export const KEYWORDS_MIN = 3;
export const KEYWORDS_MAX = 5;

export const SCIENTIFIC_AREAS = [
  "Spatial transcriptomics",
  "Spatial proteomics",
  "Single-cell sequencing",
  "Flow / mass cytometry",
  "Mass spectrometry",
  "Multimodal integration",
  "Computational methods",
  "Other",
] as const;

export interface Declaration {
  key: string;
  label: string;
}

const SHARED_DECLARATIONS = {
  sharing: {
    key: "sharing",
    label:
      "I consent to my abstract and 5-slide digital pitch deck to being shared on the TNS website, in Panoramics email updates and on social media.",
  },
  media: {
    key: "media",
    label: "I consent to being photographed and recorded at the summit.",
  },
} as const;

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+()\-.\s\d]{7,}$/;

export function isValidEmail(value: string) {
  return EMAIL_PATTERN.test(value.trim());
}

export function isValidPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  return PHONE_PATTERN.test(value.trim()) && digits.length >= 7;
}

export function isValidUrl(value: string) {
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function countWords(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function parseKeywords(text: string) {
  return text
    .split(/[,;\n]/)
    .map((k) => k.trim())
    .filter(Boolean);
}

export type FieldErrors = Partial<Record<string, string>>;

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

function makeNeed<T extends object>(input: T, errors: FieldErrors) {
  return (key: keyof T & string, message = "Required.") => {
    if (!str(input[key])) errors[key] = message;
  };
}

// ---------------------------------------------------------------------------
// Fields shared by both programs (sections "Your details", "Scientific
// abstract" and "Declarations")
// ---------------------------------------------------------------------------

export interface CommonAbstractInput {
  firstName: string;
  lastName: string;
  preferredName: string;
  pronouns: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl: string;

  title: string;
  authors: string;
  affiliations: string;
  scientificArea: string;
  scientificAreaOther: string;
  abstract: string;
  keywords: string;

  declarations: Record<string, boolean>;
}

export const emptyCommonInput = (
  declarations: readonly Declaration[]
): CommonAbstractInput => ({
  firstName: "",
  lastName: "",
  preferredName: "",
  pronouns: "",
  email: "",
  phone: "",
  location: "",
  linkedinUrl: "",
  title: "",
  authors: "",
  affiliations: "",
  scientificArea: "",
  scientificAreaOther: "",
  abstract: "",
  keywords: "",
  declarations: Object.fromEntries(declarations.map((d) => [d.key, false])),
});

function validateCommon(
  input: CommonAbstractInput,
  declarations: readonly Declaration[],
  errors: FieldErrors
) {
  const need = makeNeed(input, errors);

  need("firstName");
  need("lastName");
  need("email");
  if (str(input.email) && !isValidEmail(input.email)) {
    errors.email = "Enter a valid email address.";
  }
  need("phone");
  if (str(input.phone) && !isValidPhone(input.phone)) {
    errors.phone = "Enter a valid phone number.";
  }
  need("location");
  if (str(input.linkedinUrl) && !isValidUrl(input.linkedinUrl)) {
    errors.linkedinUrl = "Enter a full URL, starting with https://";
  }

  need("title");
  if (str(input.title).length > TITLE_MAX_CHARS) {
    errors.title = `Keep the title to ${TITLE_MAX_CHARS} characters or fewer.`;
  }
  need("authors");
  need("affiliations");
  if (!(SCIENTIFIC_AREAS as readonly string[]).includes(input.scientificArea)) {
    errors.scientificArea = "Choose a scientific area.";
  } else if (input.scientificArea === "Other") {
    need("scientificAreaOther", "Tell us the scientific area.");
  }
  need("abstract");
  if (countWords(input.abstract) > ABSTRACT_MAX_WORDS) {
    errors.abstract = `Keep the abstract to ${ABSTRACT_MAX_WORDS} words or fewer.`;
  }
  const keywordCount = parseKeywords(input.keywords).length;
  if (keywordCount < KEYWORDS_MIN || keywordCount > KEYWORDS_MAX) {
    errors.keywords = `Enter ${KEYWORDS_MIN} to ${KEYWORDS_MAX} keywords, separated by commas.`;
  }

  for (const d of declarations) {
    if (!input.declarations?.[d.key]) {
      errors[`declarations.${d.key}`] = "Required.";
    }
  }
}

function toCommonInput(
  body: Record<string, unknown>,
  declarations: readonly Declaration[]
): CommonAbstractInput {
  const decl = (body.declarations ?? {}) as Record<string, unknown>;
  return {
    firstName: str(body.firstName),
    lastName: str(body.lastName),
    preferredName: str(body.preferredName),
    pronouns: str(body.pronouns),
    email: str(body.email),
    phone: str(body.phone),
    location: str(body.location),
    linkedinUrl: str(body.linkedinUrl),
    title: str(body.title),
    authors: str(body.authors),
    affiliations: str(body.affiliations),
    scientificArea: str(body.scientificArea),
    scientificAreaOther: str(body.scientificAreaOther),
    abstract: str(body.abstract),
    keywords: str(body.keywords),
    declarations: Object.fromEntries(
      declarations.map((d) => [d.key, decl[d.key] === true])
    ),
  };
}

// ---------------------------------------------------------------------------
// Emerging Scientists
// ---------------------------------------------------------------------------

/** Age is measured on this day (the summit starts 27 April 2027). */
export const AGE_REFERENCE_DATE = { year: 2027, month: 4, day: 25 };

/** Labels and descriptions are verbatim from the ES call document. */
export const ES_CATEGORIES = [
  {
    value: "es-scholars-graduate",
    label: "ES Scholars: Graduate students",
    description:
      "PhD and Master's students, including clinicians enrolled in an MD/PhD or graduate program.",
    group: "scholars",
  },
  {
    value: "es-scholars-undergraduate",
    label: "ES Scholars: Undergraduate students",
    description: "Students enrolled in a bachelor's degree",
    group: "scholars",
  },
  {
    value: "es-explorers-high-school",
    label: "ES Explorers: High School students",
    description: "High school students aged 16 or older on 25 April 2027",
    group: "explorers",
  },
] as const;

export const ES_UNDER_AGE_MESSAGE =
  "Applicants must be at least 16 years old by 25 April 2027 to participate.";

export type EsCategoryGroup = (typeof ES_CATEGORIES)[number]["group"];

export const ES_DECLARATIONS: readonly Declaration[] = [
  {
    key: "eligibility",
    label: "I confirm I meet the eligibility definition for the category I selected.",
  },
  {
    key: "attendance",
    label:
      "I will attend TNS2027 in person and submit my 5-slide pitch deck by the deadline and pitch at the lunch if selected.",
  },
  SHARED_DECLARATIONS.sharing,
  SHARED_DECLARATIONS.media,
  {
    key: "supervisorApproval",
    label:
      "I have my supervisor's, teacher's or mentor's approval to submit this work.",
  },
];

// ---------------------------------------------------------------------------
// Emerging Scientists sections E, F and G (interests, networking, goals).
// Questions and options are verbatim from the ES call document. Choosing
// "Other" opens a short "please specify" answer.
// ---------------------------------------------------------------------------

export const ES_OTHER = "Other";
export const ES_OTHER_LABEL = "Other (please specify)";
export const ES_SHORT_ANSWER_MAX_CHARS = 1000;
export const ES_OTHER_MAX_CHARS = 300;

export type EsQuestion =
  | {
      key: string;
      label: string;
      /** "multi" = select all that apply; "single" = one answer. */
      type: "multi" | "single";
      required: boolean;
      options: readonly string[];
      hint?: string;
    }
  | { key: string; label: string; type: "text"; required: boolean; hint?: string };

export interface EsQuestionSection {
  letter: string;
  title: string;
  questions: readonly EsQuestion[];
}

export const ES_QUESTION_SECTIONS: readonly EsQuestionSection[] = [
  {
    letter: "E",
    title: "Your interests and development goals",
    questions: [
      {
        key: "commsToImprove",
        label: "What aspects of research communication would you most like to improve?",
        type: "multi",
        required: true,
        options: [
          "Explaining complex research in simple language",
          "Delivering a concise research pitch (1–3 minutes)",
          "Public speaking and presentation confidence",
          "Storytelling and engaging an audience",
          "Communicating with non-academic audiences",
          "Communicating research to industry",
          "Adapting messages to different stakeholders",
          "Answering challenging questions",
          "Networking and introducing myself professionally",
          ES_OTHER,
        ],
      },
      {
        key: "commsChallenge",
        label: "What do you find most challenging when communicating your research?",
        type: "text",
        required: true,
      },
      {
        key: "confidenceSituations",
        label:
          "In which situations would you most like to feel more confident communicating your research?",
        type: "multi",
        required: false,
        options: [
          "Academic conferences",
          "Poster presentations",
          "Networking events",
          "Meetings with potential supervisors or collaborators",
          "Industry meetings",
          "Grant or funding presentations",
          "Interviews and career opportunities",
          "Public engagement and patient/community interactions",
          ES_OTHER,
        ],
      },
      {
        key: "audiences",
        label:
          "Which audiences would you most like to learn how to communicate with more effectively?",
        type: "multi",
        required: true,
        options: [
          "Academic researchers/PIs",
          "Industry representatives",
          "Senior leadership/executives",
          "Potential collaborators",
          "Patients and community members",
          "General public",
          "Funders and grant committees",
          "Employers/recruiters",
          ES_OTHER,
        ],
      },
      {
        key: "workshopTakeaway",
        label: "What would you most like to take away from the pitch workshop?",
        type: "text",
        required: false,
        hint: "For example, a stronger 1-minute pitch, improved confidence, better storytelling or strategies for communicating with industry.",
      },
      {
        key: "priorTraining",
        label:
          "Have you previously received formal training in public speaking, research communication or pitching?",
        type: "single",
        required: false,
        options: [
          "Yes, through Toastmasters",
          "Yes, through another programme/workshop",
          "Yes, through my academic institution",
          "No formal training",
          ES_OTHER,
        ],
      },
      {
        key: "feedbackTypes",
        label: "What type of feedback would be most helpful to you when practising your pitch?",
        type: "multi",
        required: false,
        options: [
          "Clarity and structure",
          "Confidence and body language",
          "Voice, pace and delivery",
          "Storytelling and audience engagement",
          "Use of plain language and avoiding jargon",
          "Tailoring the message to different audiences",
          "Handling questions",
          "Overall presentation feedback",
        ],
      },
    ],
  },
  {
    letter: "F",
    title: "Networking interests and opportunities",
    questions: [
      {
        key: "sectors",
        label:
          "Which sectors or professional communities would you most like to connect with during the summit?",
        type: "multi",
        required: true,
        options: [
          "Academic researchers and faculty",
          "Biotechnology and life sciences industry",
          "Pharmaceutical companies",
          "Diagnostics and biotechnology startups",
          "Research institutes and hospitals",
          "Core facilities and technology providers",
          "Investors and entrepreneurs",
          "Government and funding agencies",
          "Science communication and public engagement",
          ES_OTHER,
        ],
      },
      {
        key: "expertiseSought",
        label: "What types of professionals or expertise are you hoping to connect with?",
        type: "text",
        required: false,
        hint: "For example, PIs working in your research area, industry scientists, biotech founders, commercialization experts, potential collaborators or mentors.",
      },
      {
        key: "networkingGains",
        label: "What would you most like to gain from networking at the summit?",
        type: "multi",
        required: false,
        options: [
          "Potential research collaborations",
          "Career advice and mentorship",
          "Industry connections",
          "Job or internship opportunities",
          "Commercialization and entrepreneurship advice",
          "Funding and grant opportunities",
          "Technical expertise or access to specialized platforms",
          "Potential supervisors or postdoctoral opportunities",
          "General professional connections",
        ],
      },
      {
        key: "learningInterests",
        label:
          "Are there particular research areas, technologies or expertise you are interested in learning more about?",
        type: "text",
        required: false,
      },
      {
        key: "discussionTopic",
        label:
          "What is one question or topic you would particularly like to discuss with an invited scientist, industry leader or partner?",
        type: "text",
        required: false,
        hint: "Helps organizers facilitate meaningful conversations during the pitch lunch.",
      },
      {
        key: "followUpConnections",
        label:
          "Would you be interested in being connected with potential mentors, collaborators or industry contacts following the summit?",
        type: "single",
        required: false,
        options: ["Yes", "No", "Maybe, depending on the opportunity"],
      },
    ],
  },
  {
    letter: "G",
    title:
      "Your goals for “The Emergence Experience: An experiential program for emerging scientists”",
    questions: [
      {
        key: "programGoals",
        label: "What are your main goals for participating in the Emerging Scientists programme?",
        type: "multi",
        required: true,
        options: [
          "Improve research communication",
          "Increase professional visibility",
          "Build confidence in public speaking",
          "Expand my professional network",
          "Explore career opportunities outside academia",
          "Find research collaborators",
          "Learn about industry applications of my research",
          "Receive feedback from experienced scientists and professionals",
          ES_OTHER,
        ],
      },
      {
        key: "valuableExperience",
        label: "What would make the Emerging Scientists experience particularly valuable for you?",
        type: "text",
        required: false,
      },
      {
        key: "notesForOrganizers",
        label:
          "Is there anything specific you would like the workshop facilitators or summit organizers to know to help you get the most out of the programme?",
        type: "text",
        required: false,
      },
    ],
  },
];

export const ES_QUESTIONS: readonly EsQuestion[] = ES_QUESTION_SECTIONS.flatMap(
  (s) => s.questions
);

/** Answers keyed by question key: a string (text, single) or a list (multi). */
export type EsAnswers = Record<string, string | string[]>;
/** "Please specify" text for questions where "Other" was chosen. */
export type EsOtherAnswers = Record<string, string>;

export const emptyEsAnswers = (): EsAnswers =>
  Object.fromEntries(ES_QUESTIONS.map((q) => [q.key, q.type === "multi" ? [] : ""]));

export function esChoseOther(q: EsQuestion, value: string | string[] | undefined) {
  if (q.type === "text") return false;
  return Array.isArray(value) ? value.includes(ES_OTHER) : value === ES_OTHER;
}

function validateEsAnswers(
  answers: EsAnswers,
  other: EsOtherAnswers,
  errors: FieldErrors
) {
  for (const q of ES_QUESTIONS) {
    const value = answers[q.key];
    const path = `experience.${q.key}`;

    if (q.type === "text") {
      const v = str(value);
      if (q.required && !v) errors[path] = "Required.";
      else if (v.length > ES_SHORT_ANSWER_MAX_CHARS) {
        errors[path] = `Keep this to ${ES_SHORT_ANSWER_MAX_CHARS} characters or fewer.`;
      }
      continue;
    }

    const chosen = Array.isArray(value) ? value : str(value) ? [str(value)] : [];
    if (chosen.some((v) => !q.options.includes(v))) {
      errors[path] = "Choose from the listed options.";
    } else if (q.required && chosen.length === 0) {
      errors[path] = q.type === "multi" ? "Select at least one option." : "Choose an option.";
    } else if (esChoseOther(q, value)) {
      const o = str(other[q.key]);
      if (!o) errors[`experienceOther.${q.key}`] = "Please specify.";
      else if (o.length > ES_OTHER_MAX_CHARS) {
        errors[`experienceOther.${q.key}`] = `Keep this to ${ES_OTHER_MAX_CHARS} characters or fewer.`;
      }
    }
  }
}

function toEsAnswers(body: Record<string, unknown>) {
  const rawAnswers = (body.experience ?? {}) as Record<string, unknown>;
  const rawOther = (body.experienceOther ?? {}) as Record<string, unknown>;
  const experience: EsAnswers = {};
  const experienceOther: EsOtherAnswers = {};
  for (const q of ES_QUESTIONS) {
    const v = rawAnswers[q.key];
    experience[q.key] =
      q.type === "multi"
        ? Array.isArray(v)
          ? Array.from(new Set(v.map(str).filter(Boolean)))
          : []
        : str(v);
    if (q.type !== "text") experienceOther[q.key] = str(rawOther[q.key]);
  }
  return { experience, experienceOther };
}

/** How one answer is stored: the answer plus any "Other" text. */
export interface EsStoredAnswer {
  answer: string | string[];
  other: string | null;
}

/** The answers as stored in the database (only "Other" text that applies). */
export function toStoredEsAnswers(
  answers: EsAnswers,
  other: EsOtherAnswers
): Record<string, EsStoredAnswer> {
  return Object.fromEntries(
    ES_QUESTIONS.map((q) => [
      q.key,
      {
        answer: answers[q.key] ?? (q.type === "multi" ? [] : ""),
        other: esChoseOther(q, answers[q.key]) ? str(other[q.key]) || null : null,
      },
    ])
  );
}

/** Plain-text version of a stored answer, for the admin view and CSV. */
export function esAnswerText(q: EsQuestion, stored: EsStoredAnswer | undefined, sep = "; ") {
  if (!stored) return "";
  const list = Array.isArray(stored.answer)
    ? stored.answer
    : stored.answer
      ? [stored.answer]
      : [];
  return list
    .map((v) => (v === ES_OTHER && stored.other ? `Other: ${stored.other}` : v))
    .join(sep);
}

export function getCategoryGroup(category: string): EsCategoryGroup | null {
  return ES_CATEGORIES.find((c) => c.value === category)?.group ?? null;
}

/**
 * Age on 25 April 2027, from a "YYYY-MM-DD" date of birth.
 * Returns null for an invalid or future date.
 */
export function ageOnReferenceDate(dob: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
  if (!match) return null;

  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const check = new Date(Date.UTC(y, m - 1, d));
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== m - 1 ||
    check.getUTCDate() !== d
  ) {
    return null;
  }

  const ref = AGE_REFERENCE_DATE;
  let age = ref.year - y;
  if (ref.month < m || (ref.month === m && ref.day < d)) age -= 1;
  return age >= 0 ? age : null;
}

export type ExplorerAgeStatus = "unknown" | "ineligible" | "minor" | "adult";

export function getExplorerAgeStatus(dob: string): ExplorerAgeStatus {
  const age = ageOnReferenceDate(dob);
  if (age === null) return "unknown";
  if (age < 16) return "ineligible";
  if (age < 18) return "minor";
  return "adult";
}

export interface EmergingAbstractInput extends CommonAbstractInput {
  category: string;
  programAndYear: string;
  universityAndDepartment: string;
  schoolAndGrade: string;
  supervisorName: string;
  supervisorEmail: string;

  dateOfBirth: string;
  guardianName: string;
  guardianEmail: string;
  guardianPhone: string;
  emergencyName: string;
  emergencyRelationship: string;
  emergencyPhone: string;
  guardianConsentAcknowledged: boolean;

  /** Sections E, F and G. */
  experience: EsAnswers;
  experienceOther: EsOtherAnswers;
}

export const emptyEmergingInput = (): EmergingAbstractInput => ({
  ...emptyCommonInput(ES_DECLARATIONS),
  category: "",
  programAndYear: "",
  universityAndDepartment: "",
  schoolAndGrade: "",
  supervisorName: "",
  supervisorEmail: "",
  dateOfBirth: "",
  guardianName: "",
  guardianEmail: "",
  guardianPhone: "",
  emergencyName: "",
  emergencyRelationship: "",
  emergencyPhone: "",
  guardianConsentAcknowledged: false,
  experience: emptyEsAnswers(),
  experienceOther: {},
});

/** Returns a map of field name to message; empty means valid. */
export function validateEmergingAbstract(
  input: EmergingAbstractInput
): FieldErrors {
  const errors: FieldErrors = {};
  const need = makeNeed(input, errors);

  validateCommon(input, ES_DECLARATIONS, errors);

  // Category and studies
  const group = getCategoryGroup(input.category);
  if (!group) errors.category = "Choose a category.";

  if (group === "scholars") {
    need("programAndYear");
    need("universityAndDepartment");
  }
  if (group === "explorers") {
    need("schoolAndGrade");
  }

  need("supervisorName");
  need("supervisorEmail");
  if (str(input.supervisorEmail) && !isValidEmail(input.supervisorEmail)) {
    errors.supervisorEmail = "Enter a valid email address.";
  }

  // Explorers safeguarding
  if (group === "explorers") {
    const ageStatus = getExplorerAgeStatus(str(input.dateOfBirth));
    if (!str(input.dateOfBirth) || ageStatus === "unknown") {
      errors.dateOfBirth = "Enter a valid date of birth.";
    } else if (ageStatus === "ineligible") {
      errors.dateOfBirth = ES_UNDER_AGE_MESSAGE;
    }

    if (ageStatus === "minor") {
      need("guardianName");
      need("guardianEmail");
      need("guardianPhone");
      if (str(input.guardianEmail) && !isValidEmail(input.guardianEmail)) {
        errors.guardianEmail = "Enter a valid email address.";
      }
      if (str(input.guardianPhone) && !isValidPhone(input.guardianPhone)) {
        errors.guardianPhone = "Enter a valid phone number.";
      }
      if (!input.guardianConsentAcknowledged) {
        errors.guardianConsentAcknowledged =
          "Please confirm you understand a signed consent form is needed.";
      }
    }

    need("emergencyName");
    need("emergencyRelationship");
    need("emergencyPhone");
    if (str(input.emergencyPhone) && !isValidPhone(input.emergencyPhone)) {
      errors.emergencyPhone = "Enter a valid phone number.";
    }
  }

  // Sections E, F and G
  validateEsAnswers(input.experience, input.experienceOther, errors);

  return errors;
}

/** Coerces an untrusted JSON body into the input shape. */
export function toEmergingAbstractInput(
  body: Record<string, unknown>
): EmergingAbstractInput {
  return {
    ...toCommonInput(body, ES_DECLARATIONS),
    category: str(body.category),
    programAndYear: str(body.programAndYear),
    universityAndDepartment: str(body.universityAndDepartment),
    schoolAndGrade: str(body.schoolAndGrade),
    supervisorName: str(body.supervisorName),
    supervisorEmail: str(body.supervisorEmail),
    dateOfBirth: str(body.dateOfBirth),
    guardianName: str(body.guardianName),
    guardianEmail: str(body.guardianEmail),
    guardianPhone: str(body.guardianPhone),
    emergencyName: str(body.emergencyName),
    emergencyRelationship: str(body.emergencyRelationship),
    emergencyPhone: str(body.emergencyPhone),
    guardianConsentAcknowledged: body.guardianConsentAcknowledged === true,
    ...toEsAnswers(body),
  };
}

// ---------------------------------------------------------------------------
// Early Career Scientists
// ---------------------------------------------------------------------------

/** Career windows are measured against the summit year. */
export const ECS_REFERENCE_YEAR = 2027;
export const ECS_RESEARCH_WINDOW_YEARS = 10;
export const ECS_INVESTIGATOR_WINDOW_YEARS = 5;

/** Labels and descriptions are verbatim from the ECS call document. */
export const ECS_CATEGORIES = [
  {
    value: "ecs-postdoc-clinical-fellow",
    label: "Postdoctoral & Clinical Research Fellows",
    description:
      "Postdocs and research fellows; residents and clinical fellows doing research",
  },
  {
    value: "ecs-research-technical-staff",
    label: "Research & Technical Staff",
    description:
      "Technicians, research assistants, lab managers and core facility staff",
  },
  {
    value: "ecs-staff-associate-scientist",
    label: "Staff & Associate Scientists",
    description:
      "Staff scientists, research associates, scientific associates and research scientists",
  },
  {
    value: "ecs-early-career-investigator",
    label: "Early-Career Investigators",
    description:
      "New PIs and clinician-scientists within 5 years of their first independent appointment",
  },
  {
    value: "ecs-industry-startup",
    label: "Industry & Startup Scientists",
    description: "R&D scientists, research leads and founding scientists",
  },
] as const;

export const ECS_INVESTIGATOR_CATEGORY = "ecs-early-career-investigator";

export const ECS_SECTORS = [
  "Academia",
  "Hospital or research institute",
  "Industry",
  "Startup",
  "Core facility",
  "Other",
] as const;

// ECS pitch lunch matching questions. Wording is verbatim from
// "ECS_Abstract_Form_Feedback.docx" (Chaitra Sarathy).

export const ECS_MATCHING_INTRO =
  "If you are selected, your answers will help us match you with invited guests whose expertise may be relevant to your goals. Matches will also depend on guest availability.";

export const ECS_OTHER = "Other";
export const ECS_NONE = "None";

export const ECS_GOALS = [
  "Develop my research or project",
  "Find collaborators",
  "Find funding",
  "Advance my career",
  "Build an industry partnership",
  "Turn an idea into a product, service or venture",
  "Access tools, services or infrastructure",
  "Share my work and build connections",
] as const;

export const ECS_EXPERTISE = [
  "Research or clinical expertise related to my project",
  "Research methods, technology or data",
  "Grant funding or research funding strategy",
  "Investment or venture financing",
  "Career development, mentorship or hiring",
  "Industry research and development or partnerships",
  "Entrepreneurship, starting a company or growing a venture",
  "Commercialization, intellectual property or technology transfer",
  "Tools, research infrastructure or services",
  "Communication, pitching or knowledge translation",
] as const;

export const ECS_ADDITIONAL_GOALS_MAX = 2;
export const ECS_EXPERTISE_MAX = 3;
export const ECS_GUEST_QUESTION_SUGGESTED_WORDS = 75;
export const ECS_SHORT_ANSWER_MAX_CHARS = 1000;
export const ECS_OTHER_MAX_CHARS = 300;

/** Labels for the matching questions, shared by the form and the admin. */
export const ECS_MATCHING_LABELS = {
  primaryGoal:
    "What would you most like to move forward through conversations at the ECS Pitch Lunch?",
  additionalGoals: "Are there other goals you would like us to consider when matching you?",
  expertise: "What kind of expertise would you most like to connect with?",
  guestQuestion: "What would you like to discuss or ask a guest during the pitch lunch?",
  accessibilityNotes:
    "Is there anything else we should know to make your conversations useful or accessible?",
} as const;

export const ECS_DECLARATIONS: readonly Declaration[] = [
  {
    key: "eligibility",
    label:
      "I confirm I meet the Early Career Scientist definition for the category I selected.",
  },
  {
    key: "attendance",
    label:
      "If selected and registered, I will attend TNS 2027 in person, submit my 5-slide pitch deck by the deadline and pitch at the session.",
  },
  {
    key: "sharing",
    label:
      "I consent to my abstract and 5-slide digital pitch deck being shared on the TNS website, in Panoramics email updates and on social media.",
  },
  SHARED_DECLARATIONS.media,
  {
    key: "organizationPermission",
    label: "I have permission from my organization to present this work publicly.",
  },
];

export interface EarlyCareerAbstractInput extends CommonAbstractInput {
  category: string;
  jobTitle: string;
  organizationAndDepartment: string;
  sector: string;
  sectorOther: string;
  highestDegree: string;
  researchStartYear: string;
  firstAppointmentYear: string;
  careerBreaks: string;

  // Pitch lunch matching
  primaryGoal: string;
  primaryGoalOther: string;
  additionalGoals: string[];
  expertise: string[];
  expertiseOther: string;
  guestQuestion: string;
  accessibilityNotes: string;
}

export const emptyEarlyCareerInput = (): EarlyCareerAbstractInput => ({
  ...emptyCommonInput(ECS_DECLARATIONS),
  category: "",
  jobTitle: "",
  organizationAndDepartment: "",
  sector: "",
  sectorOther: "",
  highestDegree: "",
  researchStartYear: "",
  firstAppointmentYear: "",
  careerBreaks: "",
  primaryGoal: "",
  primaryGoalOther: "",
  additionalGoals: [],
  expertise: [],
  expertiseOther: "",
  guestQuestion: "",
  accessibilityNotes: "",
});

export function parseYear(value: string): number | null {
  if (!/^\d{4}$/.test(value.trim())) return null;
  const year = Number(value);
  return year >= 1950 && year <= ECS_REFERENCE_YEAR ? year : null;
}

export interface EarlyCareerFlags {
  researchYears: number | null;
  outsideResearchWindow: boolean;
  appointmentYears: number | null;
  outsideInvestigatorWindow: boolean;
}

/**
 * Career-window checks. These flag submissions for review; they never block,
 * so career breaks can be taken into account.
 */
export function getEarlyCareerFlags(
  input: Pick<EarlyCareerAbstractInput, "category" | "researchStartYear" | "firstAppointmentYear">
): EarlyCareerFlags {
  const start = parseYear(input.researchStartYear);
  const researchYears = start === null ? null : ECS_REFERENCE_YEAR - start;

  const isInvestigator = input.category === ECS_INVESTIGATOR_CATEGORY;
  const appointment = isInvestigator ? parseYear(input.firstAppointmentYear) : null;
  const appointmentYears =
    appointment === null ? null : ECS_REFERENCE_YEAR - appointment;

  return {
    researchYears,
    outsideResearchWindow:
      researchYears !== null && researchYears > ECS_RESEARCH_WINDOW_YEARS,
    appointmentYears,
    outsideInvestigatorWindow:
      appointmentYears !== null && appointmentYears > ECS_INVESTIGATOR_WINDOW_YEARS,
  };
}

function validateEcsMatching(input: EarlyCareerAbstractInput, errors: FieldErrors) {
  const goals = ECS_GOALS as readonly string[];
  const expertise = ECS_EXPERTISE as readonly string[];

  // 1. One primary goal
  if (![...goals, ECS_OTHER].includes(input.primaryGoal)) {
    errors.primaryGoal = "Choose one primary goal.";
  } else if (input.primaryGoal === ECS_OTHER) {
    if (!str(input.primaryGoalOther)) errors.primaryGoalOther = "Please describe your goal.";
    else if (str(input.primaryGoalOther).length > ECS_OTHER_MAX_CHARS) {
      errors.primaryGoalOther = `Keep this to ${ECS_OTHER_MAX_CHARS} characters or fewer.`;
    }
  }

  // 2. Up to two other goals, or "None"
  const extra = input.additionalGoals;
  if (extra.length === 0) {
    errors.additionalGoals = `Select up to ${ECS_ADDITIONAL_GOALS_MAX} goals, or "None".`;
  } else if (extra.some((v) => ![...goals, ECS_NONE].includes(v))) {
    errors.additionalGoals = "Choose from the listed options.";
  } else if (extra.includes(ECS_NONE) && extra.length > 1) {
    errors.additionalGoals = `Choose "None" on its own, or pick goals.`;
  } else if (extra.length > ECS_ADDITIONAL_GOALS_MAX) {
    errors.additionalGoals = `Select up to ${ECS_ADDITIONAL_GOALS_MAX} additional goals.`;
  } else if (extra.includes(input.primaryGoal)) {
    errors.additionalGoals = "Choose goals other than your primary goal.";
  }

  // 3. Up to three kinds of expertise
  if (input.expertise.length === 0) {
    errors.expertise = `Select up to ${ECS_EXPERTISE_MAX}.`;
  } else if (input.expertise.some((v) => ![...expertise, ECS_OTHER].includes(v))) {
    errors.expertise = "Choose from the listed options.";
  } else if (input.expertise.length > ECS_EXPERTISE_MAX) {
    errors.expertise = `Select up to ${ECS_EXPERTISE_MAX}.`;
  } else if (input.expertise.includes(ECS_OTHER)) {
    if (!str(input.expertiseOther)) errors.expertiseOther = "Please specify.";
    else if (str(input.expertiseOther).length > ECS_OTHER_MAX_CHARS) {
      errors.expertiseOther = `Keep this to ${ECS_OTHER_MAX_CHARS} characters or fewer.`;
    }
  }

  // 4. Question for a guest (75 words is a suggestion, not a limit)
  if (!str(input.guestQuestion)) errors.guestQuestion = "Required.";
  else if (str(input.guestQuestion).length > ECS_SHORT_ANSWER_MAX_CHARS) {
    errors.guestQuestion = `Keep this to ${ECS_SHORT_ANSWER_MAX_CHARS} characters or fewer.`;
  }

  // 5. Optional
  if (str(input.accessibilityNotes).length > ECS_SHORT_ANSWER_MAX_CHARS) {
    errors.accessibilityNotes = `Keep this to ${ECS_SHORT_ANSWER_MAX_CHARS} characters or fewer.`;
  }
}

export function validateEarlyCareerAbstract(
  input: EarlyCareerAbstractInput
): FieldErrors {
  const errors: FieldErrors = {};
  const need = makeNeed(input, errors);

  validateCommon(input, ECS_DECLARATIONS, errors);

  if (!ECS_CATEGORIES.some((c) => c.value === input.category)) {
    errors.category = "Choose a category.";
  }
  need("jobTitle");
  need("organizationAndDepartment");
  if (!(ECS_SECTORS as readonly string[]).includes(input.sector)) {
    errors.sector = "Choose a sector.";
  } else if (input.sector === "Other") {
    need("sectorOther", "Tell us your sector.");
  }
  need("highestDegree");

  if (!str(input.researchStartYear)) {
    errors.researchStartYear = "Required.";
  } else if (parseYear(input.researchStartYear) === null) {
    errors.researchStartYear = `Enter a year between 1950 and ${ECS_REFERENCE_YEAR}.`;
  }

  if (input.category === ECS_INVESTIGATOR_CATEGORY) {
    if (!str(input.firstAppointmentYear)) {
      errors.firstAppointmentYear = "Required.";
    } else if (parseYear(input.firstAppointmentYear) === null) {
      errors.firstAppointmentYear = `Enter a year between 1950 and ${ECS_REFERENCE_YEAR}.`;
    }
  }

  validateEcsMatching(input, errors);

  return errors;
}

export function toEarlyCareerAbstractInput(
  body: Record<string, unknown>
): EarlyCareerAbstractInput {
  const list = (v: unknown) =>
    Array.isArray(v) ? Array.from(new Set(v.map(str).filter(Boolean))) : [];
  return {
    ...toCommonInput(body, ECS_DECLARATIONS),
    category: str(body.category),
    jobTitle: str(body.jobTitle),
    organizationAndDepartment: str(body.organizationAndDepartment),
    sector: str(body.sector),
    sectorOther: str(body.sectorOther),
    highestDegree: str(body.highestDegree),
    researchStartYear: str(body.researchStartYear),
    firstAppointmentYear: str(body.firstAppointmentYear),
    careerBreaks: str(body.careerBreaks),
    primaryGoal: str(body.primaryGoal),
    primaryGoalOther: str(body.primaryGoalOther),
    additionalGoals: list(body.additionalGoals),
    expertise: list(body.expertise),
    expertiseOther: str(body.expertiseOther),
    guestQuestion: str(body.guestQuestion),
    accessibilityNotes: str(body.accessibilityNotes),
  };
}
