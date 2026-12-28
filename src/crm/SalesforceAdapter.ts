import type {
  CrmLeadRecord,
  SalesforceRestPayload,
} from "../types/trussline";
import {
  getFinishMeta,
  getGlazingMeta,
  getStructureMeta,
} from "../lib/catalog";
import { CrmAdapter } from "./CrmAdapter";

export class SalesforceAdapter extends CrmAdapter<SalesforceRestPayload> {
  readonly id = "salesforce";
  readonly label = "Salesforce REST";
  readonly shortLabel = "Salesforce";
  readonly endpointPath = "POST /services/data/v61.0/sobjects/Lead";

  buildPayload(lead: CrmLeadRecord): SalesforceRestPayload {
    const { firstName, lastName } = this.splitName(lead.contact.fullName);
    const structure = getStructureMeta(lead.config.structure);
    const finish = getFinishMeta(lead.config.finish);
    const glazing = getGlazingMeta(lead.config.glazing);

    return {
      FirstName: firstName,
      LastName: lastName,
      Company: lead.contact.company.trim() || "Unspecified Organization",
      Email: lead.contact.workEmail.trim().toLowerCase(),
      Phone: lead.contact.phone.trim(),
      LeadSource: lead.attribution.channel,
      Rating:
        lead.score.tier === "Hot"
          ? "Hot"
          : lead.score.tier === "Warm"
            ? "Warm"
            : "Cold",
      Status: "Open - Not Contacted",
      Description: [
        `Spec: ${lead.estimate.specCode}`,
        `System: ${structure.label} (${lead.config.widthFt}'W x ${lead.config.depthFt}'D x ${lead.config.heightFt}'H)`,
        `Finish / Glazing: ${finish.label} / ${glazing.label}`,
        `ROM Budget: $${lead.estimate.budgetLowUsd.toLocaleString("en-US")}–$${lead.estimate.budgetHighUsd.toLocaleString("en-US")}`,
        `Notes: ${lead.contact.notes.trim() || "None"}`,
      ].join(" | "),
      Trussline_Spec_Code__c: lead.estimate.specCode,
      Trussline_Structure__c: structure.label,
      Trussline_Estimate_Mid__c: lead.estimate.budgetMidUsd,
      Trussline_Lead_Score__c: lead.score.total,
      UTM_Source__c: lead.attribution.source,
      UTM_Medium__c: lead.attribution.medium,
      UTM_Campaign__c: lead.attribution.campaign,
      GCLID__c: lead.attribution.gclid,
    };
  }
}
