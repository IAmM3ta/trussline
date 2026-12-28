import React, { useState } from "react";
import { Check, Code2, Copy, Download, Layers } from "lucide-react";
import type { CrmLeadRecord } from "../types/trussline";
import { exportLeadsToCsv } from "../lib/leadScoring";
import { formatCurrency } from "../lib/estimator";
import { crmAdapterRegistry } from "../crm/CrmAdapterRegistry";

interface CrmWordPressPanelProps {
  leads: CrmLeadRecord[];
  selectedLeadId: string;
  onSelectLead: (id: string) => void;
  justSubmittedId: string | null;
}

export const CrmWordPressPanel: React.FC<CrmWordPressPanelProps> = ({
  leads,
  selectedLeadId,
  onSelectLead,
  justSubmittedId,
}) => {
  const adapters = crmAdapterRegistry.list();
  const [adapterId, setAdapterId] = useState<string>(
    adapters[0]?.id ?? "hubspot"
  );
  const [copiedPayload, setCopiedPayload] = useState(false);
  const [copiedShortcode, setCopiedShortcode] = useState(false);

  const selectedLead =
    leads.find((l) => l.id === selectedLeadId) ?? leads[0];
  const activeAdapter = crmAdapterRegistry.get(adapterId);
  const payloadJson = selectedLead ? activeAdapter.formatJson(selectedLead) : "";

  const shortcodeSnippet = `[trussline_configurator preset="${selectedLead?.config.structure ?? "canopy"}" crm="${activeAdapter.id}"]`;

  const handleCopyPayload = async () => {
    try {
      await navigator.clipboard.writeText(payloadJson);
      setCopiedPayload(true);
      setTimeout(() => setCopiedPayload(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const handleCopyShortcode = async () => {
    try {
      await navigator.clipboard.writeText(shortcodeSnippet);
      setCopiedShortcode(true);
      setTimeout(() => setCopiedShortcode(false), 1800);
    } catch {
      // Ignore
    }
  };

  const handleExportCsv = () => {
    const csv = exportLeadsToCsv(leads);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `trussline-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="panel-stack">
      {justSubmittedId && (
        <div className="confirm-banner" role="status">
          <strong>Lead {justSubmittedId} scored &amp; queued.</strong>{" "}
          Inspect the deterministic breakdown and CRM adapter payload below.
        </div>
      )}

      {/* 1. Live Lead Queue */}
      <section className="control-card">
        <div className="section-head">
          <h2 className="section-title">Captured B2B Leads ({leads.length})</h2>
          <button
            type="button"
            className="ghost-btn"
            onClick={handleExportCsv}
          >
            <Download size={13} />
            <span>Export CSV</span>
          </button>
        </div>

        <div className="lead-list">
          {leads.map((lead) => {
            const active = lead.id === selectedLead?.id;
            const tierClass = lead.score.tier.toLowerCase();
            return (
              <button
                key={lead.id}
                type="button"
                className={active ? "lead-row active" : "lead-row"}
                onClick={() => onSelectLead(lead.id)}
              >
                <div className="lead-row-main">
                  <div className="lead-row-name">
                    <span>{lead.contact.fullName}</span>
                    {!lead.isSeeded && <span className="new-pill">New</span>}
                  </div>
                  <div className="lead-row-sub">
                    {lead.contact.company} · {lead.attribution.channel}
                  </div>
                </div>
                <div className="lead-row-score">
                  <span className={`tier-badge tier-${tierClass}`}>
                    {lead.score.tier}
                  </span>
                  <span className="mono lead-score-num">
                    {lead.score.total}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Deterministic 0-100 Score Breakdown */}
      {selectedLead && (
        <section className="control-card">
          <div className="score-header">
            <div>
              <span className="estimate-eyebrow">Deterministic Lead Score</span>
              <div className="score-title-row">
                <span className="mono score-big">{selectedLead.score.total}</span>
                <span className="score-denom mono">/ 100</span>
                <span
                  className={`tier-badge tier-${selectedLead.score.tier.toLowerCase()}`}
                >
                  {selectedLead.score.tier}
                </span>
              </div>
            </div>
            <div className="score-meta-right mono">
              <div>{selectedLead.score.emailDomain || "no-domain"}</div>
              <div>
                {formatCurrency(selectedLead.estimate.budgetLowUsd)}–
                {formatCurrency(selectedLead.estimate.budgetHighUsd)}
              </div>
            </div>
          </div>

          <div className="factor-list">
            {selectedLead.score.factors.map((f) => {
              const pct = Math.round((f.points / f.maxPoints) * 100);
              return (
                <div key={f.id} className="factor-item">
                  <div className="factor-top">
                    <span>{f.label}</span>
                    <span className="mono">
                      {f.points}/{f.maxPoints}
                    </span>
                  </div>
                  <div className="factor-track">
                    <div
                      className="factor-fill"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="factor-detail">{f.detail}</div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Modular CRM Adapter Payload Inspector */}
      {selectedLead && (
        <section className="control-card">
          <div className="section-head">
            <h2 className="section-title">
              <Layers size={14} className="inline-icon" /> CRM Adapter Payload
            </h2>
            <button
              type="button"
              className="ghost-btn"
              onClick={handleCopyPayload}
            >
              {copiedPayload ? <Check size={13} /> : <Copy size={13} />}
              <span>{copiedPayload ? "Copied" : "Copy JSON"}</span>
            </button>
          </div>

          <div className="adapter-tabs" role="tablist">
            {adapters.map((adapter) => (
              <button
                key={adapter.id}
                type="button"
                role="tab"
                aria-selected={adapter.id === activeAdapter.id}
                className={
                  adapter.id === activeAdapter.id
                    ? "adapter-tab active"
                    : "adapter-tab"
                }
                onClick={() => setAdapterId(adapter.id)}
              >
                {adapter.shortLabel}
              </button>
            ))}
          </div>

          <div className="endpoint-strip mono">{activeAdapter.endpointPath}</div>
          <pre className="json-box mono">{payloadJson}</pre>
        </section>
      )}

      {/* 4. WordPress Shortcode & OOP Plugin Architecture */}
      <section className="control-card">
        <div className="section-head">
          <h2 className="section-title">
            <Code2 size={14} className="inline-icon" /> WordPress Shortcode
          </h2>
          <button
            type="button"
            className="ghost-btn"
            onClick={handleCopyShortcode}
          >
            {copiedShortcode ? <Check size={13} /> : <Copy size={13} />}
            <span>{copiedShortcode ? "Copied" : "Copy"}</span>
          </button>
        </div>

        <code className="shortcode-box mono">{shortcodeSnippet}</code>

        <ul className="wp-arch-list">
          <li>
            <strong>OOP Plugin Core:</strong>{" "}
            <code className="mono">Trussline_Plugin</code> conditionally enqueues
            assets only when the shortcode renders.
          </li>
          <li>
            <strong>REST Endpoint:</strong>{" "}
            <code className="mono">POST /wp-json/trussline/v1/leads</code> with{" "}
            <code className="mono">X-WP-Nonce</code> verification &amp; PHP
            scoring via <code className="mono">Trussline_Lead_Scorer</code>.
          </li>
          <li>
            <strong>Pluggable Adapters:</strong>{" "}
            <code className="mono">Trussline_Crm_Adapter_Interface</code>{" "}
            dispatches via <code className="mono">wp_remote_post()</code> to
            HubSpot, Salesforce, or any studio webhook.
          </li>
        </ul>
      </section>
    </div>
  );
};
