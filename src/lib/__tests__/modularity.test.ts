import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { ProductRegistry, productRegistry } from "../../modules/ProductRegistry";
import { BaseProductModule } from "../../modules/BaseProductModule";
import { CrmAdapterRegistry, crmAdapterRegistry } from "../../crm/CrmAdapterRegistry";
import { CrmAdapter } from "../../crm/CrmAdapter";
import { LeadScoringEngine } from "../../engine/LeadScoringEngine";
import { AttributionTracker } from "../../engine/AttributionTracker";
import { createSeedLeads, DEFAULT_CONFIG } from "../catalog";
import type { CrmLeadRecord, EngineeringEstimate, StructureConfig } from "../../types/trussline";

class CustomSignageModule extends BaseProductModule {
  readonly id = "canopy" as const;
  readonly label = "Illuminated Monument Sign";
  readonly shortLabel = "Signage";
  readonly subtitle = "Custom agency module";
  readonly specPrefix = "SIGN";
  readonly baseRatePerSqFt = 120;
  readonly steelFactorPerSqFt = 9;
  readonly baseLeadWeeks = 6;

  estimate(config: StructureConfig): EngineeringEstimate {
    return this.computeBaseEstimate(config, {
      coverageSqFt: config.widthFt * config.heightFt,
      bayCount: 2,
      glassPanelCount: 2,
    });
  }

  buildGeometry(): THREE.Group {
    return new THREE.Group();
  }
}

class PipedriveAdapter extends CrmAdapter<{ title: string; value: number }> {
  readonly id = "pipedrive";
  readonly label = "Pipedrive Deals";
  readonly shortLabel = "Pipedrive";
  readonly endpointPath = "POST /v1/deals";

  buildPayload(lead: CrmLeadRecord) {
    return {
      title: `${lead.contact.company} - ${lead.estimate.specCode}`,
      value: lead.estimate.budgetMidUsd,
    };
  }
}

describe("OOP modular extensibility", () => {
  it("registers all 3 architectural product modules by default and allows custom module registration", () => {
    expect(productRegistry.list().map((m) => m.id)).toEqual([
      "canopy",
      "curtain-wall",
      "pavilion",
    ]);

    const customRegistry = new ProductRegistry().register(
      new CustomSignageModule()
    );
    const est = customRegistry.get("canopy").estimate(DEFAULT_CONFIG);
    expect(est.specCode).toContain("TL-SIGN-");
  });

  it("registers HubSpot, Salesforce, and Generic Webhook adapters and supports custom CRM adapters", () => {
    expect(crmAdapterRegistry.list().map((a) => a.id)).toEqual([
      "hubspot",
      "salesforce",
      "webhook",
    ]);

    const [lead] = createSeedLeads();
    const customCrm = new CrmAdapterRegistry().register(new PipedriveAdapter());
    const payload = customCrm.get("pipedrive").buildPayload(lead) as {
      title: string;
      value: number;
    };
    expect(payload.title).toContain("Kestrel Architecture Studio");
    expect(payload.value).toBe(lead.estimate.budgetMidUsd);
  });

  it("supports dependency-injected LeadScoringEngine thresholds and AttributionTracker instances", () => {
    const strictEngine = new LeadScoringEngine({ hotThreshold: 95 });
    const tracker = new AttributionTracker();
    const [lead] = createSeedLeads();

    const parsed = tracker.parseFromSearch("?utm_source=bing&utm_medium=organic");
    expect(parsed.channel).toBe("Organic Search");

    const rescored = strictEngine.score(
      lead.contact,
      lead.estimate,
      parsed
    );
    expect(rescored.total).toBeLessThan(95);
    expect(rescored.tier).toBe("Warm");
  });
});
