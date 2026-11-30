/** Server-only helpers for sponsor links (uses MongoDB; never import from client code). */
import { randomBytes } from "node:crypto";
import { ObjectId, type WithId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import {
  COLLECTIONS,
  DB_NAME,
  type Sponsor2027Document,
  type SponsorFormSubmission2027Document,
} from "@/lib/db/schema";
import { isTierSlug, type CountOverrides, type TierSlug } from "./sponsorForms";
import type { SubmissionSummary } from "./sponsorStatus";

export type SponsorRecord = WithId<Sponsor2027Document> & { tier: TierSlug };
export type SubmissionRecord = WithId<SponsorFormSubmission2027Document>;

export async function sponsorCollections() {
  const db = (await clientPromise).db(DB_NAME);
  return {
    sponsors: db.collection<Sponsor2027Document>(COLLECTIONS.sponsors2027),
    submissions: db.collection<SponsorFormSubmission2027Document>(
      COLLECTIONS.sponsorFormSubmissions2027
    ),
  };
}

/** A new secret for a sponsor's private link. */
export function newSponsorToken() {
  return randomBytes(32).toString("base64url");
}

/** Token shape check, so junk URLs never reach the database. */
function looksLikeToken(token: string) {
  return /^[A-Za-z0-9_-]{32,64}$/.test(token);
}

/** The active sponsor for a private link, or null. */
export async function getSponsorByToken(token: string): Promise<SponsorRecord | null> {
  if (!looksLikeToken(token)) return null;
  const { sponsors } = await sponsorCollections();
  const sponsor = await sponsors.findOne({ token, active: true });
  if (!sponsor || !isTierSlug(sponsor.tier)) return null;
  return sponsor as SponsorRecord;
}

export async function getSponsorSubmissions(sponsorId: ObjectId) {
  const { submissions } = await sponsorCollections();
  return submissions.find({ sponsorId }).sort({ submittedAt: 1 }).toArray();
}

/** Guest Passes limit set by the admin; empty means the full tier allowance. */
export function sponsorOverrides(sponsor: Sponsor2027Document): CountOverrides {
  return sponsor.guestPassesRemaining === null ? {} : { guests: sponsor.guestPassesRemaining };
}

export function summarize(submission: SubmissionRecord): SubmissionSummary {
  return {
    id: submission._id.toString(),
    form: submission.form,
    approval: submission.approval,
    hasVideo: Boolean(submission.step2),
    submittedAt: submission.submittedAt.toISOString(),
    updatedAt: submission.updatedAt.toISOString(),
  };
}

/** Answers made safe to pass to a client component (plain JSON). */
export function plainAnswers(submission: SubmissionRecord | null | undefined) {
  return submission ? (JSON.parse(JSON.stringify(submission.answers)) as Record<string, unknown>) : undefined;
}

/** Sponsor plus all their submissions, for the sponsor-facing pages. */
export async function loadSponsorPage(token: string) {
  const sponsor = await getSponsorByToken(token);
  if (!sponsor) return null;
  const submissions = await getSponsorSubmissions(sponsor._id);
  return { sponsor, submissions };
}

/** Contact details and company for pre-filling a form. */
export function sponsorForForm(sponsor: SponsorRecord) {
  return {
    companyName: sponsor.companyName,
    tier: sponsor.tier,
    contactName: sponsor.contactName,
    contactEmail: sponsor.contactEmail,
  };
}

export const LOCKED_MESSAGE =
  "Your forms are now closed for editing, so this form is shown read-only. If you need to make a change, please contact the True North Spatial 2027 team.";
