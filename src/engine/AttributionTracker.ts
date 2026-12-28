import type { AttributionData, CampaignPresetId } from "../types/trussline";
import { CAMPAIGN_PRESETS } from "../lib/catalog";

export interface AttributionTrackerConfig {
  presets: Record<CampaignPresetId, { label: string; query: string }>;
}

export class AttributionTracker {
  private readonly presets: Record<
    CampaignPresetId,
    { label: string; query: string }
  >;

  constructor(config?: Partial<AttributionTrackerConfig>) {
    this.presets = config?.presets ?? CAMPAIGN_PRESETS;
  }

  classifyChannel(source: string, medium: string, gclid: string): string {
    const s = source.trim().toLowerCase();
    const m = medium.trim().toLowerCase();

    if (
      gclid.trim().length > 0 ||
      m === "cpc" ||
      m === "ppc" ||
      m === "paid_search"
    ) {
      return "Paid Search";
    }
    if (m === "paid_social" || (s === "linkedin" && m !== "organic")) {
      return "Paid Social";
    }
    if (m === "organic" || s === "google" || s === "bing") {
      return "Organic Search";
    }
    if (m === "email" || s === "newsletter") {
      return "Email";
    }
    if (s && s !== "direct") {
      return "Referral";
    }
    return "Direct";
  }

  parseFromSearch(
    search: string,
    pathname = "/",
    nowIso = new Date().toISOString()
  ): AttributionData {
    const cleanSearch = search.startsWith("?") ? search.slice(1) : search;
    const params = new URLSearchParams(cleanSearch);

    const source = (params.get("utm_source") ?? "").trim() || "direct";
    const medium = (params.get("utm_medium") ?? "").trim() || "none";
    const campaign = (params.get("utm_campaign") ?? "").trim() || "(none)";
    const term = (params.get("utm_term") ?? "").trim();
    const content = (params.get("utm_content") ?? "").trim();
    const gclid = (params.get("gclid") ?? "").trim();

    const channel = this.classifyChannel(source, medium, gclid);
    const landingPath = cleanSearch ? `${pathname}?${cleanSearch}` : pathname;

    return {
      channel,
      source,
      medium,
      campaign,
      term,
      content,
      gclid,
      landingPath,
      capturedAtIso: nowIso,
    };
  }

  buildPreset(
    preset: CampaignPresetId,
    pathname = "/",
    nowIso = new Date().toISOString()
  ): AttributionData {
    const query = this.presets[preset].query;
    return this.parseFromSearch(query ? `?${query}` : "", pathname, nowIso);
  }
}

export const defaultAttributionTracker = new AttributionTracker();
