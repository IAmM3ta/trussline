import type { AttributionData, CampaignPresetId } from "../types/trussline";
import {
  defaultAttributionTracker,
  type StorageLike,
} from "../engine/AttributionTracker";

export function classifyChannel(
  source: string,
  medium: string,
  gclid: string
): string {
  return defaultAttributionTracker.classifyChannel(source, medium, gclid);
}

export function parseAttributionFromSearch(
  search: string,
  pathname = "/",
  nowIso = new Date().toISOString(),
  referrer = ""
): AttributionData {
  return defaultAttributionTracker.parseFromSearch(
    search,
    pathname,
    nowIso,
    referrer
  );
}

export function resolvePersistedAttribution(
  search: string,
  pathname = "/",
  referrer = "",
  storage?: StorageLike | null,
  nowIso = new Date().toISOString()
): AttributionData {
  return defaultAttributionTracker.resolveWithPersistence(
    search,
    pathname,
    referrer,
    storage,
    nowIso
  );
}

export function persistAttribution(
  data: AttributionData,
  storage?: StorageLike | null
): void {
  defaultAttributionTracker.saveToStorage(data, storage);
}

export function buildCampaignAttribution(
  preset: CampaignPresetId,
  pathname = "/",
  nowIso = new Date().toISOString()
): AttributionData {
  return defaultAttributionTracker.buildPreset(preset, pathname, nowIso);
}
