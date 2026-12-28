/**
 * Centralized brand, slug, and runtime identifiers.
 * Updating this module + the WordPress plugin header swaps the product name cleanly.
 */
export const BRAND = {
  name: "Trussline",
  slug: "trussline",
  tagline: "Parametric 3D Architectural Configurator",
  cssRootClass: "trussline-app",
  wpEmbedSelector: ".trussline-embed-root",
  wpConfigGlobal: "TrusslineWpConfig",
  shortcodeName: "trussline_configurator",
  restNamespace: "trussline/v1",
  restLeadsPath: "/wp-json/trussline/v1/leads",
  storageKeys: {
    attribution: "trussline_attribution_v1",
    leads: "trussline_demo_leads_v1",
  },
} as const;
