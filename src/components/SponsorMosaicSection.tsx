"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { sponsorTierOrder, type SponsorTierId } from "@/data/specialSponsors";
import {
  demoPresets,
  tierMosaicConfig,
  type DemoPresetId,
  type DemoSponsor,
} from "@/data/sponsorMosaicDemo";
import { computeSquarifiedTreemap } from "@/lib/squarifiedTreemap";
import styles from "./SponsorMosaicSection.module.css";

const TIER_DOT_COLORS: Record<SponsorTierId, string> = {
  vertex: "#d0ae80",
  panorama: "#d0ae80",
  spatial: "#db7207",
  connectome: "#4193a6",
  cellular: "#5baec2",
  organelle: "#7fa8b8",
};

const TIER_CLASS_MAP: Record<SponsorTierId, string> = {
  vertex: styles.tierVertex,
  panorama: styles.tierPanorama,
  spatial: styles.tierSpatial,
  connectome: styles.tierConnectome,
  cellular: styles.tierCellular,
  organelle: styles.tierOrganelle,
};

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

/**
 * Picks a balanced full-width container height for the current sponsor count
 * so 3 sponsors don't look overly tall and 26-30 sponsors still have generous,
 * legible tiles.
 */
function computeContainerHeight(width: number, sponsorCount: number): number {
  if (sponsorCount <= 4) return Math.max(380, Math.min(520, Math.round(width * 0.36)));
  if (sponsorCount <= 10) return Math.max(520, Math.min(680, Math.round(width * 0.46)));
  if (sponsorCount <= 18) return Math.max(660, Math.min(820, Math.round(width * 0.56)));
  return Math.max(780, Math.min(980, Math.round(width * 0.64)));
}

export default function SponsorMosaicSection() {
  const [presetId, setPresetId] = useState<DemoPresetId>("full-26");
  const [highlightedTier, setHighlightedTier] = useState<SponsorTierId | null>(null);
  const [selectedSponsorId, setSelectedSponsorId] = useState<string | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(1360);

  const frameRef = useRef<HTMLDivElement | null>(null);

  const activePreset = useMemo(
    () => demoPresets.find((p) => p.id === presetId) ?? demoPresets[0],
    [presetId],
  );

  // Keep sponsors sorted highest-to-lowest tier for consistent modal next/prev navigation
  const sponsors = useMemo(() => {
    return [...activePreset.sponsors].sort(
      (a, b) => sponsorTierOrder.indexOf(a.tier) - sponsorTierOrder.indexOf(b.tier),
    );
  }, [activePreset]);

  // Track rendered container width so the squarified treemap optimizes for exact aspect ratio
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;

    const updateWidth = () => {
      const nextWidth = el.clientWidth;
      if (nextWidth > 0) setContainerWidth(nextWidth);
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const containerHeight = useMemo(
    () => computeContainerHeight(containerWidth, sponsors.length),
    [containerWidth, sponsors.length],
  );

  const rects = useMemo(() => {
    const aspect = containerHeight > 0 ? containerWidth / containerHeight : 1.65;
    return computeSquarifiedTreemap(
      sponsors.map((sponsor) => ({
        item: sponsor,
        weight: tierMosaicConfig[sponsor.tier].weight,
      })),
      aspect,
    );
  }, [sponsors, containerWidth, containerHeight]);

  // Tiers present in the current preset (for the interactive legend)
  const tierCounts = useMemo(() => {
    const counts = new Map<SponsorTierId, number>();
    for (const sponsor of sponsors) {
      counts.set(sponsor.tier, (counts.get(sponsor.tier) ?? 0) + 1);
    }
    return sponsorTierOrder
      .filter((tier) => (counts.get(tier) ?? 0) > 0)
      .map((tier) => ({ tier, count: counts.get(tier) ?? 0 }));
  }, [sponsors]);

  const selectedIndex = useMemo(
    () => (selectedSponsorId ? sponsors.findIndex((s) => s.id === selectedSponsorId) : -1),
    [selectedSponsorId, sponsors],
  );

  const selectedSponsor: DemoSponsor | null =
    selectedIndex >= 0 ? sponsors[selectedIndex] : null;

  // Keyboard navigation & scroll lock while modal is open
  useEffect(() => {
    if (!selectedSponsor) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedSponsorId(null);
      } else if (event.key === "ArrowRight") {
        const nextIndex = (selectedIndex + 1) % sponsors.length;
        setSelectedSponsorId(sponsors[nextIndex].id);
      } else if (event.key === "ArrowLeft") {
        const prevIndex = (selectedIndex - 1 + sponsors.length) % sponsors.length;
        setSelectedSponsorId(sponsors[prevIndex].id);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedSponsor, selectedIndex, sponsors]);

  const openRelativeSponsor = (delta: number) => {
    if (selectedIndex < 0 || sponsors.length === 0) return;
    const nextIndex = (selectedIndex + delta + sponsors.length) % sponsors.length;
    setSelectedSponsorId(sponsors[nextIndex].id);
  };

  return (
    <section className={styles.section} aria-label="Sponsors mosaic preview">
      <div className={styles.header}>
        <span className={styles.eyebrow}>Redesign Concept Preview</span>
        <h1 className={styles.title}>Thank You To Our 2027 Sponsors</h1>
        <p className={styles.subtitle}>
          Every sponsor is sized proportionally to their partnership tier inside a single
          full-width mosaic. Select any card to read their full story.
        </p>
      </div>

      {/* Preview Controls & Interactive Tier Legend */}
      <div className={styles.controlsWrap}>
        <div className={styles.presetGroup} role="group" aria-label="Sponsor count presets">
          <span className={styles.controlLabel}>Preview Roster:</span>
          {demoPresets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`${styles.presetBtn} ${
                preset.id === presetId ? styles.presetBtnActive : ""
              }`}
              onClick={() => {
                setPresetId(preset.id);
                setHighlightedTier(null);
                setSelectedSponsorId(null);
              }}
              title={preset.description}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className={styles.legendGroup} role="group" aria-label="Highlight sponsors by tier">
          <span className={styles.controlLabel}>Tiers:</span>
          {tierCounts.map(({ tier, count }) => {
            const isActive = highlightedTier === tier;
            return (
              <button
                key={tier}
                type="button"
                className={`${styles.legendBtn} ${isActive ? styles.legendBtnActive : ""}`}
                onClick={() => setHighlightedTier(isActive ? null : tier)}
                aria-pressed={isActive}
              >
                <span
                  className={styles.legendDot}
                  style={{ backgroundColor: TIER_DOT_COLORS[tier] }}
                  aria-hidden="true"
                />
                <span>{tierMosaicConfig[tier].label}</span>
                <span className={styles.legendCount}>({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Full-Width Proportional Rectangular Mosaic */}
      <div className={styles.mosaicOuter}>
        <div
          ref={frameRef}
          className={styles.mosaicFrame}
          style={{ height: `${containerHeight}px` }}
        >
          {rects.map((rect) => {
            const sponsor = rect.item;
            const isDimmed =
              highlightedTier !== null && sponsor.tier !== highlightedTier;
            const isTopTier =
              sponsor.tier === "vertex" ||
              sponsor.tier === "panorama" ||
              sponsor.tier === "spatial";
            const isOrganelle = sponsor.tier === "organelle";
            const isMobileFullSpan =
              sponsor.tier === "vertex" ||
              sponsor.tier === "panorama" ||
              sponsor.tier === "spatial" ||
              sponsor.tier === "connectome";

            return (
              <div
                key={sponsor.id}
                className={`${styles.tileSlot} ${
                  isDimmed ? styles.tileSlotDimmed : ""
                } ${isMobileFullSpan ? styles.mobileSpan2 : ""}`}
                style={{
                  left: `${rect.x}%`,
                  top: `${rect.y}%`,
                  width: `${rect.width}%`,
                  height: `${rect.height}%`,
                }}
              >
                <button
                  type="button"
                  className={`${styles.tileCard} ${TIER_CLASS_MAP[sponsor.tier]}`}
                  onClick={() => setSelectedSponsorId(sponsor.id)}
                  aria-label={`${sponsor.name} — ${tierMosaicConfig[sponsor.tier].label} sponsor. Open details`}
                >
                  <span className={styles.tileTierPill}>
                    {tierMosaicConfig[sponsor.tier].label}
                  </span>

                  {!isOrganelle &&
                    (sponsor.logo ? (
                      <img
                        src={sponsor.logo}
                        alt={`${sponsor.name} logo`}
                        className={styles.tileLogoImg}
                        draggable={false}
                      />
                    ) : (
                      <span className={styles.tileMonogram} aria-hidden="true">
                        {getInitials(sponsor.name)}
                      </span>
                    ))}

                  <h2 className={styles.tileName}>{sponsor.name}</h2>

                  {isTopTier && (
                    <p className={styles.tileTagline}>{sponsor.tagline}</p>
                  )}

                  {!isOrganelle && (
                    <span className={styles.tileActionHint} aria-hidden="true">
                      Details →
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer note & CTA */}
      <div className={styles.footerCta}>
        <p className={styles.footerNote}>
          Showing <strong>{sponsors.length}</strong> sponsors ({activePreset.description}).
          Confirmed 2027 sponsors appear alongside placeholders to demonstrate layout scaling.
        </p>
        <div className={styles.footerActions}>
          <a className="btn btn-secondary" href="/special-sponsors">
            View Current Sponsors Page
          </a>
          <a className="btn btn-primary" href="/sponsorship">
            Become a Sponsor
          </a>
        </div>
      </div>

      {/* Sponsor Detail Modal */}
      {selectedSponsor && (
        <div
          className={styles.modalBackdrop}
          onClick={() => setSelectedSponsorId(null)}
        >
          <div
            className={styles.modalCard}
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="sponsor-modal-title"
          >
            <div
              className={styles.modalTopBar}
              style={{
                background: `linear-gradient(90deg, ${TIER_DOT_COLORS[selectedSponsor.tier]} 0%, var(--brand) 60%, var(--primary) 100%)`,
              }}
            />
            <button
              type="button"
              className={styles.modalClose}
              onClick={() => setSelectedSponsorId(null)}
              aria-label="Close sponsor details"
            >
              ✕
            </button>

            <div className={styles.modalBody}>
              <div className={styles.modalHeader}>
                <div className={styles.modalLogoBox}>
                  {selectedSponsor.logo ? (
                    <img
                      src={selectedSponsor.logo}
                      alt={`${selectedSponsor.name} logo`}
                      className={styles.modalLogoImg}
                    />
                  ) : (
                    <div className={styles.modalMonogram} aria-hidden="true">
                      {getInitials(selectedSponsor.name)}
                    </div>
                  )}
                </div>

                <div>
                  <div className={styles.modalBadges}>
                    <span className={styles.modalTierPill}>
                      {tierMosaicConfig[selectedSponsor.tier].label} Sponsor
                    </span>
                    {selectedSponsor.isPlaceholder && (
                      <span className={styles.modalPlaceholderPill}>Placeholder</span>
                    )}
                  </div>
                  <h3 id="sponsor-modal-title" className={styles.modalName}>
                    {selectedSponsor.name}
                  </h3>
                  {(selectedSponsor.focus || selectedSponsor.location) && (
                    <div className={styles.modalMeta}>
                      {selectedSponsor.focus && (
                        <span className={styles.modalMetaItem}>
                          {selectedSponsor.focus}
                        </span>
                      )}
                      {selectedSponsor.focus && selectedSponsor.location && (
                        <span aria-hidden="true">•</span>
                      )}
                      {selectedSponsor.location && (
                        <span className={styles.modalMetaItem}>
                          {selectedSponsor.location}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <p className={styles.modalTagline}>{selectedSponsor.tagline}</p>

              <p className={styles.modalDescription}>
                {selectedSponsor.descriptionAuthor ? (
                  <>&ldquo;{selectedSponsor.description}&rdquo;</>
                ) : (
                  selectedSponsor.description
                )}
              </p>

              {selectedSponsor.descriptionAuthor && (
                <p className={styles.modalAuthor}>
                  &mdash; <strong>{selectedSponsor.descriptionAuthor.name}</strong>
                  {selectedSponsor.descriptionAuthor.title && (
                    <>
                      <br />
                      <span>{selectedSponsor.descriptionAuthor.title}</span>
                    </>
                  )}
                </p>
              )}

              <div className={styles.modalFooter}>
                <div className={styles.modalNav}>
                  <button
                    type="button"
                    className={styles.modalNavBtn}
                    onClick={() => openRelativeSponsor(-1)}
                    aria-label="Previous sponsor"
                  >
                    ← Prev
                  </button>
                  <span className={styles.modalCounter}>
                    {selectedIndex + 1} / {sponsors.length}
                  </span>
                  <button
                    type="button"
                    className={styles.modalNavBtn}
                    onClick={() => openRelativeSponsor(1)}
                    aria-label="Next sponsor"
                  >
                    Next →
                  </button>
                </div>

                {selectedSponsor.website && (
                  <a
                    className="btn btn-primary"
                    href={selectedSponsor.website}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Visit Website ↗
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
