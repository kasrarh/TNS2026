"use client";
import { useEffect, useRef, useState } from "react";
import GlobeSection from "./Globe";
import TicketModal from "./TicketModal";

export interface HeroStat {
  target: number;
  suffix: string;
  label: string;
}

export interface HeroAction {
  label: string;
  /** Optional second line shown beneath the label. */
  sublabel?: string;
  href?: string;
  variant?: "btn-primary" | "btn-secondary";
  onClick?: () => void;
}

export interface HeroSectionProps {
  title: string;
  subtitle: React.ReactNode;
  intro: React.ReactNode;
  stats: HeroStat[];
  body: React.ReactNode;
  accentText?: string;
  actions?: HeroAction[];
  backgroundImage?: string;
  /** Optional looping, muted background video (mp4). */
  backgroundVideo?: string;
  /** Poster/fallback image for the background video (also shown for reduced motion & small screens). */
  backgroundPoster?: string;
  /** When false, the 3D globe column is omitted. Defaults to true. */
  showGlobe?: boolean;
  /** Optional small content (e.g. a text link) shown beneath the action buttons. */
  afterActions?: React.ReactNode;
}

function easeOutCubic(progress: number) {
  return 1 - Math.pow(1 - progress, 3);
}

export default function HeroSection({
  title,
  subtitle,
  intro,
  stats= [],
  body,
  accentText,
  actions = [],
  backgroundImage,
  backgroundVideo,
  backgroundPoster,
  showGlobe = true,
  afterActions,
}: HeroSectionProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [ticketModal, setTicketModal] = useState(false);
  const [statCounts, setStatCounts] = useState<number[]>(stats.map(() => 0));
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  // Video is only rendered client-side once we know the viewer wants motion and
  // isn't on a small screen, so mobile / reduced-motion users never download it.
  const [videoEnabled, setVideoEnabled] = useState(false);

  useEffect(() => {
    if (!backgroundVideo) return;
    const query = window.matchMedia(
      "(prefers-reduced-motion: reduce), (max-width: 768px)",
    );
    const update = () => setVideoEnabled(!query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [backgroundVideo]);

  // Pause the background video while the hero is off-screen.
  useEffect(() => {
    const section = sectionRef.current;
    const video = videoRef.current;
    if (!videoEnabled || !section || !video) return;
    video.muted = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0 },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [videoEnabled]);

  useEffect(() => {
    setStatCounts(stats.map(() => 0));
    const durationMs = 1800;
    let animationFrameId = 0;
    let animationStart: number | null = null;

    const animate = (timestamp: number) => {
      if (animationStart === null) {
        animationStart = timestamp;
      }
      const rawProgress = (timestamp - animationStart) / durationMs;
      const progress = Math.min(rawProgress, 1);
      const easedProgress = easeOutCubic(progress);
      setStatCounts(
        stats.map((stat) => Math.round(stat.target * easedProgress)),
      );
      if (progress < 1) {
        animationFrameId = requestAnimationFrame(animate);
      }
    };

    animationFrameId = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [stats]);

  return (
    <section
      ref={sectionRef}
      className={`hero${backgroundVideo ? " hero--video" : ""}`}
      id="about"
      style={
        backgroundVideo
          ? backgroundPoster
            ? { backgroundImage: `url('${backgroundPoster}')` }
            : { backgroundImage: "none" }
          : backgroundImage
            ? { backgroundImage: `url('${backgroundImage}')` }
            : undefined
      }
    >
      {backgroundVideo && videoEnabled && (
        <video
          ref={videoRef}
          className="hero-video"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster={backgroundPoster}
          aria-hidden="true"
        >
          <source src={backgroundVideo} type="video/mp4" />
        </video>
      )}
      <div
        className={`container hero-inner${showGlobe ? "" : " hero-inner-no-side"}`}
      >
        <div className="hero-content">
          <div className="hero-overlay">
            <div className="hero-overlay-top">
              <h1>{title}</h1>
              <h3>{subtitle}</h3>
            </div>

            <div className="hero-overlay-bottom">
              <p>{intro}</p>

              {stats.length > 0 && (
                <div
                  className="hero-stats-showcase hero-stats-grid"
                  aria-label="Event statistics"
                >
                  {stats.map((stat, index) => (
                    <div className="hero-stat-pill" key={stat.label}>
                      <span className="hero-stat-value">
                        {statCounts[index]}
                        {stat.suffix}
                      </span>
                      <span className="hero-stat-label">{stat.label}</span>
                    </div>
                  ))}
                </div>
              )}

              {body}

              {accentText && <p className="tx-accent">{accentText}</p>}

              {actions.length > 0 && (
                <div className="actions">
                  {actions.map((action) =>
                    action.href ? (
                      <a
                        key={`${action.label}-${action.sublabel ?? ""}`}
                        className={`btn ${action.variant ?? "btn-primary"}${action.sublabel ? " btn-stacked" : ""}`}
                        href={action.href}
                      >
                        <ActionLabel action={action} />
                      </a>
                    ) : (
                      <button
                        key={`${action.label}-${action.sublabel ?? ""}`}
                        type="button"
                        className={`btn ${action.variant ?? "btn-primary"}${action.sublabel ? " btn-stacked" : ""}`}
                        onClick={action.onClick}
                      >
                        <ActionLabel action={action} />
                      </button>
                    ),
                  )}
                </div>
              )}

              {afterActions && <div className="hero-after-actions">{afterActions}</div>}
            </div>
          </div>
        </div>

        {showGlobe ? (
          <div className="hero-side">
            <div className="hero-globe">
              <GlobeSection />
            </div>
          </div>
        ) : null}
      </div>

      {modalOpen && <OpenModal onClose={() => setModalOpen(false)} />}
      {ticketModal && <TicketModal onClose={() => setTicketModal(false)} />}
    </section>
  );
}

function ActionLabel({ action }: { action: HeroAction }) {
  if (!action.sublabel) return <>{action.label}</>;
  return (
    <>
      <span className="btn-stacked-label">{action.label}</span>
      <span className="btn-stacked-sublabel">{action.sublabel}</span>
    </>
  );
}

function OpenModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="person-modal-backdrop" onClick={onClose}>
      <div
        className="person-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Call for Abstracts"
      >
        <button
          type="button"
          className="person-modal-close"
          onClick={onClose}
          aria-label="Close"
        >
          &#x2715;
        </button>

        <div className="person-modal-header">
          <div>
            <h3 className="person-modal-name">Call For Abstracts</h3>
            <p className="person-modal-role">
              Submit your abstract for True North Spatial 2026. Choose one of
              the options below to view guidelines or submit.
            </p>
            <p>
              Postdoc and Early Career Scientist (ECS) consist of the following:
            </p>
            <ul>
              <li>postdoctoral fellows</li>
              <li>research associates</li>
              <li>
                new principal investigators (within 2 years of opening their
                lab)
              </li>
              <li>industry scientists</li>
            </ul>
            <p>Trainees and students consist of the following:</p>
            <ul>
              <li>PhD candidates</li>
              <li>Master&apos;s students</li>
              <li>Undergraduate students</li>
            </ul>
          </div>
        </div>

        <a
          href="https://docs.google.com/forms/d/e/1FAIpQLScRWWEZs4FQynjtVXkOPn1nOjlof8pKxmDQdnrkBPW8jqxTLQ/viewform?usp=sharing&ouid=103366666487005061314"
          target="_blank"
          style={{ marginRight: "12px" }}
          rel="noreferrer"
          className="btn btn-secondary"
        >
          Postdoc/ECS
        </a>
        <a
          href="https://docs.google.com/forms/d/e/1FAIpQLScfOGTTe7q8XQMfkr6GA7KCVGFR7jbCp3O_pBO8VUUsEgF-3A/viewform"
          target="_blank"
          rel="noreferrer"
          className="btn btn-primary"
        >
          Students
        </a>
      </div>
    </div>
  );
}
