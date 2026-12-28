import type { CrmLeadRecord } from "../types/trussline";
import { CrmAdapter } from "./CrmAdapter";

export interface GenericWebhookPayload {
  event: "trussline.quote.submitted";
  schemaVersion: "1.0";
  leadId: string;
  submittedAt: string;
  score: {
    total: number;
    tier: string;
  };
  contact: CrmLeadRecord["contact"];
  configuration: CrmLeadRecord["config"];
  engineering: CrmLeadRecord["estimate"];
  attribution: CrmLeadRecord["attribution"];
}

export class WebhookAdapter extends CrmAdapter<GenericWebhookPayload> {
  readonly id = "webhook";
  readonly label = "Generic Webhook";
  readonly shortLabel = "Webhook";
  readonly endpointPath = "POST https://hooks.your-studio.com/trussline";

  buildPayload(lead: CrmLeadRecord): GenericWebhookPayload {
    return {
      event: "trussline.quote.submitted",
      schemaVersion: "1.0",
      leadId: lead.id,
      submittedAt: lead.createdAtIso,
      score: {
        total: lead.score.total,
        tier: lead.score.tier,
      },
      contact: lead.contact,
      configuration: lead.config,
      engineering: lead.estimate,
      attribution: lead.attribution,
    };
  }
}
