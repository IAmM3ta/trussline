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

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>("configure");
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
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

  const estimate = useMemo(() => computeEstimate(config), [config]);

  const handleConfigChange = (patch: Partial<StructureConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleSimulateCampaign = (preset: CampaignPresetId) => {
    setActivePreset(preset);
    const query = CAMPAIGN_PRESETS[preset].query;
    const nextUrl = query
      ? `${window.location.pathname}?${query}`
      : window.location.pathname;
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
    <div className="app-shell">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        leadCount={leads.length}
      />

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
    </div>
  );
};

export default App;
