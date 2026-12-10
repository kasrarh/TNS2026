import {
  specialSponsors,
  sponsorTiers,
  type SpecialSponsor,
  type SponsorTierId,
} from "@/data/specialSponsors";

export interface DemoSponsor extends SpecialSponsor {
  /** Short focus/category tag shown inside the detail modal */
  focus?: string;
  /** Optional headquarters / location shown inside the detail modal */
  location?: string;
  /** Marks placeholder entries so they are easy to distinguish from live sponsors */
  isPlaceholder?: boolean;
}

export interface TierMosaicConfig {
  label: string;
  /** Relative area weight in the full-width rectangular mosaic */
  weight: number;
  /** Short tier descriptor */
  badge: string;
}

export const tierMosaicConfig: Record<SponsorTierId, TierMosaicConfig> = {
  vertex: {
    label: sponsorTiers.vertex.label,
    weight: 18,
    badge: "Premier",
  },
  panorama: {
    label: sponsorTiers.panorama.label,
    weight: 16,
    badge: "Tier 1",
  },
  spatial: {
    label: sponsorTiers.spatial.label,
    weight: 10,
    badge: "Tier 2",
  },
  connectome: {
    label: sponsorTiers.connectome.label,
    weight: 6,
    badge: "Tier 3",
  },
  cellular: {
    label: sponsorTiers.cellular.label,
    weight: 3.5,
    badge: "Tier 4",
  },
  organelle: {
    label: sponsorTiers.organelle.label,
    weight: 2,
    badge: "Tier 5",
  },
};

/**
 * Placeholder dataset (26 sponsors total, <= 30) combining the 3 confirmed 2027
 * sponsors with realistic spatial-biology placeholders across all tiers so you
 * can preview how the proportional rectangular mosaic scales.
 */
export const demoSponsors: DemoSponsor[] = [
  // --- Panorama (Tier 1) ---
  {
    id: "placeholder-aurora-spatial",
    name: "Aurora Spatial Systems",
    tier: "panorama",
    tagline:
      "The Visionary, who integrates the past, present and future, with wisdom.",
    description:
      "Placeholder sponsor spotlight: Aurora Spatial Systems develops whole-slide, subcellular multi-omics imaging platforms enabling researchers to map millions of transcripts and proteins across intact tissue architecture at unprecedented speed and resolution.",
    descriptionAuthor: {
      name: "Dr. Elena Rostova",
      title: "VP of Scientific Partnerships",
    },
    focus: "High-Plex Spatial Multi-Omics",
    location: "Toronto, Canada",
    website: "https://example.com/aurora-spatial",
    isPlaceholder: true,
  },

  // --- Spatial (Tier 2) ---
  {
    id: "placeholder-meridian-bio",
    name: "Meridian BioImaging",
    tier: "spatial",
    tagline:
      "The Cartographer, the one who captures the biological blueprint, reflecting the patterns across space and time.",
    description:
      "Placeholder sponsor spotlight: Meridian BioImaging builds automated multiplexed fluorescence microscopy and cloud-native tissue atlasing tools designed to accelerate translational oncology and neurobiology programs.",
    descriptionAuthor: {
      name: "Marcus Chen, PhD",
      title: "Head of Global Applications",
    },
    focus: "Multiplexed Tissue Imaging",
    location: "Vancouver, Canada",
    website: "https://example.com/meridian-bio",
    isPlaceholder: true,
  },
  {
    id: "placeholder-northstar-omics",
    name: "NorthStar Omics",
    tier: "spatial",
    tagline:
      "The Cartographer, the one who captures the biological blueprint, reflecting the patterns across space and time.",
    description:
      "Placeholder sponsor spotlight: NorthStar Omics delivers single-cell and spatial transcriptomics chemistry that scales seamlessly from exploratory academic cohorts to multi-center clinical biomarker discovery.",
    focus: "Spatial Transcriptomics",
    location: "Montreal, Canada",
    website: "https://example.com/northstar-omics",
    isPlaceholder: true,
  },

  // --- Connectome (Tier 3) ---
  {
    ...specialSponsors[0], // Miltenyi Biotec (real sponsor)
    focus: "Spatial Biology & MACSima Platform",
    location: "Bergisch Gladbach / Canada",
    isPlaceholder: false,
  },
  {
    id: "placeholder-synapse-compute",
    name: "Synapse Compute",
    tier: "connectome",
    tagline:
      "The bridger, who enables flow and discovery, allowing science to extend beyond its known boundaries.",
    description:
      "Placeholder sponsor spotlight: Synapse Compute provides GPU-accelerated spatial data pipelines and federated cohort registries so multi-institutional labs can harmonize terabyte-scale imaging datasets effortlessly.",
    focus: "Spatial Cloud Infrastructure",
    location: "Boston, USA",
    website: "https://example.com/synapse-compute",
    isPlaceholder: true,
  },
  {
    id: "placeholder-veridian-reagents",
    name: "Veridian Reagents",
    tier: "connectome",
    tagline:
      "The bridger, who enables flow and discovery, allowing science to extend beyond its known boundaries.",
    description:
      "Placeholder sponsor spotlight: Veridian Reagents engineers validated antibody panels and barcoded probes specifically optimized for FFPE and fresh-frozen spatial proteomics workflows.",
    focus: "Validated Antibody Panels",
    location: "Zurich, Switzerland",
    website: "https://example.com/veridian-reagents",
    isPlaceholder: true,
  },
  {
    id: "placeholder-atlas-foundry",
    name: "Atlas Foundry Labs",
    tier: "connectome",
    tagline:
      "The bridger, who enables flow and discovery, allowing science to extend beyond its known boundaries.",
    description:
      "Placeholder sponsor spotlight: Atlas Foundry Labs partners with biopharma and academic centers to deliver end-to-end spatial profiling services, from tissue sectioning to bespoke computational pathology.",
    focus: "Spatial CRO & Tissue Services",
    location: "Ottawa, Canada",
    website: "https://example.com/atlas-foundry",
    isPlaceholder: true,
  },

  // --- Cellular (Tier 4) ---
  {
    ...specialSponsors[1], // Mantalys (real sponsor)
    focus: "AI-Powered Image Analysis",
    location: "Toulouse, France & Toronto, Canada",
    isPlaceholder: false,
  },
  {
    ...specialSponsors[2], // ariadne.ai (real sponsor)
    focus: "Cloud Spatial Multi-Omics (SPATIAL 2)",
    location: "Heidelberg / Switzerland",
    isPlaceholder: false,
  },
  {
    id: "placeholder-cytoflow",
    name: "CytoFlow Instruments",
    tier: "cellular",
    tagline:
      "The reliable, self-sufficient partner who provides trust and stability.",
    description:
      "Placeholder sponsor spotlight: CytoFlow Instruments builds compact benchtop microfluidics and automated slide-staining systems engineered for reproducible high-throughput spatial assays.",
    focus: "Microfluidics & Slide Automation",
    location: "Waterloo, Canada",
    website: "https://example.com/cytoflow",
    isPlaceholder: true,
  },
  {
    id: "placeholder-lumina-optics",
    name: "Lumina Optics",
    tier: "cellular",
    tagline:
      "The reliable, self-sufficient partner who provides trust and stability.",
    description:
      "Placeholder sponsor spotlight: Lumina Optics designs high-NA objectives, spectral filter sets, and solid-state illumination engines tailored for high-plex tissue imaging.",
    focus: "Precision Microscopy Optics",
    location: "Munich, Germany",
    website: "https://example.com/lumina-optics",
    isPlaceholder: true,
  },
  {
    id: "placeholder-borealis-diagnostics",
    name: "Borealis Diagnostics",
    tier: "cellular",
    tagline:
      "The reliable, self-sufficient partner who provides trust and stability.",
    description:
      "Placeholder sponsor spotlight: Borealis Diagnostics translates spatial immune-microenvironment signatures into clinically actionable companion diagnostic assays.",
    focus: "Spatial Companion Diagnostics",
    location: "Calgary, Canada",
    website: "https://example.com/borealis-dx",
    isPlaceholder: true,
  },
  {
    id: "placeholder-helix-path",
    name: "HelixPath AI",
    tier: "cellular",
    tagline:
      "The reliable, self-sufficient partner who provides trust and stability.",
    description:
      "Placeholder sponsor spotlight: HelixPath AI develops foundation models for H&E-to-spatial-transcriptomics prediction, unlocking deeper biological insight from routine pathology slides.",
    focus: "Computational Pathology AI",
    location: "San Francisco, USA",
    website: "https://example.com/helixpath",
    isPlaceholder: true,
  },
  {
    id: "placeholder-vector-tissue",
    name: "Vector Tissue Bank",
    tier: "cellular",
    tagline:
      "The reliable, self-sufficient partner who provides trust and stability.",
    description:
      "Placeholder sponsor spotlight: Vector Tissue Bank curates ethically sourced, deeply annotated FFPE and cryo-preserved biospecimens ready for spatial discovery cohorts.",
    focus: "Annotated Biospecimens",
    location: "Halifax, Canada",
    website: "https://example.com/vector-tissue",
    isPlaceholder: true,
  },

  // --- Organelle (Tier 5) ---
  {
    id: "placeholder-prism-stains",
    name: "Prism Stains",
    tier: "organelle",
    tagline:
      "The expert partner, whose esoteric knowledge contributes to the greatness of the whole.",
    description:
      "Placeholder sponsor spotlight: Prism Stains manufactures ultra-bright photostable fluorophores designed for iterative cyclic immunofluorescence.",
    focus: "Cyclic Fluorophores",
    location: "Cambridge, UK",
    website: "https://example.com/prism-stains",
    isPlaceholder: true,
  },
  {
    id: "placeholder-nucleo-lab",
    name: "NucleoLab",
    tier: "organelle",
    tagline:
      "The expert partner, whose esoteric knowledge contributes to the greatness of the whole.",
    description:
      "Placeholder sponsor spotlight: NucleoLab supplies precision cryosectioning consumables and RNase-free slide substrates for spatial transcriptomics.",
    focus: "Spatial Lab Consumables",
    location: "Quebec City, Canada",
    website: "https://example.com/nucleolab",
    isPlaceholder: true,
  },
  {
    id: "placeholder-voxel-bio",
    name: "VoxelBio",
    tier: "organelle",
    tagline:
      "The expert partner, whose esoteric knowledge contributes to the greatness of the whole.",
    description:
      "Placeholder sponsor spotlight: VoxelBio creates interactive 3D tissue visualization software for light-sheet and cleared-organ datasets.",
    focus: "3D Tissue Visualization",
    location: "Seattle, USA",
    website: "https://example.com/voxelbio",
    isPlaceholder: true,
  },
  {
    id: "placeholder-kinetix-probes",
    name: "Kinetix Probes",
    tier: "organelle",
    tagline:
      "The expert partner, whose esoteric knowledge contributes to the greatness of the whole.",
    description:
      "Placeholder sponsor spotlight: Kinetix Probes specializes in rapid custom oligonucleotide synthesis for targeted in-situ hybridization panels.",
    focus: "Custom ISH Probes",
    location: "Edmonton, Canada",
    website: "https://example.com/kinetix-probes",
    isPlaceholder: true,
  },
  {
    id: "placeholder-tissuemesh",
    name: "TissueMesh",
    tier: "organelle",
    tagline:
      "The expert partner, whose esoteric knowledge contributes to the greatness of the whole.",
    description:
      "Placeholder sponsor spotlight: TissueMesh provides open-standard spatial data conversion and OME-Zarr archiving tools for core facilities.",
    focus: "OME-Zarr & Data Standards",
    location: "London, UK",
    website: "https://example.com/tissuemesh",
    isPlaceholder: true,
  },
  {
    id: "placeholder-biogrid-canada",
    name: "BioGrid Canada",
    tier: "organelle",
    tagline:
      "The expert partner, whose esoteric knowledge contributes to the greatness of the whole.",
    description:
      "Placeholder sponsor spotlight: BioGrid Canada connects regional imaging core facilities across Canadian universities to share protocols and training.",
    focus: "Imaging Core Network",
    location: "Ottawa, Canada",
    website: "https://example.com/biogrid-canada",
    isPlaceholder: true,
  },
  {
    id: "placeholder-chromacell",
    name: "ChromaCell",
    tier: "organelle",
    tagline:
      "The expert partner, whose esoteric knowledge contributes to the greatness of the whole.",
    description:
      "Placeholder sponsor spotlight: ChromaCell develops tissue clearing kits and refractive-index matching media for deep volumetric imaging.",
    focus: "Tissue Clearing Chemistry",
    location: "Basel, Switzerland",
    website: "https://example.com/chromacell",
    isPlaceholder: true,
  },
  {
    id: "placeholder-strata-analytics",
    name: "Strata Analytics",
    tier: "organelle",
    tagline:
      "The expert partner, whose esoteric knowledge contributes to the greatness of the whole.",
    description:
      "Placeholder sponsor spotlight: Strata Analytics offers biostatistics consulting and spatial neighborhood modeling for translational research teams.",
    focus: "Spatial Biostatistics",
    location: "Toronto, Canada",
    website: "https://example.com/strata-analytics",
    isPlaceholder: true,
  },
  {
    id: "placeholder-microslice",
    name: "MicroSlice Tech",
    tier: "organelle",
    tagline:
      "The expert partner, whose esoteric knowledge contributes to the greatness of the whole.",
    description:
      "Placeholder sponsor spotlight: MicroSlice Tech engineers precision microtomes and automated tissue-arraying instruments.",
    focus: "Tissue Microarray Hardware",
    location: "Chicago, USA",
    website: "https://example.com/microslice",
    isPlaceholder: true,
  },
  {
    id: "placeholder-alpenglow-data",
    name: "Alpenglow Data",
    tier: "organelle",
    tagline:
      "The expert partner, whose esoteric knowledge contributes to the greatness of the whole.",
    description:
      "Placeholder sponsor spotlight: Alpenglow Data builds lightweight laboratory LIMS connectors for sample tracking across spatial workflows.",
    focus: "Spatial LIMS & Tracking",
    location: "Denver, USA",
    website: "https://example.com/alpenglow-data",
    isPlaceholder: true,
  },
  {
    id: "placeholder-polar-genomics",
    name: "Polar Genomics",
    tier: "organelle",
    tagline:
      "The expert partner, whose esoteric knowledge contributes to the greatness of the whole.",
    description:
      "Placeholder sponsor spotlight: Polar Genomics delivers library preparation and sequencing support optimized for spatial barcoding arrays.",
    focus: "Spatial Sequencing Services",
    location: "Winnipeg, Canada",
    website: "https://example.com/polar-genomics",
    isPlaceholder: true,
  },
  {
    id: "placeholder-nova-assays",
    name: "Nova Assays",
    tier: "organelle",
    tagline:
      "The expert partner, whose esoteric knowledge contributes to the greatness of the whole.",
    description:
      "Placeholder sponsor spotlight: Nova Assays produces RNA quality-control kits and FFPE DV200 validation panels for pre-assay tissue screening.",
    focus: "Tissue QC & Pre-Analytics",
    location: "Hamilton, Canada",
    website: "https://example.com/nova-assays",
    isPlaceholder: true,
  },
];

export type DemoPresetId = "full-26" | "balanced-16" | "growing-10" | "current-3";

export interface DemoPreset {
  id: DemoPresetId;
  label: string;
  description: string;
  sponsors: DemoSponsor[];
}

export const demoPresets: DemoPreset[] = [
  {
    id: "full-26",
    label: "26 Sponsors (Full)",
    description: "Near-capacity showcase across all 5 tiers",
    sponsors: demoSponsors,
  },
  {
    id: "balanced-16",
    label: "16 Sponsors",
    description: "Mid-size mix across all 5 tiers",
    sponsors: [
      ...demoSponsors.filter((s) => s.tier === "panorama").slice(0, 1),
      ...demoSponsors.filter((s) => s.tier === "spatial").slice(0, 2),
      ...demoSponsors.filter((s) => s.tier === "connectome").slice(0, 3),
      ...demoSponsors.filter((s) => s.tier === "cellular").slice(0, 4),
      ...demoSponsors.filter((s) => s.tier === "organelle").slice(0, 6),
    ],
  },
  {
    id: "growing-10",
    label: "10 Sponsors",
    description: "Early-stage conference roster",
    sponsors: [
      ...demoSponsors.filter((s) => s.tier === "panorama").slice(0, 1),
      ...demoSponsors.filter((s) => s.tier === "spatial").slice(0, 1),
      ...demoSponsors.filter((s) => s.tier === "connectome").slice(0, 2),
      ...demoSponsors.filter((s) => s.tier === "cellular").slice(0, 3),
      ...demoSponsors.filter((s) => s.tier === "organelle").slice(0, 3),
    ],
  },
  {
    id: "current-3",
    label: "Current 3 Sponsors",
    description: "Your 3 confirmed 2027 sponsors",
    sponsors: demoSponsors.filter((s) => !s.isPlaceholder),
  },
];
