import type { Metadata } from "next";
import SponsorHome, { InactiveSponsorLink } from "@/components/sponsor-form/SponsorHome";
import { loadSponsorPage, summarize } from "@/lib/sponsorServer";
import { formStatuses } from "@/lib/sponsorStatus";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your Sponsor Forms | TNS2027",
};

/** A sponsor's private page: every form for their tier and its status. */
export default async function SponsorPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { token } = await params;
  const { saved } = await searchParams;
  const loaded = await loadSponsorPage(token);
  if (!loaded) return <InactiveSponsorLink />;

  const { sponsor, submissions } = loaded;
  return (
    <SponsorHome
      token={token}
      companyName={sponsor.companyName}
      tier={sponsor.tier}
      locked={sponsor.locked}
      statuses={formStatuses(sponsor, submissions.map(summarize))}
      saved={saved}
    />
  );
}
