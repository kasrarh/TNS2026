import type { Metadata } from "next";
import Link from "next/link";
import BackToTop from "@/components/BackToTop";
import NewsletterSection from "@/components/NewsletterSection";
import SiteHeader from "@/components/SiteHeader";
import base from "@/components/SpeakerDetailsForm.module.css";
import styles from "@/components/abstract-form/AbstractChooser.module.css";
import { ABSTRACT_DEADLINES } from "@/lib/abstractForm";

export const metadata: Metadata = {
  title: "Call for Abstracts | TNS2027",
  description:
    "Submit your abstract to True North Spatial 2027 through the Emerging Scientists or Early Career Scientists program.",
};

const PROGRAMS = [
  {
    kicker: "Emerging Scientists",
    title: "The Emergence Experience",
    tagline: "An experiential program for Emerging Scientists.",
    who: "Students currently enrolled in a degree program (graduate, undergraduate, MD/PhD) or in high school.",
    deadline: ABSTRACT_DEADLINES.emerging.label,
    href: "/abstract-form/emerging-scientists",
  },
  {
    kicker: "Early Career Scientists",
    title: "The Expansive Experience",
    tagline: "Our pillars. Our leaders. Our visionaries.",
    who: "Professionals in academia, hospitals, institutes, industry or startups, within roughly the first 10 years of their research career.",
    deadline: ABSTRACT_DEADLINES["early-career"].label,
    href: "/abstract-form/early-career-scientists",
  },
];

export default function AbstractFormChooserPage() {
  return (
    <>
      <SiteHeader />
      <main style={{ paddingTop: "72px" }}>
        <section className={base.page}>
          <div className={base.shell}>
            <div className={base.hero}>
              <p className={base.kicker}>TNS2027</p>
              <h1>Call for Abstracts</h1>
              <p>
                Present your work at True North Spatial 2027, 27–29 April 2027
                at MaRS Discovery District, Toronto. Choose the program that
                matches your career stage.
              </p>
            </div>

            <div className={styles.grid}>
              {PROGRAMS.map((p) => (
                <article key={p.href} className={styles.card}>
                  <p className={styles.kicker}>{p.kicker}</p>
                  <h2 className={styles.title}>{p.title}</h2>
                  <p className={styles.tagline}>{p.tagline}</p>
                  <dl className={styles.meta}>
                    <dt>Who can submit</dt>
                    <dd>{p.who}</dd>
                    <dt>Deadline</dt>
                    <dd>{p.deadline}</dd>
                  </dl>
                  <Link href={p.href} className={`btn btn-primary ${styles.cta}`}>
                    Submit Abstract
                  </Link>
                </article>
              ))}
            </div>

            <p className={styles.note}>
              Enrolled in a degree program, including MD/PhD? Please submit
              under Emerging Scientists.
            </p>
          </div>
        </section>
        <NewsletterSection />
      </main>
      <BackToTop />
    </>
  );
}
