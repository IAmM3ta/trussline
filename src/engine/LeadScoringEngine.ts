import type {
  AttributionData,
  CrmLeadRecord,
  EngineeringEstimate,
  LeadScoreResult,
  LeadTier,
  QuoteContactInput,
  ScoreFactor,
} from "../types/trussline";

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
}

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
};

export class LeadScoringEngine {
  private readonly config: LeadScoringConfig;
  private readonly freeDomainSet: Set<string>;

  constructor(overrides?: Partial<LeadScoringConfig>) {
    this.config = {
      ...DEFAULT_SCORING_CONFIG,
      ...overrides,
      budgetTiers: {
        ...DEFAULT_SCORING_CONFIG.budgetTiers,
        ...overrides?.budgetTiers,
      },
    };
    this.freeDomainSet = new Set(
      this.config.freeEmailDomains.map((d) => d.toLowerCase())
    );
  }

  extractEmailDomain(email: string): string {
    const cleaned = email.trim().toLowerCase();
    const atIdx = cleaned.lastIndexOf("@");
    if (atIdx === -1 || atIdx === cleaned.length - 1) return "";
    return cleaned.slice(atIdx + 1);
  }

  score(
    contact: QuoteContactInput,
    estimate: EngineeringEstimate,
    attribution: AttributionData
  ): LeadScoreResult {
    const emailDomain = this.extractEmailDomain(contact.workEmail);
    const isCorporateEmail =
      emailDomain.length > 0 && !this.freeDomainSet.has(emailDomain);

    const bt = this.config.budgetTiers;
    let budgetPts = bt.floorPoints;
    if (estimate.budgetMidUsd >= bt.high.minUsd) budgetPts = bt.high.points;
    else if (estimate.budgetMidUsd >= bt.midHigh.minUsd)
      budgetPts = bt.midHigh.points;
    else if (estimate.budgetMidUsd >= bt.mid.minUsd) budgetPts = bt.mid.points;
    else if (estimate.budgetMidUsd >= bt.entry.minUsd)
      budgetPts = bt.entry.points;

    const timelinePtsMap = {
      immediate: 25,
      "3-6-months": 20,
      "6-12-months": 12,
      budgeting: 5,
    } as const;
    const timelinePts = timelinePtsMap[contact.timeline] ?? 5;

    let domainPts = isCorporateEmail ? 15 : 5;
    if (contact.company.trim().length >= 3) domainPts += 5;

    let attribPts = 6;
    if (
      attribution.gclid.trim().length > 0 ||
      attribution.channel === "Paid Search"
    ) {
      attribPts = 15;
    } else if (attribution.channel === "Paid Social") {
      attribPts = 12;
    } else if (attribution.channel === "Organic Search") {
      attribPts = 9;
    }

    let completenessPts = 0;
    if (contact.phone.trim().length >= 7) completenessPts += 5;
    if (contact.notes.trim().length >= 20) completenessPts += 5;

    const factors: ScoreFactor[] = [
      {
        id: "budget",
        label: "Estimated Scope",
        points: budgetPts,
        maxPoints: bt.maxPoints,
        detail: `Midpoint $${estimate.budgetMidUsd.toLocaleString("en-US")}`,
      },
      {
        id: "timeline",
        label: "Project Timeline",
        points: timelinePts,
        maxPoints: 25,
        detail: contact.timeline.replace(/-/g, " "),
      },
      {
        id: "company",
        label: "Corporate Domain",
        points: domainPts,
        maxPoints: 20,
        detail: isCorporateEmail ? emailDomain : "Personal email domain",
      },
      {
        id: "attribution",
        label: "Acquisition Intent",
        points: attribPts,
        maxPoints: 15,
        detail: attribution.gclid
          ? `${attribution.channel} (GCLID)`
          : attribution.channel,
      },
      {
        id: "completeness",
        label: "Brief Completeness",
        points: completenessPts,
        maxPoints: 10,
        detail:
          completenessPts === 10
            ? "Phone + engineering brief"
            : completenessPts === 5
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
      const str = String(value ?? "");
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
