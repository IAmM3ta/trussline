import type {
  CampaignPresetId,
  CrmLeadRecord,
  FrameFinishId,
  GlazingSpecId,
  LoadZoneId,
  ProjectTimeline,
  StructureConfig,
  StructureType,
} from "../types/trussline";
import { computeEstimate } from "./estimator";
import { computeLeadScore } from "./leadScoring";

export interface StructureMeta {
  id: StructureType;
  label: string;
  shortLabel: string;
  subtitle: string;
  baseRatePerSqFt: number;
  steelFactorPerSqFt: number;
  baseLeadWeeks: number;
}

export interface FinishMeta {
  id: FrameFinishId;
  label: string;
  shortLabel: string;
  swatchHex: string;
  metalness: number;
  roughness: number;
  costMultiplier: number;
}

export interface GlazingMeta {
  id: GlazingSpecId;
  label: string;
  shortLabel: string;
  swatchHex: string;
  transmission: number;
  roughness: number;
  costPerSqFtAddon: number;
  weightLbsPerSqFt: number;
}

export interface LoadZoneMeta {
  id: LoadZoneId;
  label: string;
  shortLabel: string;
  designSpec: string;
  steelMultiplier: number;
  costMultiplier: number;
  extraWeeks: number;
}

export const DEFAULT_CONFIG: StructureConfig = {
  structure: "canopy",
  widthFt: 24,
  depthFt: 12,
  heightFt: 12,
  finish: "ruthenium",
  glazing: "low-iron",
  loadZone: "standard",
};

export const STRUCTURES: readonly StructureMeta[] = [
  {
    id: "canopy",
    label: "Cantilevered Canopy",
    shortLabel: "Canopy",
    subtitle: "Point-fixed glass & tension rods",
    baseRatePerSqFt: 158,
    steelFactorPerSqFt: 14.5,
    baseLeadWeeks: 8,
  },
  {
    id: "curtain-wall",
    label: "Curtain-Wall Bay",
    shortLabel: "Curtain Wall",
    subtitle: "Unitized mullions & spandrel glass",
    baseRatePerSqFt: 184,
    steelFactorPerSqFt: 16.2,
    baseLeadWeeks: 10,
  },
  {
    id: "pavilion",
    label: "Architectural Pavilion",
    shortLabel: "Pavilion",
    subtitle: "Portal steel frame & skylight roof",
    baseRatePerSqFt: 210,
    steelFactorPerSqFt: 19.4,
    baseLeadWeeks: 12,
  },
] as const;

export const FRAME_FINISHES: readonly FinishMeta[] = [
  {
    id: "ruthenium",
    label: "Anodized Ruthenium",
    shortLabel: "Ruthenium",
    swatchHex: "#2F3439",
    metalness: 0.86,
    roughness: 0.28,
    costMultiplier: 1.0,
  },
  {
    id: "stainless",
    label: "Brushed Stainless",
    shortLabel: "Stainless",
    swatchHex: "#C8CDD2",
    metalness: 0.92,
    roughness: 0.22,
    costMultiplier: 1.14,
  },
  {
    id: "corten",
    label: "Weathering Corten",
    shortLabel: "Corten",
    swatchHex: "#8A4628",
    metalness: 0.36,
    roughness: 0.66,
    costMultiplier: 1.08,
  },
  {
    id: "slate",
    label: "Architectural Slate",
    shortLabel: "Slate",
    swatchHex: "#3E4A52",
    metalness: 0.68,
    roughness: 0.36,
    costMultiplier: 1.03,
  },
] as const;

export const GLAZING_SPECS: readonly GlazingMeta[] = [
  {
    id: "low-iron",
    label: "Low-Iron Clear",
    shortLabel: "Low-Iron",
    swatchHex: "#DCEEF2",
    transmission: 0.78,
    roughness: 0.05,
    costPerSqFtAddon: 0,
    weightLbsPerSqFt: 6.4,
  },
  {
    id: "solar-bronze",
    label: "Solar Bronze Tint",
    shortLabel: "Solar Bronze",
    swatchHex: "#9B7E5C",
    transmission: 0.58,
    roughness: 0.07,
    costPerSqFtAddon: 16,
    weightLbsPerSqFt: 6.8,
  },
  {
    id: "acoustic",
    label: "Acoustic Laminated",
    shortLabel: "Acoustic",
    swatchHex: "#B5CED6",
    transmission: 0.66,
    roughness: 0.06,
    costPerSqFtAddon: 24,
    weightLbsPerSqFt: 8.2,
  },
  {
    id: "frosted",
    label: "Frosted Satin",
    shortLabel: "Frosted",
    swatchHex: "#E3E8E8",
    transmission: 0.42,
    roughness: 0.36,
    costPerSqFtAddon: 18,
    weightLbsPerSqFt: 6.9,
  },
] as const;

export const LOAD_ZONES: readonly LoadZoneMeta[] = [
  {
    id: "standard",
    label: "Standard",
    shortLabel: "Standard",
    designSpec: "ASCE 7 · 90 mph / 25 psf",
    steelMultiplier: 1.0,
    costMultiplier: 1.0,
    extraWeeks: 0,
  },
  {
    id: "coastal-130",
    label: "Coastal 130mph",
    shortLabel: "Coastal 130",
    designSpec: "HVHZ · 130 mph uplift",
    steelMultiplier: 1.24,
    costMultiplier: 1.16,
    extraWeeks: 2,
  },
  {
    id: "heavy-snow",
    label: "Heavy Snow",
    shortLabel: "Heavy Snow",
    designSpec: "Alpine · 95 psf snow load",
    steelMultiplier: 1.32,
    costMultiplier: 1.2,
    extraWeeks: 2,
  },
] as const;

export const TIMELINE_OPTIONS: readonly { id: ProjectTimeline; label: string }[] = [
  { id: "immediate", label: "Immediate (< 3 months)" },
  { id: "3-6-months", label: "Active Spec (3–6 months)" },
  { id: "6-12-months", label: "Design Dev (6–12 months)" },
  { id: "budgeting", label: "Early Budgeting (12+ mo)" },
] as const;

export const CAMPAIGN_PRESETS: Record<
  CampaignPresetId,
  {
    label: string;
    query: string;
  }
> = {
  "google-ads": {
    label: "Google Ads",
    query:
      "utm_source=google&utm_medium=cpc&utm_campaign=arch_canopy_q1&utm_term=point_fixed_glass_canopy&gclid=Cj0KCQjwTrusslineDemo8841",
  },
  linkedin: {
    label: "LinkedIn",
    query:
      "utm_source=linkedin&utm_medium=paid_social&utm_campaign=aia_specifiers_2026&utm_content=parametric_3d_ad",
  },
  organic: {
    label: "Organic",
    query: "utm_source=google&utm_medium=organic&utm_campaign=seo_architectural_systems",
  },
  direct: {
    label: "Direct",
    query: "",
  },
};

export function getStructureMeta(id: StructureType): StructureMeta {
  return STRUCTURES.find((s) => s.id === id) ?? STRUCTURES[0];
}

export function getFinishMeta(id: FrameFinishId): FinishMeta {
  return FRAME_FINISHES.find((f) => f.id === id) ?? FRAME_FINISHES[0];
}

export function getGlazingMeta(id: GlazingSpecId): GlazingMeta {
  return GLAZING_SPECS.find((g) => g.id === id) ?? GLAZING_SPECS[0];
}

export function getLoadZoneMeta(id: LoadZoneId): LoadZoneMeta {
  return LOAD_ZONES.find((z) => z.id === id) ?? LOAD_ZONES[0];
}

function makeSeedLead(
  id: string,
  createdAtIso: string,
  contact: CrmLeadRecord["contact"],
  config: StructureConfig,
  attribution: CrmLeadRecord["attribution"]
): CrmLeadRecord {
  const estimate = computeEstimate(config);
  const score = computeLeadScore(contact, estimate, attribution);
  return {
    id,
    createdAtIso,
    contact,
    config,
    estimate,
    attribution,
    score,
    isSeeded: true,
  };
}

export function createSeedLeads(): CrmLeadRecord[] {
  return [
    makeSeedLead(
      "TL-2026-0842",
      "2026-12-27T16:40:00.000Z",
      {
        fullName: "Elena Rostova",
        workEmail: "erostova@kestrel-arch.com",
        company: "Kestrel Architecture Studio",
        phone: "(828) 555-0148",
        timeline: "immediate",
        notes: "Hospitality main entry canopy; need stamped structural calcs for NC coastal uplift.",
      },
      {
        structure: "canopy",
        widthFt: 36,
        depthFt: 14,
        heightFt: 13,
        finish: "stainless",
        glazing: "acoustic",
        loadZone: "coastal-130",
      },
      {
        channel: "Paid Search",
        source: "google",
        medium: "cpc",
        campaign: "arch_canopy_q1",
        term: "structural_glass_canopy",
        content: "responsive_search_a",
        gclid: "Cj0KCQjwKestrel9912",
        landingPath: "/?utm_source=google&utm_medium=cpc&utm_campaign=arch_canopy_q1",
        capturedAtIso: "2026-12-27T16:38:00.000Z",
      }
    ),
    makeSeedLead(
      "TL-2026-0839",
      "2026-12-26T20:15:00.000Z",
      {
        fullName: "Marcus Vance",
        workEmail: "mvance@blueridgebuild.com",
        company: "Blue Ridge Commercial Constructors",
        phone: "(704) 555-0192",
        timeline: "3-6-months",
        notes: "Two-story lobby curtain-wall retrofit with bronze solar control glazing.",
      },
      {
        structure: "curtain-wall",
        widthFt: 32,
        depthFt: 10,
        heightFt: 16,
        finish: "ruthenium",
        glazing: "solar-bronze",
        loadZone: "standard",
      },
      {
        channel: "Paid Social",
        source: "linkedin",
        medium: "paid_social",
        campaign: "aia_specifiers_2026",
        term: "",
        content: "parametric_3d_ad",
        gclid: "",
        landingPath: "/?utm_source=linkedin&utm_medium=paid_social&utm_campaign=aia_specifiers_2026",
        capturedAtIso: "2026-12-26T20:12:00.000Z",
      }
    ),
    makeSeedLead(
      "TL-2026-0831",
      "2026-12-25T14:05:00.000Z",
      {
        fullName: "Devon Brooks",
        workEmail: "devon.brooks@gmail.com",
        company: "Summit Courtyard Concepts",
        phone: "",
        timeline: "budgeting",
        notes: "Exploring rough ROM pricing for a seasonal courtyard pavilion.",
      },
      {
        structure: "pavilion",
        widthFt: 18,
        depthFt: 12,
        heightFt: 11,
        finish: "corten",
        glazing: "low-iron",
        loadZone: "heavy-snow",
      },
      {
        channel: "Organic Search",
        source: "google",
        medium: "organic",
        campaign: "seo_architectural_systems",
        term: "",
        content: "",
        gclid: "",
        landingPath: "/",
        capturedAtIso: "2026-12-25T14:02:00.000Z",
      }
    ),
  ];
}
