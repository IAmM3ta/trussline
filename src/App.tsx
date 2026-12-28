import React, { useEffect, useMemo, useState } from "react";
import type {
  ActiveTab,
  AttributionData,
  CampaignPresetId,
  CrmLeadRecord,
  QuoteContactInput,
  StructureConfig,
} from "./types/trussline";
import { CAMPAIGN_PRESETS, createSeedLeads, DEFAULT_CONFIG } from "./lib/catalog";
import { computeEstimate } from "./lib/estimator";
import {
  buildCampaignAttribution,
  parseAttributionFromSearch,
} from "./lib/attribution";
import { computeLeadScore } from "./lib/leadScoring";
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

export const App: React.FC = () => {
  const [activeTab, setActiveTabState] = useState<ActiveTab>(() =>
    typeof window !== "undefined"
      ? tabFromHash(window.location.hash) ?? "configure"
      : "configure"
  );

  // Keep the tab in the URL hash so #about is linkable, preserving UTM query params.
  const setActiveTab = (tab: ActiveTab) => {
    setActiveTabState(tab);
    if (typeof window === "undefined") return;
    const hash = tab === "configure" ? "" : `#${tab}`;
    const next = `${window.location.pathname}${window.location.search}${hash}`;
    if (tab === "configure" && !window.location.hash) return;
    window.history.replaceState(window.history.state, "", next);
    window.scrollTo({ top: 0 });
  };
  const [config, setConfig] = useState<StructureConfig>(DEFAULT_CONFIG);
  const [leads, setLeads] = useState<CrmLeadRecord[]>(() => createSeedLeads());
  const [selectedLeadId, setSelectedLeadId] = useState<string>(
    () => createSeedLeads()[0].id
  );
  const [justSubmittedId, setJustSubmittedId] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<CampaignPresetId | null>(
    null
  );
  const [attribution, setAttribution] = useState<AttributionData>(() =>
    parseAttributionFromSearch(
      typeof window !== "undefined" ? window.location.search : "",
      typeof window !== "undefined" ? window.location.pathname : "/"
    )
  );

  useEffect(() => {
    const syncFromUrl = () => {
      setAttribution(
        parseAttributionFromSearch(
          window.location.search,
          window.location.pathname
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
  }, []);

  const estimate = useMemo(() => computeEstimate(config), [config]);

  const handleConfigChange = (patch: Partial<StructureConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleSimulateCampaign = (preset: CampaignPresetId) => {
    setActivePreset(preset);
    const query = CAMPAIGN_PRESETS[preset].query;
    const nextUrl = query
      ? `${window.location.pathname}?${query}${window.location.hash}`
      : `${window.location.pathname}${window.location.hash}`;
    window.history.replaceState({}, "", nextUrl);
    setAttribution(buildCampaignAttribution(preset, window.location.pathname));
  };

  const handleSubmitLead = (contact: QuoteContactInput) => {
    const nowIso = new Date().toISOString();
    const id = `TL-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const score = computeLeadScore(contact, estimate, attribution);
    const record: CrmLeadRecord = {
      id,
      createdAtIso: nowIso,
      contact,
      config: { ...config },
      estimate: { ...estimate },
      attribution: { ...attribution },
      score,
      isSeeded: false,
    };

    setLeads((prev) => [record, ...prev]);
    setSelectedLeadId(id);
    setJustSubmittedId(id);
    setActiveTab("crm");
  };

  return (
    <div className={activeTab === "about" ? "app-shell about-mode" : "app-shell"}>
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        leadCount={leads.length}
      />

      {activeTab === "about" ? (
        <AboutGuide onNavigate={setActiveTab} />
      ) : (
      <main className="showroom-layout">
        <ArchitecturalViewport config={config} estimate={estimate} />

        <aside className="inspector-column" aria-label="Configuration and CRM controls">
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
                config={config}
                estimate={estimate}
                attribution={attribution}
                activePreset={activePreset}
                onSimulateCampaign={handleSimulateCampaign}
                onSubmitLead={handleSubmitLead}
              />
            )}

            {activeTab === "crm" && (
              <CrmWordPressPanel
                leads={leads}
                selectedLeadId={selectedLeadId}
                onSelectLead={setSelectedLeadId}
                justSubmittedId={justSubmittedId}
              />
            )}

            <footer className="inspector-footer">
              <span>Vektor Architectural Systems</span>
              <span aria-hidden="true">·</span>
              <span>Independent Prototype · Fictional Data · Robert F. Thomas</span>
            </footer>
          </div>
        </aside>
      </main>
      )}
    </div>
  );
};

export default App;
