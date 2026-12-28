import React, { useMemo, useState } from "react";
import { Check, Code2, Copy, Download, RotateCcw, Webhook } from "lucide-react";
import type { CrmLeadRecord, StructureType } from "../types/trussline";
import { exportLeadsToCsv } from "../lib/leadScoring";
import { formatCurrency } from "../lib/estimator";
import { crmAdapterRegistry } from "../crm/CrmAdapterRegistry";
import { BRAND } from "../config/brand";

interface CrmWordPressPanelProps {
  leads: CrmLeadRecord[];
  selectedLeadId: string;
  justSubmittedId: string | null;
  activeStructure: StructureType;
  hasCustomLeads: boolean;
  onSelectLead: (id: string) => void;
  onResetLeads: () => void;
}

export const CrmWordPressPanel: React.FC<CrmWordPressPanelProps> = ({
  leads,
  selectedLeadId,
  justSubmittedId,
  activeStructure,
  hasCustomLeads,
  onSelectLead,
  onResetLeads,
}) => {
  const adapters = useMemo(() => crmAdapterRegistry.list(), []);
  const [adapterId, setAdapterId] = useState<string>(
    () => adapters[0]?.id ?? "hubspot"
  );
  const [copiedPayload, setCopiedPayload] = useState(false);
  const [copiedShortcode, setCopiedShortcode] = useState(false);

  const selectedLead =
    leads.find((l) => l.id === selectedLeadId) ?? leads[0] ?? null;
  const activeAdapter = crmAdapterRegistry.get(adapterId);

  const payloadJson = useMemo(() => {
    if (!selectedLead) return "{}";
    return JSON.stringify(activeAdapter.buildPayload(selectedLead), null, 2);
  }, [selectedLead, activeAdapter]);

  const shortcodeSnippet = `[${BRAND.shortcodeName} preset="${activeStructure}"]`;

  const handleCopyPayload = async () => {
    try {
      await navigator.clipboard.writeText(payloadJson);
      setCopiedPayload(true);
      setTimeout(() => setCopiedPayload(false), 1800);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  const handleCopyShortcode = async () => {
    try {
      await navigator.clipboard.writeText(shortcodeSnippet);
      setCopiedShortcode(true);
      setTimeout(() => setCopiedShortcode(false), 1800);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  const handleExportCsv = () => {
    const csv = exportLeadsToCsv(leads);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${BRAND.slug}-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="panel-stack">
      {/* 1. Captured Leads List */}
      <section className="control-card">
        <div className="section-head">
          <h2 className="section-title">Lead Pipeline ({leads.length})</h2>
          <div className="section-head-actions">
            {hasCustomLeads && (
              <button
                type="button"
                className="ghost-btn"
                onClick={onResetLeads}
                title="Reset to default sample leads"
              >
                <RotateCcw size={13} />
                <span>Reset</span>
              </button>
            )}
            <button
              type="button"
              className="ghost-btn"
              onClick={handleExportCsv}
            >
              <Download size={13} />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <p className="demo-inline-notice">
          Demo preview: leads are stored in browser localStorage. Pre-loaded
          entries are fictional samples.
        </p>

        <div className="lead-list">
          {leads.map((lead) => {
            const active = selectedLead?.id === lead.id;
            const isNew = lead.id === justSubmittedId;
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
                    {lead.isSeeded && (
                      <span className="sample-pill">Sample</span>
                    )}
                    {isNew && <span className="new-pill">New</span>}
                  </div>
                  <div className="lead-row-sub">
                    {lead.contact.company || "No firm listed"} ·{" "}
                    <span className="mono">{lead.estimate.specCode}</span>
                  </div>
                </div>
                <div className="lead-row-right">
                  <span
                    className={`tier-badge tier-${lead.score.tier.toLowerCase()}`}
                  >
                    {lead.score.total} · {lead.score.tier}
                  </span>
                  <span className="lead-row-channel">
                    {lead.attribution.channel}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Deterministic Score Breakdown */}
      {selectedLead && (
        <section className="control-card">
          <div className="section-head">
            <h2 className="section-title">Lead Score Breakdown</h2>
            <span
              className={`tier-badge tier-${selectedLead.score.tier.toLowerCase()}`}
            >
              {selectedLead.score.total} / 100 · {selectedLead.score.tier}
            </span>
          </div>

          <div className="score-factors">
            {selectedLead.score.factors.map((f) => (
              <div key={f.id} className="score-factor-row">
                <div className="score-factor-head">
                  <span className="score-factor-label">{f.label}</span>
                  <span className="mono score-factor-pts">
                    {f.points}/{f.maxPoints}
                  </span>
                </div>
                <div className="score-bar-track">
                  <div
                    className="score-bar-fill"
                    style={{ width: `${(f.points / f.maxPoints) * 100}%` }}
                  />
                </div>
                <span className="score-factor-detail">{f.detail}</span>
              </div>
            ))}
          </div>

          <div className="lead-detail-strip">
            <span>
              ROM:{" "}
              <strong className="mono">
                {formatCurrency(selectedLead.estimate.budgetLowUsd)} -{" "}
                {formatCurrency(selectedLead.estimate.budgetHighUsd)}
              </strong>
            </span>
            <span>
              Source:{" "}
              <strong className="mono">
                {selectedLead.attribution.source}/
                {selectedLead.attribution.medium}
              </strong>
            </span>
          </div>
        </section>
      )}

      {/* 3. Pluggable CRM Adapter Payload Inspector */}
      {selectedLead && (
        <section className="control-card">
          <div className="section-head">
            <h2 className="section-title">
              <Webhook size={14} className="inline-icon" /> CRM Adapter Payload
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

          <div className="adapter-tabs">
            {adapters.map((adapter) => (
              <button
                key={adapter.id}
                type="button"
                className={
                  adapterId === adapter.id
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
            compiled ES module assets only when the shortcode renders, supporting
            multiple independent instances per page.
          </li>
          <li>
            <strong>REST Endpoint:</strong>{" "}
            <code className="mono">POST {BRAND.restLeadsPath}</code> with{" "}
            <code className="mono">X-WP-Nonce</code> verification and PHP scoring
            via <code className="mono">Trussline_Lead_Scorer</code>.
          </li>
          <li>
            <strong>Pluggable Adapters:</strong>{" "}
            <code className="mono">Trussline_Crm_Adapter_Interface</code>{" "}
            dispatches via <code className="mono">wp_safe_remote_post()</code>{" "}
            using the admin-selected adapter and verifies HTTP 2xx responses.
          </li>
        </ul>
      </section>
    </div>
  );
};
