import type {
  AttributionData,
  CrmLeadRecord,
  EngineeringEstimate,
  HubSpotV3Payload,
  LeadScoreResult,
  QuoteContactInput,
  SalesforceRestPayload,
} from "../types/trussline";
import {
  defaultLeadScoringEngine,
  isValidWorkEmail,
} from "../engine/LeadScoringEngine";
import { crmAdapterRegistry } from "../crm/CrmAdapterRegistry";

export { isValidWorkEmail };

export function extractEmailDomain(email: string): string {
  return defaultLeadScoringEngine.extractEmailDomain(email);
}

export function computeLeadScore(
  contact: QuoteContactInput,
  estimate: EngineeringEstimate,
  attribution: AttributionData
): LeadScoreResult {
  return defaultLeadScoringEngine.score(contact, estimate, attribution);
}

export function buildHubSpotPayload(lead: CrmLeadRecord): HubSpotV3Payload {
  return crmAdapterRegistry.get("hubspot").buildPayload(lead) as HubSpotV3Payload;
}

export function buildSalesforcePayload(
  lead: CrmLeadRecord
): SalesforceRestPayload {
  return crmAdapterRegistry
    .get("salesforce")
    .buildPayload(lead) as SalesforceRestPayload;
}

export function exportLeadsToCsv(leads: readonly CrmLeadRecord[]): string {
  return defaultLeadScoringEngine.exportCsv(leads);
}
