import type {
  AttributionData,
  CrmLeadRecord,
  EngineeringEstimate,
  LeadScoreResult,
  LeadTier,
  ProjectTimeline,
  QuoteContactInput,
  ScoreFactor,
} from "../types/trussline";

export interface LeadScoringWeights {
  timelinePoints: Record<ProjectTimeline, number>;
  timelineMax: number;
  corporateDomainPoints: number;
  personalDomainPoints: number;
  companyNameBonus: number;
  companyMax: number;
  attributionPoints: {
    paidSearch: number;
    paidSocial: number;
    organic: number;
    other: number;
    max: number;
  };
  phoneBonus: number;
  notesBonus: number;
  completenessMax: number;
}

export interface LeadScoringConfig {
  hotThreshold: number;
  warmThreshold: number;
  freeEmailDomains: readonly string[];
  budgetTiers: {
    high: { minUsd: number; points: number };
    midHigh: { minUsd: number; points: number };
    mid: { minUsd: number; points: number };
    entry: { minUsd: number; points: number };
    floorPoints: number;
    maxPoints: number;
  };
  weights: LeadScoringWeights;
}

export const DEFAULT_SCORING_WEIGHTS: LeadScoringWeights = {
  timelinePoints: {
    immediate: 25,
    "3-6-months": 20,
    "6-12-months": 12,
    budgeting: 5,
  },
  timelineMax: 25,
  corporateDomainPoints: 15,
  personalDomainPoints: 5,
  companyNameBonus: 5,
  companyMax: 20,
  attributionPoints: {
    paidSearch: 15,
    paidSocial: 12,
    organic: 9,
    other: 6,
    max: 15,
  },
  phoneBonus: 5,
  notesBonus: 5,
  completenessMax: 10,
};

export const DEFAULT_SCORING_CONFIG: LeadScoringConfig = {
  hotThreshold: 75,
  warmThreshold: 50,
  freeEmailDomains: [
    "gmail.com",
    "yahoo.com",
    "hotmail.com",
    "outlook.com",
    "icloud.com",
    "aol.com",
    "proton.me",
    "protonmail.com",
    "me.com",
  ],
  budgetTiers: {
    high: { minUsd: 120000, points: 30 },
    midHigh: { minUsd: 75000, points: 24 },
    mid: { minUsd: 45000, points: 18 },
    entry: { minUsd: 28000, points: 14 },
    floorPoints: 10,
    maxPoints: 30,
  },
  weights: DEFAULT_SCORING_WEIGHTS,
};

const STRICT_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidWorkEmail(email: string): boolean {
  const trimmed = email.trim();
  if (!STRICT_EMAIL_RE.test(trimmed)) return false;
  const parts = trimmed.split("@");
  if (parts.length !== 2) return false;
  const domain = parts[1];
  if (domain.startsWith(".") || domain.endsWith(".") || domain.includes("..")) {
    return false;
  }
  return true;
}

export interface LeadScoringOverrides {
  hotThreshold?: number;
  warmThreshold?: number;
  freeEmailDomains?: readonly string[];
  budgetTiers?: Partial<LeadScoringConfig["budgetTiers"]>;
  weights?: Partial<Omit<LeadScoringWeights, "timelinePoints" | "attributionPoints">> & {
    timelinePoints?: Partial<LeadScoringWeights["timelinePoints"]>;
    attributionPoints?: Partial<LeadScoringWeights["attributionPoints"]>;
  };
}

export class LeadScoringEngine {
  private readonly config: LeadScoringConfig;
  private readonly freeDomainSet: Set<string>;

  constructor(overrides?: LeadScoringOverrides) {
    this.config = {
      ...DEFAULT_SCORING_CONFIG,
      ...overrides,
      budgetTiers: {
        ...DEFAULT_SCORING_CONFIG.budgetTiers,
        ...overrides?.budgetTiers,
      },
      weights: {
        ...DEFAULT_SCORING_WEIGHTS,
        ...overrides?.weights,
        timelinePoints: {
          ...DEFAULT_SCORING_WEIGHTS.timelinePoints,
          ...overrides?.weights?.timelinePoints,
        },
        attributionPoints: {
          ...DEFAULT_SCORING_WEIGHTS.attributionPoints,
          ...overrides?.weights?.attributionPoints,
        },
      },
    };
    this.freeDomainSet = new Set(
      this.config.freeEmailDomains.map((d) => d.toLowerCase())
    );
  }

  extractEmailDomain(email: string): string {
    const trimmed = email.trim().toLowerCase();
    const at = trimmed.lastIndexOf("@");
    if (at === -1 || at === trimmed.length - 1) return "";
    return trimmed.slice(at + 1);
  }

  score(
    contact: QuoteContactInput,
    estimate: EngineeringEstimate,
    attribution: AttributionData
  ): LeadScoreResult {
    const { budgetTiers, weights } = this.config;
    const validEmail = isValidWorkEmail(contact.workEmail);
    const emailDomain = validEmail
      ? this.extractEmailDomain(contact.workEmail)
      : "";
    const isCorporateEmail =
      validEmail &&
      emailDomain.length > 0 &&
      !this.freeDomainSet.has(emailDomain);

    let budgetPts = budgetTiers.floorPoints;
    if (estimate.budgetMidUsd >= budgetTiers.high.minUsd) {
      budgetPts = budgetTiers.high.points;
    } else if (estimate.budgetMidUsd >= budgetTiers.midHigh.minUsd) {
      budgetPts = budgetTiers.midHigh.points;
    } else if (estimate.budgetMidUsd >= budgetTiers.mid.minUsd) {
      budgetPts = budgetTiers.mid.points;
    } else if (estimate.budgetMidUsd >= budgetTiers.entry.minUsd) {
      budgetPts = budgetTiers.entry.points;
    }

    const timelineLabels: Record<ProjectTimeline, string> = {
      immediate: "0-3 months (Active RFQ)",
      "3-6-months": "3-6 months (Specifying)",
      "6-12-months": "6-12 months (Design Dev)",
      budgeting: "12+ months (Budgeting)",
    };
    const timelinePts =
      weights.timelinePoints[contact.timeline] ??
      weights.timelinePoints.budgeting;

    const trimmedCompany = contact.company.trim();
    const hasCompanyName = trimmedCompany.length >= 3;
    const domainPts = Math.min(
      weights.companyMax,
      (validEmail
        ? isCorporateEmail
          ? weights.corporateDomainPoints
          : weights.personalDomainPoints
        : 0) + (hasCompanyName ? weights.companyNameBonus : 0)
    );

    let attribPts = weights.attributionPoints.other;
    if (attribution.gclid || attribution.channel === "Paid Search") {
      attribPts = weights.attributionPoints.paidSearch;
    } else if (attribution.channel === "Paid Social") {
      attribPts = weights.attributionPoints.paidSocial;
    } else if (attribution.channel === "Organic Search") {
      attribPts = weights.attributionPoints.organic;
    }

    const hasPhone = contact.phone.trim().length >= 7;
    const hasNotes = contact.notes.trim().length >= 20;
    const completenessPts = Math.min(
      weights.completenessMax,
      (hasPhone ? weights.phoneBonus : 0) + (hasNotes ? weights.notesBonus : 0)
    );

    const factors: ScoreFactor[] = [
      {
        id: "budget",
        label: "Project Scope & ROM Value",
        points: budgetPts,
        maxPoints: budgetTiers.maxPoints,
        detail: `~$${Math.round(estimate.budgetMidUsd / 1000)}k midpoint (${estimate.coverageSqFt} sq ft)`,
      },
      {
        id: "timeline",
        label: "Procurement Timeline",
        points: timelinePts,
        maxPoints: weights.timelineMax,
        detail: timelineLabels[contact.timeline] ?? "Budgeting",
      },
      {
        id: "company",
        label: "B2B Domain & Firm Profile",
        points: domainPts,
        maxPoints: weights.companyMax,
        detail: !validEmail
          ? "Invalid email domain"
          : isCorporateEmail
            ? `Corporate domain (${emailDomain})${hasCompanyName ? "" : ", no firm listed"}`
            : `Personal domain (${emailDomain})`,
      },
      {
        id: "attribution",
        label: "Acquisition Intent",
        points: attribPts,
        maxPoints: weights.attributionPoints.max,
        detail: attribution.gclid
          ? `${attribution.channel} (GCLID captured)`
          : `${attribution.channel} (${attribution.source})`,
      },
      {
        id: "completeness",
        label: "Specification Completeness",
        points: completenessPts,
        maxPoints: weights.completenessMax,
        detail:
          hasPhone && hasNotes
            ? "Phone + architectural notes"
            : hasPhone || hasNotes
              ? "Partial brief"
              : "Minimal details",
      },
    ];

    const total = Math.min(
      100,
      factors.reduce((sum, f) => sum + f.points, 0)
    );
    const tier: LeadTier =
      total >= this.config.hotThreshold
        ? "Hot"
        : total >= this.config.warmThreshold
          ? "Warm"
          : "Nurture";

    return {
      total,
      tier,
      factors,
      emailDomain,
      isCorporateEmail,
    };
  }

  exportCsv(leads: readonly CrmLeadRecord[]): string {
    const escapeCell = (value: string | number): string => {
      let str = String(value ?? "");
      // Prevent spreadsheet formula injection (CSV/Excel).
      if (/^[=+\-@\t\r]/.test(str)) {
        str = `'${str}`;
      }
      return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };

    const headers = [
      "Lead ID",
      "Created At",
      "Full Name",
      "Work Email",
      "Company",
      "Phone",
      "Timeline",
      "Score",
      "Tier",
      "Spec Code",
      "Structure",
      "Width (ft)",
      "Depth (ft)",
      "Height (ft)",
      "Budget Low (USD)",
      "Budget High (USD)",
      "Channel",
      "UTM Source",
      "UTM Medium",
      "UTM Campaign",
      "GCLID",
    ];

    const rows = leads.map((lead) => [
      lead.id,
      lead.createdAtIso,
      lead.contact.fullName,
      lead.contact.workEmail,
      lead.contact.company,
      lead.contact.phone,
      lead.contact.timeline,
      lead.score.total,
      lead.score.tier,
      lead.estimate.specCode,
      lead.config.structure,
      lead.config.widthFt,
      lead.config.depthFt,
      lead.config.heightFt,
      lead.estimate.budgetLowUsd,
      lead.estimate.budgetHighUsd,
      lead.attribution.channel,
      lead.attribution.source,
      lead.attribution.medium,
      lead.attribution.campaign,
      lead.attribution.gclid,
    ]);

    return [headers, ...rows]
      .map((row) => row.map(escapeCell).join(","))
      .join("\n");
  }
}

export const defaultLeadScoringEngine = new LeadScoringEngine();
