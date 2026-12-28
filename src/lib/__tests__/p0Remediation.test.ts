import { describe, expect, it } from "vitest";
import * as THREE from "three";
import {
  isValidWorkEmail,
  LeadScoringEngine,
} from "../../engine/LeadScoringEngine";
import {
  AttributionTracker,
  type StorageLike,
} from "../../engine/AttributionTracker";
import { CurtainWallModule } from "../../modules/CurtainWallModule";
import { createSeedLeads, DEFAULT_CONFIG } from "../catalog";
import type { StudioMaterialPalette } from "../../modules/BaseProductModule";

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

function createDummyPalette(): StudioMaterialPalette {
  const mat = new THREE.MeshStandardMaterial();
  const phys = new THREE.MeshPhysicalMaterial();
  return {
    frameMat: mat,
    stainlessMat: mat,
    travertineMat: mat,
    wallMat: mat,
    trimMat: mat,
    darkRevealMat: mat,
    glassMat: phys,
    spandrelMat: phys,
  };
}

describe("P0 gate-report remediation checks", () => {
  it("enforces strict work email validation (rejects a@b, requires dotted TLD)", () => {
    expect(isValidWorkEmail("a@b")).toBe(false);
    expect(isValidWorkEmail("test@localhost")).toBe(false);
    expect(isValidWorkEmail("bad@domain..com")).toBe(false);
    expect(isValidWorkEmail("bad@.example.com")).toBe(false);
    expect(isValidWorkEmail("spaces in@example.com")).toBe(false);
    expect(isValidWorkEmail("jmercer@studio-arch.com")).toBe(true);
    expect(isValidWorkEmail("devon.brooks@gmail.com")).toBe(true);
  });

  it("does not award free company bonus points when company is blank and scores invalid emails at 0 domain pts", () => {
    const engine = new LeadScoringEngine();
    const [seed] = createSeedLeads();

    const withCompany = engine.score(
      { ...seed.contact, company: "Kestrel Architecture" },
      seed.estimate,
      seed.attribution
    );
    const blankCompany = engine.score(
      { ...seed.contact, company: "   " },
      seed.estimate,
      seed.attribution
    );
    const invalidEmail = engine.score(
      { ...seed.contact, workEmail: "a@b", company: "" },
      seed.estimate,
      seed.attribution
    );

    const companyFactorWith = withCompany.factors.find((f) => f.id === "company")!;
    const companyFactorBlank = blankCompany.factors.find((f) => f.id === "company")!;
    const companyFactorInvalid = invalidEmail.factors.find((f) => f.id === "company")!;

    expect(companyFactorWith.points).toBe(20);
    expect(companyFactorBlank.points).toBe(15);
    expect(companyFactorInvalid.points).toBe(0);
    expect(invalidEmail.isCorporateEmail).toBe(false);
  });

  it("applies genuinely injectable custom factor weights in LeadScoringEngine", () => {
    const [seed] = createSeedLeads();
    const defaultEngine = new LeadScoringEngine();
    const customEngine = new LeadScoringEngine({
      weights: {
        timelinePoints: { immediate: 10 },
        timelineMax: 25,
        corporateDomainPoints: 5,
        companyNameBonus: 0,
      },
    });

    const baseScore = defaultEngine.score(
      seed.contact,
      seed.estimate,
      seed.attribution
    );
    const customScore = customEngine.score(
      seed.contact,
      seed.estimate,
      seed.attribution
    );

    const customTimeline = customScore.factors.find((f) => f.id === "timeline")!;
    const customCompany = customScore.factors.find((f) => f.id === "company")!;
    expect(customTimeline.points).toBe(10);
    expect(customCompany.points).toBe(5);
    expect(customScore.total).not.toBe(baseScore.total);
  });

  it("neutralizes spreadsheet formula injection in CSV exports", () => {
    const engine = new LeadScoringEngine();
    const [seed] = createSeedLeads();
    const risky = {
      ...seed,
      contact: {
        ...seed.contact,
        fullName: "=CMD|' /C calc'!A0",
        company: "+SUM(A1:A5)",
      },
    };
    const csv = engine.exportCsv([risky]);
    expect(csv).toContain("'=CMD");
    expect(csv).toContain("'+SUM(A1:A5)");
  });

  it("matches Curtain Wall 3D glazing panel mesh count 1:1 with estimate.glassPanelCount", () => {
    const cw = new CurtainWallModule();
    const palette = createDummyPalette();

    // 3-tier height (< 15 ft)
    const cfg3 = { ...DEFAULT_CONFIG, structure: "curtain-wall" as const, widthFt: 30, heightFt: 12 };
    const est3 = cw.estimate(cfg3);
    const group3 = cw.buildGeometry(cfg3, est3, palette);
    let panels3 = 0;
    group3.traverse((o) => {
      if (o.name === "glazing-panel") panels3 += 1;
    });
    expect(panels3).toBe(est3.glassPanelCount);
    expect(panels3).toBe(18);

    // 4-tier height (>= 15 ft)
    const cfg4 = { ...DEFAULT_CONFIG, structure: "curtain-wall" as const, widthFt: 30, heightFt: 16 };
    const est4 = cw.estimate(cfg4);
    const group4 = cw.buildGeometry(cfg4, est4, palette);
    let panels4 = 0;
    group4.traverse((o) => {
      if (o.name === "glazing-panel") panels4 += 1;
    });
    expect(panels4).toBe(est4.glassPanelCount);
    expect(panels4).toBe(24);
  });

  it("persists UTM/GCLID attribution across navigations in sessionStorage and reads referrer", () => {
    const tracker = new AttributionTracker();
    const storage = createMemoryStorage();

    // Initial paid landing with UTMs
    const first = tracker.resolveWithPersistence(
      "?utm_source=linkedin&utm_medium=paid_social&utm_campaign=aia_2026",
      "/",
      "",
      storage
    );
    expect(first.channel).toBe("Paid Social");
    expect(first.source).toBe("linkedin");

    // Subsequent page navigation without URL params retains persisted attribution
    const second = tracker.resolveWithPersistence("", "/about", "", storage);
    expect(second.channel).toBe("Paid Social");
    expect(second.source).toBe("linkedin");
    expect(second.campaign).toBe("aia_2026");

    // Fresh session with only document.referrer classifies referral cleanly
    const freshStorage = createMemoryStorage();
    const refVisit = tracker.resolveWithPersistence(
      "",
      "/",
      "https://www.archdaily.com/projects/canopies",
      freshStorage
    );
    expect(refVisit.channel).toBe("Referral");
    expect(refVisit.source).toBe("archdaily.com");
    expect(refVisit.referrer).toBe("https://www.archdaily.com/projects/canopies");
  });
});
