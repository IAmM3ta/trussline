import type { CrmLeadRecord, HubSpotV3Payload } from "../types/trussline";
import {
  getFinishMeta,
  getGlazingMeta,
  getLoadZoneMeta,
  getStructureMeta,
} from "../lib/catalog";
import { CrmAdapter } from "./CrmAdapter";

export class HubSpotAdapter extends CrmAdapter<HubSpotV3Payload> {
  readonly id = "hubspot";
  readonly label = "HubSpot v3";
  readonly shortLabel = "HubSpot";
  readonly endpointPath = "POST /crm/v3/objects/contacts";

  buildPayload(lead: CrmLeadRecord): HubSpotV3Payload {
    const { firstName, lastName } = this.splitName(lead.contact.fullName);
    const structure = getStructureMeta(lead.config.structure);
    const finish = getFinishMeta(lead.config.finish);
    const glazing = getGlazingMeta(lead.config.glazing);
    const loadZone = getLoadZoneMeta(lead.config.loadZone);

    return {
      properties: {
        email: lead.contact.workEmail.trim().toLowerCase(),
        firstname: firstName,
        lastname: lastName,
        company: lead.contact.company.trim(),
        phone: lead.contact.phone.trim(),
        lifecyclestage:
          lead.score.tier === "Hot"
            ? "salesqualifiedlead"
            : "marketingqualifiedlead",
        hs_lead_status: lead.score.tier === "Hot" ? "IN_PROGRESS" : "NEW",
        trussline_lead_id: lead.id,
        trussline_spec_code: lead.estimate.specCode,
        trussline_structure: structure.label,
        trussline_dimensions_ft: `${lead.config.widthFt}W x ${lead.config.depthFt}D x ${lead.config.heightFt}H`,
        trussline_finish: finish.label,
        trussline_glazing: glazing.label,
        trussline_load_zone: loadZone.label,
        trussline_estimate_low_usd: lead.estimate.budgetLowUsd,
        trussline_estimate_high_usd: lead.estimate.budgetHighUsd,
        trussline_lead_score: lead.score.total,
        trussline_lead_tier: lead.score.tier,
        trussline_timeline: lead.contact.timeline,
        utm_source: lead.attribution.source,
        utm_medium: lead.attribution.medium,
        utm_campaign: lead.attribution.campaign,
        gclid: lead.attribution.gclid,
        project_notes: lead.contact.notes.trim(),
      },
    };
  }
}
