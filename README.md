# Trussline

Parametric 3D Architectural Product Configurator & Modular WordPress CRM Plugin

- Live Showroom Demo: https://trussline.vercel.app
- Repository: https://github.com/IAmM3ta/trussline
- License: MIT (`LICENSE`)
- Author: Robert F. Thomas · Asheville, NC · Related interactive WebGL work: [MORPHOS](https://m0rphos.vercel.app)

> Independent prototype showcasing fictional client data (*Vektor Architectural Systems*). In the standalone Vercel demo, leads stay in browser `localStorage` and CRM payloads are simulated locally. Inside WordPress, the plugin posts quotes to `POST /wp-json/trussline/v1/leads`.

---

## Architecture & Design Note

### Problem Statement
B2B architectural and industrial manufacturers typically run WordPress marketing sites paired with paid search (Google Ads / LinkedIn) and a CRM (HubSpot or Salesforce), yet rely on static photo galleries and generic contact forms. Prospects leave without an illustrative budget range, and sales teams receive unqualified leads with missing dimensions and stripped campaign attribution.

### System Architecture
Trussline uses a decoupled, object-oriented architecture across both the TypeScript/Three.js frontend and the standalone PHP WordPress plugin:

1. Procedural 3D Product Modules (`src/modules/`):
   - `BaseProductModule` (abstract class) defines metadata, default imperial parameter bounds (overrideable per subclass), heuristic ROM estimation (`estimate()`), and procedural Three.js geometry generation (`buildGeometry()`).
   - `CanopyModule`, `CurtainWallModule`, and `PavilionModule` implement domain-specific structural geometry (tapered steel I-beam outriggers, tension tie-back rods, 4-point stainless spider fittings, unitized mullions/spandrels, portal steel frames) with studio reflections (`RoomEnvironment` + `PMREMGenerator`) and a WebGL-unavailable fallback spec card.
   - `ProductRegistry` manages all modules so the viewport and configuration panel load registered product lines dynamically.
2. Pluggable CRM Adapter Layer (`src/crm/`):
   - `CrmAdapter<TPayload>` (abstract class) standardizes payload shaping and preview formatting.
   - Concrete adapters (`HubSpotAdapter`, `SalesforceAdapter`, `WebhookAdapter`) register into `CrmAdapterRegistry`, enabling agencies to inspect or swap CRM integrations per client without touching UI or form code.
3. Dependency-Injectable Engine Services (`src/engine/`):
   - `LeadScoringEngine` computes deterministic 0-100 heuristic scores across 5 weighted factors (Estimated Scope, Project Timeline, Corporate Domain, Acquisition Intent, Brief Completeness) and accepts custom per-client thresholds, budget tiers, and factor weights via constructor injection.
   - `AttributionTracker` captures URL UTM parameters, click IDs (`gclid`, `fbclid`, `msclkid`), and `document.referrer`, classifies channels, and persists landing attribution in `sessionStorage`.
4. Object-Oriented WordPress Plugin (`wordpress-plugin/trussline/`):
   - `Trussline_Plugin` registers `[trussline_configurator preset="canopy"]`, conditionally enqueues compiled ES module assets (`assets/trussline.js` and scoped `assets/trussline.css`) with `type="module"`, and supports multiple independent shortcodes on the same page.
   - `Trussline_Rest_Controller` exposes `POST /wp-json/trussline/v1/leads` with `X-WP-Nonce` verification, WordPress sanitization, PHP lead scoring via `Trussline_Lead_Scorer`, admin-locked CRM adapter routing, and `wp_safe_remote_post()` dispatch verifying HTTP 2xx status codes.
   - `Trussline_Admin_Settings` provides a native Settings -> Trussline WordPress Settings API page, and `uninstall.php` cleans up plugin options on removal.

### P0 Shipped vs. P1 Roadmap
- **P0 (Shipped):** Vite-to-WordPress asset pipeline (`npm run build:wp`, `npm run package:wp`), scoped CSS (`.trussline-app`) with zero host-theme resets, multi-instance `.trussline-embed-root` mounting, real frontend-to-WP REST submission with error handling, `wp_safe_remote_post()` + HTTP 2xx validation, strict email validation, WebGL fallback, and GPU disposal cleanup.
- **P1 (Next Hardening Pass):** Local WordPress database lead persistence before CRM dispatch, per-IP rate limiting + honeypot spam protection, server-side estimate recomputation from dimensions, HubSpot contact upsert, Salesforce OAuth token refresh, and final commercial brand-name swap.

---

## Adding a New Product Module or CRM Adapter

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
    return { title: `${lead.contact.company}: ${lead.estimate.specCode}`, value: lead.estimate.budgetMidUsd };
  }
}
crmAdapterRegistry.register(new PipedriveAdapter());
```

---

## Local Development & WordPress Packaging

```bash
npm install
npm test            # Runs Vitest unit tests (estimator, attribution, lead scoring, OOP modularity)
npm run build       # TypeScript strict check (tsc -b) + standalone Vite production bundle
npm run build:wp    # Builds fixed-filename WordPress plugin assets into wordpress-plugin/trussline/assets/
npm run package:wp  # Builds WP assets and packages dist-wp/trussline-wp-plugin.zip
npm run dev         # Starts local dev server
```
