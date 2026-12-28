import React, { useEffect, useMemo, useState } from "react";
import type {
  ActiveTab,
  AppMountProps,
  AttributionData,
  CampaignPresetId,
  CrmLeadRecord,
  QuoteContactInput,
  StructureConfig,
  SubmitLeadResult,
} from "./types/trussline";
import { CAMPAIGN_PRESETS, createSeedLeads, DEFAULT_CONFIG } from "./lib/catalog";
import { computeEstimate } from "./lib/estimator";
import {
  buildCampaignAttribution,
  persistAttribution,
  resolvePersistedAttribution,
} from "./lib/attribution";
import { computeLeadScore } from "./lib/leadScoring";
import { BRAND } from "./config/brand";
import { productRegistry } from "./modules/ProductRegistry";
import { Header } from "./components/Header";
import { ArchitecturalViewport } from "./components/ArchitecturalViewport";
import { ConfigurePanel } from "./components/ConfigurePanel";
import { QuotePanel } from "./components/QuotePanel";
import { CrmWordPressPanel } from "./components/CrmWordPressPanel";
import { AboutGuide } from "./components/AboutGuide";

const TAB_IDS: readonly ActiveTab[] = ["configure", "quote", "crm", "about"];

function tabFromHash(hash: string): ActiveTab | null {
  const id = hash.replace(/^#/, "") as ActiveTab;
  return TAB_IDS.includes(id) ? id : null;
}

function generateLeadId(): string {
  const year = new Date().getFullYear();
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `TL-${year}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  }
  return `TL-${year}-${Math.floor(100000 + Math.random() * 900000)}`;
}

function loadDemoLeads(): CrmLeadRecord[] {
  if (typeof window === "undefined") return createSeedLeads();
  try {
    const raw = window.localStorage.getItem(BRAND.storageKeys.leads);
    if (!raw) return createSeedLeads();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as CrmLeadRecord[];
    }
  } catch {
    // Ignore storage errors
  }
  return createSeedLeads();
}

function saveDemoLeads(leads: CrmLeadRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BRAND.storageKeys.leads, JSON.stringify(leads));
  } catch {
    // Ignore storage errors
  }
}

export const App: React.FC<AppMountProps> = ({
  mode = "standalone",
  initialPreset,
  title,
  accentColor,
  wpConfig,
}) => {
  const isWordPress = mode === "wordpress";

  const [activeTab, setActiveTabState] = useState<ActiveTab>(() => {
    if (isWordPress) return "configure";
    return typeof window !== "undefined"
      ? tabFromHash(window.location.hash) ?? "configure"
      : "configure";
  });

  const setActiveTab = (tab: ActiveTab) => {
    if (isWordPress && (tab === "crm" || tab === "about")) {
      setActiveTabState("configure");
      return;
    }
    setActiveTabState(tab);
    if (isWordPress || typeof window === "undefined") return;
    const hash = tab === "configure" ? "" : `#${tab}`;
    const next = `${window.location.pathname}${window.location.search}${hash}`;
    if (tab === "configure" && !window.location.hash) return;
    window.history.replaceState(window.history.state, "", next);
    window.scrollTo({ top: 0 });
  };

  const [config, setConfig] = useState<StructureConfig>(() => {
    const candidate = initialPreset ?? wpConfig?.defaultPreset;
    if (candidate && productRegistry.has(candidate)) {
      return { ...DEFAULT_CONFIG, structure: candidate };
    }
    return DEFAULT_CONFIG;
  });

  const [leads, setLeads] = useState<CrmLeadRecord[]>(() =>
    isWordPress ? [] : loadDemoLeads()
  );
  const [selectedLeadId, setSelectedLeadId] = useState<string>(
    () => (isWordPress ? "" : loadDemoLeads()[0]?.id ?? "")
  );
  const [justSubmittedId, setJustSubmittedId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<SubmitLeadResult | null>(
    null
  );
  const [activePreset, setActivePreset] = useState<CampaignPresetId | null>(
    null
  );
  const [attribution, setAttribution] = useState<AttributionData>(() =>
    resolvePersistedAttribution(
      typeof window !== "undefined" ? window.location.search : "",
      typeof window !== "undefined" ? window.location.pathname : "/",
      typeof document !== "undefined" ? document.referrer : ""
    )
  );

  useEffect(() => {
    if (isWordPress) return;
    const syncFromUrl = () => {
      setAttribution(
        resolvePersistedAttribution(
          window.location.search,
          window.location.pathname,
          document.referrer
        )
      );
    };
    const syncTabFromHash = () => {
      setActiveTabState(tabFromHash(window.location.hash) ?? "configure");
    };
    window.addEventListener("popstate", syncFromUrl);
    window.addEventListener("hashchange", syncTabFromHash);
    return () => {
      window.removeEventListener("popstate", syncFromUrl);
      window.removeEventListener("hashchange", syncTabFromHash);
    };
  }, [isWordPress]);

  const estimate = useMemo(() => computeEstimate(config), [config]);

  const handleConfigChange = (patch: Partial<StructureConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleSimulateCampaign = (preset: CampaignPresetId) => {
    if (isWordPress) return;
    setActivePreset(preset);
    const query = CAMPAIGN_PRESETS[preset].query;
    const nextUrl = query
      ? `${window.location.pathname}?${query}${window.location.hash}`
      : `${window.location.pathname}${window.location.hash}`;
    window.history.replaceState({}, "", nextUrl);
    const nextAttr = buildCampaignAttribution(preset, window.location.pathname);
    persistAttribution(nextAttr);
    setAttribution(nextAttr);
  };

  const handleResetLeads = () => {
    const fresh = createSeedLeads();
    setLeads(fresh);
    setSelectedLeadId(fresh[0]?.id ?? "");
    setJustSubmittedId(null);
    saveDemoLeads(fresh);
  };

  const handleSubmitLead = async (contact: QuoteContactInput) => {
    const nowIso = new Date().toISOString();
    const id = generateLeadId();
    const score = computeLeadScore(contact, estimate, attribution);

    // Real WordPress REST submission when mounted inside WordPress
    if (isWordPress && wpConfig?.restUrl) {
      setIsSubmitting(true);
      setSubmitResult(null);
      try {
        const res = await fetch(wpConfig.restUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-WP-Nonce": wpConfig.nonce ?? "",
          },
          body: JSON.stringify({
            leadId: id,
            fullName: contact.fullName,
            workEmail: contact.workEmail,
            company: contact.company,
            phone: contact.phone,
            timeline: contact.timeline,
            notes: contact.notes,
            structure: config.structure,
            widthFt: config.widthFt,
            depthFt: config.depthFt,
            heightFt: config.heightFt,
            finish: config.finish,
            glazing: config.glazing,
            loadZone: config.loadZone,
            specCode: estimate.specCode,
            budgetMidUsd: estimate.budgetMidUsd,
            channel: attribution.channel,
            utmSource: attribution.source,
            utmMedium: attribution.medium,
            utmCampaign: attribution.campaign,
            gclid: attribution.gclid,
            referrer: attribution.referrer ?? "",
          }),
        });

        let payload: Record<string, unknown> | null = null;
        try {
          payload = (await res.json()) as Record<string, unknown>;
        } catch {
          payload = null;
        }

        if (!res.ok || payload?.ok === false) {
          const msg =
            (typeof payload?.error === "string" && payload.error) ||
            (typeof payload?.message === "string" && payload.message) ||
            `WordPress REST endpoint returned HTTP ${res.status}.`;
          setSubmitResult({
            ok: false,
            mode: "wordpress",
            leadId: id,
            statusCode: res.status,
            error: msg,
          });
          return;
        }

        setSubmitResult({
          ok: true,
          mode: "wordpress",
          leadId: id,
          statusCode: res.status,
          dispatchMode:
            typeof (payload?.dispatch as Record<string, unknown> | undefined)
              ?.mode === "string"
              ? String((payload?.dispatch as Record<string, unknown>).mode)
              : "live",
        });
      } catch (err) {
        setSubmitResult({
          ok: false,
          mode: "wordpress",
          leadId: id,
          error:
            err instanceof Error
              ? `Network error submitting quote: ${err.message}`
              : "Network error submitting quote.",
        });
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Standalone showroom mode: simulated local preview only
    const newRecord: CrmLeadRecord = {
      id,
      createdAtIso: nowIso,
      contact,
      config: { ...config },
      estimate: { ...estimate },
      attribution: { ...attribution },
      score,
      isSeeded: false,
    };
    const nextLeads = [newRecord, ...leads];
    setLeads(nextLeads);
    saveDemoLeads(nextLeads);
    setSelectedLeadId(id);
    setJustSubmittedId(id);
    setSubmitResult({
      ok: true,
      mode: "simulated",
      leadId: id,
    });
    setActiveTab("crm");
  };

  const hasCustomLeads = leads.some((l) => !l.isSeeded);
  const rootStyle = accentColor
    ? ({ "--accent-bronze": accentColor } as React.CSSProperties)
    : undefined;

  const shellClass = [
    BRAND.cssRootClass,
    "app-shell",
    isWordPress ? "trussline-app--embed" : "trussline-app--standalone",
    !isWordPress && activeTab === "about" ? "about-mode" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={shellClass} style={rootStyle}>
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        leadCount={leads.length}
        mode={mode}
        customTitle={title}
      />

      {!isWordPress && activeTab === "about" ? (
        <AboutGuide onNavigate={setActiveTab} />
      ) : (
        <main className="showroom-layout">
          <ArchitecturalViewport config={config} estimate={estimate} />

          <aside
            className="inspector-column"
            aria-label="Configuration and CRM controls"
          >
            <div className="inspector-scroll">
              {activeTab === "configure" && (
                <ConfigurePanel
                  config={config}
                  estimate={estimate}
                  onChange={handleConfigChange}
                  onRequestQuote={() => setActiveTab("quote")}
                />
              )}
              {activeTab === "quote" && (
                <QuotePanel
                  mode={mode}
                  config={config}
                  estimate={estimate}
                  attribution={attribution}
                  activePreset={activePreset}
                  isSubmitting={isSubmitting}
                  submitResult={submitResult}
                  onSimulateCampaign={handleSimulateCampaign}
                  onSubmitLead={handleSubmitLead}
                />
              )}
              {!isWordPress && activeTab === "crm" && (
                <CrmWordPressPanel
                  leads={leads}
                  selectedLeadId={selectedLeadId}
                  justSubmittedId={justSubmittedId}
                  activeStructure={config.structure}
                  hasCustomLeads={hasCustomLeads}
                  onSelectLead={setSelectedLeadId}
                  onResetLeads={handleResetLeads}
                />
              )}

              {!isWordPress && (
                <footer className="inspector-footer">
                  <span>Vektor Architectural Systems</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Independent Prototype · Fictional Data · Robert F. Thomas
                  </span>
                </footer>
              )}
            </div>
          </aside>
        </main>
      )}
    </div>
  );
};

export default App;
