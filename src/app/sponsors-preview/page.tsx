import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import SponsorMosaicSection from "@/components/SponsorMosaicSection";
import NewsletterSection from "@/components/NewsletterSection";
import BackToTop from "@/components/BackToTop";

export const metadata: Metadata = {
  title: "Sponsors Mosaic Preview | True North Spatial 2027",
  description:
    "Interactive prototype of the tier-proportional full-width sponsor mosaic grid with sponsor detail modals.",
};

export default function SponsorsPreviewPage() {
  return (
    <>
      <SiteHeader />
      <main style={{ paddingTop: "72px" }}>
        <SponsorMosaicSection />
        <NewsletterSection />
      </main>
      <BackToTop />
    </>
  );
}
