import type { ObjectId } from "mongodb";
import type { UserRole, UserStatus } from "./roles";

export const DB_NAME = "conference";

export const COLLECTIONS = {
  users: "users",
  speakerProfiles: "speaker_profiles",
  teamProfiles: "team_profiles",
  attendeeProfiles: "attendee_profiles",
  sessions: "sessions",
  /** TNS2027 abstracts (Emerging + Early Career). The legacy "abstracts" collection holds TNS2026. */
  abstractSubmissions2027: "abstract_submissions_2027",
  /** TNS2027 sponsors: one record per sponsor, with their private link token. */
  sponsors2027: "sponsors_2027",
  /** TNS2027 sponsor forms (Visibility, Digital Abstracts, Live Talk, ...). */
  sponsorFormSubmissions2027: "sponsor_form_submissions_2027",
} as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];

/** Login identity shared by every dashboard role. */
export interface UserDocument {
  _id?: ObjectId;
  email: string;
  passwordHash: string;
  role: UserRole;
  status: UserStatus;
  fullName: string;
  /** Account avatar. Null until the user uploads one. */
  photoUrl: string | null;
  photoKey: string | null;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt: Date | null;
}

export interface SpeakerProfileDocument {
  _id?: ObjectId;
  userId: ObjectId;
  /** Optional link to an existing speaker_submissions document. */
  submissionId: ObjectId | null;
  mobile: string;
  pronunciation: string;
  needsHotelRoom: boolean;
}

export interface TeamProfileDocument {
  _id?: ObjectId;
  userId: ObjectId;
  title: string;
  department: string;
}

export interface AttendeeProfileDocument {
  _id?: ObjectId;
  userId: ObjectId;
  /** Optional link to an existing tns2027_signups document. */
  signupId: ObjectId | null;
  ticketType: string;
}

/**
 * A login session. Only the SHA-256 hash of the cookie token is stored.
 * See src/lib/auth/adminSession.ts.
 */
export interface SessionDocument {
  _id?: ObjectId;
  /** Null for the admin configured by ADMIN_USERNAME / ADMIN_PASSWORD. */
  userId: ObjectId | null;
  role: UserRole;
  tokenHash: string;
  expiresAt: Date;
  createdAt: Date;
}

export type AbstractSubmissionStatus =
  | "pending"
  | "accepted"
  | "waitlisted"
  | "rejected";

/**
 * One TNS2027 abstract submission. `program` separates the Emerging
 * Scientists and Early Career Scientists calls; program-specific details
 * live under `studies` and `safeguarding`.
 */
export interface AbstractSubmission2027Document {
  _id?: ObjectId;
  program: "emerging" | "early-career";
  /** e.g. "es-scholars-graduate", "ecs-early-career-investigator". */
  category: string;

  applicant: {
    firstName: string;
    lastName: string;
    preferredName: string;
    pronouns: string;
    /** Stored lowercase. */
    email: string;
    phone: string;
    location: string;
    linkedinUrl: string | null;
  };

  /** Emerging Scientists only; null for Early Career. */
  studies: {
    programAndYear: string | null;
    universityAndDepartment: string | null;
    schoolAndGrade: string | null;
    supervisorName: string;
    supervisorEmail: string;
  } | null;

  /** Early Career Scientists only; null for Emerging. */
  role: {
    jobTitle: string;
    organizationAndDepartment: string;
    sector: string;
    sectorOther: string | null;
    highestDegree: string;
    researchStartYear: number;
    firstAppointmentYear: number | null;
    careerBreaks: string;
    /** Answers used to match the presenter with invited guests at the pitch lunch. */
    matching: {
      primaryGoal: string;
      primaryGoalOther: string | null;
      /** Up to two goals, or ["None"]. */
      additionalGoals: string[];
      /** Up to three. */
      expertise: string[];
      expertiseOther: string | null;
      guestQuestion: string;
      accessibilityNotes: string;
    };
  } | null;

  /**
   * Early Career eligibility flags for reviewers. Outside a window is
   * flagged, never blocked, so career breaks can be reviewed. Null for Emerging.
   */
  eligibilityFlags: {
    researchYears: number | null;
    outsideResearchWindow: boolean;
    appointmentYears: number | null;
    outsideInvestigatorWindow: boolean;
    needsReview: boolean;
  } | null;

  /** ES Explorers only; null for everyone else. */
  safeguarding: {
    dateOfBirth: string;
    ageOnApril25_2027: number;
    isMinor: boolean;
    guardian: { name: string; email: string; phone: string } | null;
    emergencyContact: { name: string; relationship: string; phone: string };
    guardianConsentAcknowledged: boolean;
    /** Set by the team once the signed consent form comes back. */
    guardianConsentReceived: boolean;
  } | null;

  /**
   * Emerging Scientists sections E–G (interests, networking, goals), keyed by
   * question key from ES_QUESTIONS in src/lib/abstractForm.ts. Null for Early
   * Career, and missing on ES submissions made before these sections existed.
   */
  experience?: Record<string, { answer: string | string[]; other: string | null }> | null;

  abstract: {
    title: string;
    authors: string;
    affiliations: string;
    scientificArea: string;
    scientificAreaOther: string | null;
    body: string;
    wordCount: number;
    keywords: string[];
  };

  declarations: Record<string, boolean>;

  status: AbstractSubmissionStatus;
  /** Internal notes from the review team. Never shown to applicants. */
  reviewerNotes?: string;
  /** Last time an admin changed status, notes or consent. */
  reviewedAt?: Date | null;
  submittedAt: Date;
  updatedAt: Date;
}

export const ABSTRACT_SUBMISSION_STATUSES: readonly AbstractSubmissionStatus[] = [
  "pending",
  "accepted",
  "waitlisted",
  "rejected",
];

export type SponsorApprovalStatus = "pending" | "approved" | "declined";

export interface SponsorUploadedFile {
  url: string;
  key: string | null;
  name: string;
  size: number;
}

export interface SponsorFileAnswer {
  files: SponsorUploadedFile[];
  link: string;
}

/**
 * One TNS2027 sponsor. The `token` is the secret in their private link
 * (/sponsor-forms/[token]); company name and tier on every form come from here.
 */
export interface Sponsor2027Document {
  _id?: ObjectId;
  companyName: string;
  /** e.g. "panorama". */
  tier: string;
  contactName: string;
  /** Stored lowercase. */
  contactEmail: string;
  token: string;
  /** False turns the private link off. */
  active: boolean;
  /** True closes every form for editing. */
  locked: boolean;
  /** Guest Passes stays hidden until the team opens it. */
  guestPassesOpen: boolean;
  /** Guest passes left after presenter passes; null means the full tier allowance. */
  guestPassesRemaining: number | null;
  /** Internal notes from the team. Never shown to sponsors. */
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * One TNS2027 sponsor form submission. Questions differ by form and tier,
 * so answers are stored by question key, as defined in src/lib/sponsorForms.ts.
 */
export interface SponsorFormSubmission2027Document {
  _id?: ObjectId;
  sponsorId: ObjectId;
  /** e.g. "visibility", "digital-abstracts". */
  form: string;
  /** Copied from the sponsor record, e.g. "panorama". */
  tier: string;
  /** Copied from the sponsor record. */
  companyName: string;
  contact: { name: string; email: string };
  answers: Record<string, unknown>;
  /** Every uploaded file, flattened for the admin view. */
  files: (SponsorUploadedFile & { field: string })[];

  /** Pre-Summit Video only: the abstract must be approved before step 2. */
  approval?: SponsorApprovalStatus;
  approvedAt?: Date | null;
  step2?: {
    englishVideo: SponsorFileAnswer;
    frenchVideo: SponsorFileAnswer | null;
    submittedAt: Date;
  } | null;

  /** Internal notes from the team. Never shown to sponsors. */
  notes?: string;
  submittedAt: Date;
  updatedAt: Date;
}
