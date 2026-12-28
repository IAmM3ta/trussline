# Trussline

**Parametric 3D Architectural Product Configurator & Modular WordPress CRM Engine**

- **Live Showroom Demo:** https://trussline.vercel.app
- **Repository:** https://github.com/IAmM3ta/trussline
- **Author:** Robert F. Thomas · Asheville, NC · Related interactive WebGL work: [MORPHOS](https://m0rphos.vercel.app)

> *Independent prototype showcasing fictional client data (*Vektor Architectural Systems*). Built as a reusable, object-oriented platform for B2B manufacturing, architectural, and industrial agencies.*

---

## 1-Page Architecture & Design Note

### Problem Statement
B2B architectural and industrial manufacturers typically run WordPress marketing sites paired with paid search (Google Ads / LinkedIn) and a CRM (HubSpot or Salesforce), yet rely on static photo galleries and generic "Contact Us" forms. Prospects leave without a ballpark budget, and sales teams receive unqualified leads with missing dimensions and stripped campaign attribution.

### System Architecture
Trussline solves this with a cleanly decoupled, **object-oriented and modular** architecture across both the TypeScript/Three.js frontend and the standalone PHP WordPress plugin:

1. **Procedural 3D Product Modules (`src/modules/`):**
   - `BaseProductModule` (abstract class) defines the contract for metadata, imperial parameter bounds, deterministic engineering estimation (`estimate()`), and procedural Three.js geometry generation (`buildGeometry()`).
   - `CanopyModule`, `CurtainWallModule`, and `PavilionModule` implement domain-specific structural geometry (tapered steel I-beam outriggers, tension tie-back rods, 4-point stainless spider fittings, unitized mullions/spandrels, portal steel frames) with real studio reflections (`RoomEnvironment` + `PMREMGenerator`).
   - `ProductRegistry` manages all modules. The 3D viewport (`ArchitecturalViewport.tsx`) and configuration UI (`ConfigurePanel.tsx`) read dynamically from the registry—zero hardcoded `if/else` structure branching.
2. **Pluggable CRM Adapter Layer (`src/crm/`):**
   - `CrmAdapter<TPayload>` (abstract class) standardizes payload shaping and preview formatting.
   - Concrete adapters (`HubSpotAdapter`, `SalesforceAdapter`, `WebhookAdapter`) register into `CrmAdapterRegistry`, enabling agencies to inspect or swap CRM integrations per client without touching UI or form code.
3. **Dependency-Injectable Engine Services (`src/engine/`):**
   - `LeadScoringEngine` computes deterministic 0–100 scores across 5 weighted factors (Estimated Scope, Project Timeline, Corporate Domain, Acquisition Intent, Brief Completeness) and accepts custom per-client thresholds/weights via constructor injection.
   - `AttributionTracker` captures live URL UTM parameters and `gclid` click IDs, classifies channels, and powers the 1-click Campaign Simulator.
4. **Object-Oriented WordPress Plugin (`wordpress-plugin/trussline/`):**
   - `Trussline_Plugin` registers `[trussline_configurator preset="canopy" crm="hubspot"]` with conditional asset enqueueing and `wp_localize_script`.
   - `Trussline_Rest_Controller` exposes `POST /wp-json/trussline/v1/leads` with `X-WP-Nonce` verification, strict WordPress sanitization, PHP lead scoring via `Trussline_Lead_Scorer`, and pluggable `wp_remote_post()` dispatch through `Trussline_Crm_Adapter_Interface` (`trussline_crm_adapters` filter hook).
   - `Trussline_Admin_Settings` provides a native **Settings → Trussline** WordPress Settings API page.

---

## Adding a New Product Module or CRM Adapter

Because Trussline is built around registries and abstract contracts, extending it for a new client product line (e.g. modular retail fixtures, industrial conveyors, monument signage) or a new CRM takes ~10 lines and **zero edits to the viewport or UI shell**:

```ts
// 1. Register a new 3D product module
class MonumentSignModule extends BaseProductModule {
  readonly id = "signage" as any;
  readonly label = "Monument Sign";
  readonly shortLabel = "Signage";
  readonly subtitle = "Extruded aluminum & LED plinth";
  readonly specPrefix = "SIGN";
  readonly baseRatePerSqFt = 135;
  readonly steelFactorPerSqFt = 9.5;
  readonly baseLeadWeeks = 6;
  estimate(cfg: StructureConfig) { /* return this.computeBaseEstimate(...) */ }
  buildGeometry(cfg, est, mats) { /* return THREE.Group */ }
}
productRegistry.register(new MonumentSignModule());

// 2. Register a new CRM adapter
class PipedriveAdapter extends CrmAdapter<{ title: string; value: number }> {
  readonly id = "pipedrive"; readonly label = "Pipedrive"; readonly shortLabel = "Pipedrive";
  readonly endpointPath = "POST /v1/deals";
  buildPayload(lead: CrmLeadRecord) {
    return { title: `${lead.contact.company} — ${lead.estimate.specCode}`, value: lead.estimate.budgetMidUsd };
  }
}
crmAdapterRegistry.register(new PipedriveAdapter());
```

---

## Local Development & Verification

```bash
npm install
npm test        # Runs 14 Vitest unit tests (estimator, attribution, lead scoring, OOP modularity)
npm run build   # TypeScript strict check (tsc -b) + Vite production bundle
npm run dev     # Starts local dev server
```
