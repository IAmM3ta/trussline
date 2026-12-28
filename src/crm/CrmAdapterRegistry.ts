import type { CrmAdapter } from "./CrmAdapter";
import { HubSpotAdapter } from "./HubSpotAdapter";
import { SalesforceAdapter } from "./SalesforceAdapter";
import { WebhookAdapter } from "./WebhookAdapter";

export class CrmAdapterRegistry {
  private readonly adapters = new Map<string, CrmAdapter<unknown>>();

  register<T>(adapter: CrmAdapter<T>): this {
    this.adapters.set(adapter.id, adapter as CrmAdapter<unknown>);
    return this;
  }

  get(id: string): CrmAdapter<unknown> {
    const found = this.adapters.get(id);
    if (found) return found;
    const first = this.adapters.values().next().value;
    if (!first) {
      throw new Error(`CrmAdapterRegistry has no registered adapter for "${id}"`);
    }
    return first;
  }

  has(id: string): boolean {
    return this.adapters.has(id);
  }

  list(): CrmAdapter<unknown>[] {
    return Array.from(this.adapters.values());
  }
}

export const crmAdapterRegistry = new CrmAdapterRegistry()
  .register(new HubSpotAdapter())
  .register(new SalesforceAdapter())
  .register(new WebhookAdapter());
