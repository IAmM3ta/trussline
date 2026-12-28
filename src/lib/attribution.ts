import type { AttributionData, CampaignPresetId } from "../types/trussline";
import { defaultAttributionTracker } from "../engine/AttributionTracker";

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
  nowIso = new Date().toISOString()
): AttributionData {
  return defaultAttributionTracker.parseFromSearch(search, pathname, nowIso);
}

export function buildCampaignAttribution(
  preset: CampaignPresetId,
  pathname = "/",
  nowIso = new Date().toISOString()
): AttributionData {
  return defaultAttributionTracker.buildPreset(preset, pathname, nowIso);
}
