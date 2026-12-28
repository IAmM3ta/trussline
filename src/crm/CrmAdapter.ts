import type { CrmLeadRecord } from "../types/trussline";

export abstract class CrmAdapter<TPayload = Record<string, unknown>> {
  abstract readonly id: string;
  abstract readonly label: string;
  abstract readonly shortLabel: string;
  abstract readonly endpointPath: string;

  abstract buildPayload(lead: CrmLeadRecord): TPayload;

  formatJson(lead: CrmLeadRecord): string {
    return JSON.stringify(this.buildPayload(lead), null, 2);
  }

  protected splitName(fullName: string): {
    firstName: string;
    lastName: string;
  } {
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return { firstName: "Unknown", lastName: "Contact" };
    if (parts.length === 1) {
      return { firstName: parts[0], lastName: "(Unspecified)" };
    }
    return {
      firstName: parts[0],
      lastName: parts.slice(1).join(" "),
    };
  }
}
