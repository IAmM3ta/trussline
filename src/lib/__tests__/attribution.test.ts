import { describe, expect, it } from "vitest";
import { buildCampaignAttribution, parseAttributionFromSearch } from "../attribution";

describe("attribution parsing", () => {
  it("parses Google Ads UTM parameters and GCLID as Paid Search", () => {
    const attr = parseAttributionFromSearch(
      "?utm_source=google&utm_medium=cpc&utm_campaign=arch_canopy_q1&gclid=TestGclid123",
      "/",
      "2026-12-28T08:00:00.000Z"
    );
    expect(attr.channel).toBe("Paid Search");
    expect(attr.source).toBe("google");
    expect(attr.medium).toBe("cpc");
    expect(attr.campaign).toBe("arch_canopy_q1");
    expect(attr.gclid).toBe("TestGclid123");
  });

  it("defaults empty query strings to Direct", () => {
    const attr = parseAttributionFromSearch("", "/");
    expect(attr.channel).toBe("Direct");
    expect(attr.source).toBe("direct");
    expect(attr.campaign).toBe("(none)");
  });

  it("builds campaign simulator presets deterministically", () => {
    const li = buildCampaignAttribution("linkedin");
    expect(li.channel).toBe("Paid Social");
    expect(li.source).toBe("linkedin");
    expect(li.campaign).toBe("aia_specifiers_2026");

    const org = buildCampaignAttribution("organic");
    expect(org.channel).toBe("Organic Search");
  });
});
