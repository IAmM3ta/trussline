import type { AttributionData, CampaignPresetId } from "../types/trussline";
import { CAMPAIGN_PRESETS } from "../lib/catalog";
import { BRAND } from "../config/brand";

export interface AttributionTrackerConfig {
  presets: Record<CampaignPresetId, { label: string; query: string }>;
  storageKey: string;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

function extractReferrerHost(referrer: string): string {
  const trimmed = referrer.trim();
  if (!trimmed) return "";
  try {
    return new URL(trimmed).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return "";
  }
}

export class AttributionTracker {
  private readonly presets: Record<
    CampaignPresetId,
    { label: string; query: string }
  >;
  private readonly storageKey: string;

  constructor(config?: Partial<AttributionTrackerConfig>) {
    this.presets = config?.presets ?? CAMPAIGN_PRESETS;
    this.storageKey = config?.storageKey ?? BRAND.storageKeys.attribution;
  }

  classifyChannel(
    source: string,
    medium: string,
    gclid: string,
    clickIds?: { fbclid?: string; msclkid?: string }
  ): string {
    const s = source.trim().toLowerCase();
    const m = medium.trim().toLowerCase();

    if (
      gclid.trim().length > 0 ||
      (clickIds?.msclkid ?? "").trim().length > 0 ||
      m === "cpc" ||
      m === "ppc" ||
      m === "paid_search"
    ) {
      return "Paid Search";
    }
    if (
      (clickIds?.fbclid ?? "").trim().length > 0 ||
      m === "paid_social" ||
      (s === "linkedin" && m !== "organic")
    ) {
      return "Paid Social";
    }
    if (m === "organic" || s === "google" || s === "bing" || s === "duckduckgo") {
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

  hasExplicitParams(search: string): boolean {
    const cleanSearch = search.startsWith("?") ? search.slice(1) : search;
    if (!cleanSearch) return false;
    const params = new URLSearchParams(cleanSearch);
    return (
      params.has("utm_source") ||
      params.has("utm_medium") ||
      params.has("utm_campaign") ||
      params.has("gclid") ||
      params.has("fbclid") ||
      params.has("msclkid")
    );
  }

  parseFromSearch(
    search: string,
    pathname = "/",
    nowIso = new Date().toISOString(),
    referrer = ""
  ): AttributionData {
    const cleanSearch = search.startsWith("?") ? search.slice(1) : search;
    const params = new URLSearchParams(cleanSearch);

    const gclid = (params.get("gclid") ?? "").trim();
    const fbclid = (params.get("fbclid") ?? "").trim();
    const msclkid = (params.get("msclkid") ?? "").trim();

    const refHost = extractReferrerHost(referrer);
    let source = (params.get("utm_source") ?? "").trim();
    let medium = (params.get("utm_medium") ?? "").trim();

    if (!source) {
      if (gclid) {
        source = "google";
      } else if (msclkid) {
        source = "bing";
      } else if (fbclid) {
        source = "facebook";
      } else if (refHost) {
        source = refHost;
      } else {
        source = "direct";
      }
    }

    if (!medium) {
      if (gclid || msclkid) {
        medium = "cpc";
      } else if (fbclid) {
        medium = "paid_social";
      } else if (refHost) {
        medium = "referral";
      } else {
        medium = "none";
      }
    }

    const campaign = (params.get("utm_campaign") ?? "").trim() || "(none)";
    const term = (params.get("utm_term") ?? "").trim();
    const content = (params.get("utm_content") ?? "").trim();

    const channel = this.classifyChannel(source, medium, gclid, {
      fbclid,
      msclkid,
    });
    const landingPath = cleanSearch ? `${pathname}?${cleanSearch}` : pathname;

    return {
      channel,
      source,
      medium,
      campaign,
      term,
      content,
      gclid,
      referrer: referrer.trim(),
      landingPath,
      capturedAtIso: nowIso,
    };
  }

  resolveWithPersistence(
    search: string,
    pathname = "/",
    referrer = "",
    storage?: StorageLike | null,
    nowIso = new Date().toISOString()
  ): AttributionData {
    const store =
      storage !== undefined
        ? storage
        : typeof window !== "undefined"
          ? window.sessionStorage
          : null;

    const hasParams = this.hasExplicitParams(search);
    const parsed = this.parseFromSearch(search, pathname, nowIso, referrer);

    if (hasParams) {
      this.saveToStorage(parsed, store);
      return parsed;
    }

    const existing = this.loadFromStorage(store);
    if (existing) {
      return existing;
    }

    if (parsed.channel !== "Direct" || parsed.referrer) {
      this.saveToStorage(parsed, store);
    }
    return parsed;
  }

  saveToStorage(data: AttributionData, storage?: StorageLike | null): void {
    const store =
      storage !== undefined
        ? storage
        : typeof window !== "undefined"
          ? window.sessionStorage
          : null;
    if (!store) return;
    try {
      store.setItem(this.storageKey, JSON.stringify(data));
    } catch {
      // Ignore storage quota or privacy-mode errors.
    }
  }

  loadFromStorage(storage?: StorageLike | null): AttributionData | null {
    const store =
      storage !== undefined
        ? storage
        : typeof window !== "undefined"
          ? window.sessionStorage
          : null;
    if (!store) return null;
    try {
      const raw = store.getItem(this.storageKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<AttributionData>;
      if (typeof parsed.channel === "string" && typeof parsed.source === "string") {
        return {
          channel: parsed.channel,
          source: parsed.source,
          medium: parsed.medium ?? "none",
          campaign: parsed.campaign ?? "(none)",
          term: parsed.term ?? "",
          content: parsed.content ?? "",
          gclid: parsed.gclid ?? "",
          referrer: parsed.referrer ?? "",
          landingPath: parsed.landingPath ?? "/",
          capturedAtIso: parsed.capturedAtIso ?? new Date().toISOString(),
        };
      }
      return null;
    } catch {
      return null;
    }
  }

  buildPreset(
    preset: CampaignPresetId,
    pathname = "/",
    nowIso = new Date().toISOString()
  ): AttributionData {
    const query = this.presets[preset].query;
    return this.parseFromSearch(query ? `?${query}` : "", pathname, nowIso, "");
  }
}

export const defaultAttributionTracker = new AttributionTracker();
