import type { Metadata } from "next";
import type { ReactNode } from "react";
import BackToTop from "@/components/BackToTop";
import SiteHeader from "@/components/SiteHeader";

/** Sponsor forms are sent by email only: keep them out of search results. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function SponsorFormsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main style={{ paddingTop: "72px" }}>{children}</main>
      <BackToTop />
    </>
  );
}
