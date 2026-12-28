import { describe, expect, it } from "vitest";
import { computeEstimate, formatCompactCurrency } from "../estimator";
import { DEFAULT_CONFIG } from "../catalog";

describe("computeEstimate", () => {
  it("computes deterministic area, panels, steel weight, and budget for default canopy", () => {
    const est = computeEstimate(DEFAULT_CONFIG);
    expect(est.coverageSqFt).toBe(288);
    expect(est.bayCount).toBe(4);
    expect(est.glassPanelCount).toBe(8);
    expect(est.steelWeightLbs).toBeGreaterThan(4000);
    expect(est.budgetLowUsd).toBeLessThan(est.budgetMidUsd);
    expect(est.budgetHighUsd).toBeGreaterThan(est.budgetMidUsd);
    expect(est.specCode).toBe("TL-CNPY-24x12x12-RUT-STD");
  });

  it("scales steel weight and budget upward under coastal-130 and heavy-snow zones", () => {
    const standard = computeEstimate({ ...DEFAULT_CONFIG, loadZone: "standard" });
    const coastal = computeEstimate({ ...DEFAULT_CONFIG, loadZone: "coastal-130" });
    const snow = computeEstimate({ ...DEFAULT_CONFIG, loadZone: "heavy-snow" });

    expect(coastal.steelWeightLbs).toBeGreaterThan(standard.steelWeightLbs);
    expect(snow.steelWeightLbs).toBeGreaterThan(coastal.steelWeightLbs);
    expect(coastal.leadTimeWeeks).toBe(standard.leadTimeWeeks + 2);
    expect(snow.budgetMidUsd).toBeGreaterThan(standard.budgetMidUsd);
  });

  it("uses elevation area (width x height) for curtain-wall bays", () => {
    const cw = computeEstimate({
      ...DEFAULT_CONFIG,
      structure: "curtain-wall",
      widthFt: 30,
      depthFt: 10,
      heightFt: 15,
    });
    expect(cw.coverageSqFt).toBe(450);
    expect(cw.specCode).toContain("TL-CWAL-30x10x15");
  });

  it("formats compact currency cleanly", () => {
    expect(formatCompactCurrency(54500)).toBe("$55k");
    expect(formatCompactCurrency(850)).toBe("$850");
  });
});
