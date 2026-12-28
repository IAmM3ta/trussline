import { describe, expect, it } from "vitest";
import {
  buildHubSpotPayload,
  buildSalesforcePayload,
  computeLeadScore,
  exportLeadsToCsv,
} from "../leadScoring";
import { computeEstimate } from "../estimator";
import { buildCampaignAttribution } from "../attribution";
import { createSeedLeads, DEFAULT_CONFIG } from "../catalog";

describe("lead scoring and CRM payload builders", () => {
  it("scores a high-budget immediate corporate Paid Search lead as Hot (>=75)", () => {
    const est = computeEstimate({
      ...DEFAULT_CONFIG,
      structure: "pavilion",
      widthFt: 36,
      depthFt: 18,
      loadZone: "coastal-130",
    });
    const attr = buildCampaignAttribution("google-ads");
    const score = computeLeadScore(
      {
        fullName: "Elena Rostova",
        workEmail: "erostova@kestrel-arch.com",
        company: "Kestrel Architecture Studio",
        phone: "(828) 555-0148",
        timeline: "immediate",
        notes: "Commercial atrium canopy requiring stamped structural calculations.",
      },
      est,
      attr
    );

    expect(score.total).toBe(100);
    expect(score.tier).toBe("Hot");
    expect(score.isCorporateEmail).toBe(true);
    expect(score.factors).toHaveLength(5);
  });

  it("scores a personal-email budgeting Direct lead as Nurture (<50)", () => {
    const est = computeEstimate({
      ...DEFAULT_CONFIG,
      widthFt: 12,
      depthFt: 8,
    });
    const attr = buildCampaignAttribution("direct");
    const score = computeLeadScore(
      {
        fullName: "Alex Rivera",
        workEmail: "alex.rivera@gmail.com",
        company: "",
        phone: "",
        timeline: "budgeting",
        notes: "Just browsing",
      },
      est,
      attr
    );

    expect(score.total).toBeLessThan(50);
    expect(score.tier).toBe("Nurture");
    expect(score.isCorporateEmail).toBe(false);
  });

  it("builds valid HubSpot v3 and Salesforce REST webhook payloads", () => {
    const [lead] = createSeedLeads();
    const hs = buildHubSpotPayload(lead);
    const sf = buildSalesforcePayload(lead);

    expect(hs.properties.email).toBe("erostova@kestrel-arch.com");
    expect(hs.properties.trussline_spec_code).toBe(lead.estimate.specCode);
    expect(hs.properties.trussline_lead_score).toBe(lead.score.total);
    expect(hs.properties.gclid).toBe("Cj0KCQjwKestrel9912");

    expect(sf.FirstName).toBe("Elena");
    expect(sf.LastName).toBe("Rostova");
    expect(sf.Rating).toBe("Hot");
    expect(sf.Trussline_Spec_Code__c).toBe(lead.estimate.specCode);
    expect(sf.GCLID__c).toBe("Cj0KCQjwKestrel9912");
  });

  it("exports leads cleanly to RFC-4180 CSV", () => {
    const leads = createSeedLeads();
    const csv = exportLeadsToCsv(leads);
    const lines = csv.split("\n");
    expect(lines).toHaveLength(leads.length + 1);
    expect(lines[0]).toContain("Lead ID,Created At,Full Name");
    expect(lines[1]).toContain("TL-2026-0842");
  });
});
