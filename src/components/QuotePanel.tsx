import React, { useState } from "react";
import { CheckCircle2, Radio, Send } from "lucide-react";
import type {
  AttributionData,
  CampaignPresetId,
  EngineeringEstimate,
  ProjectTimeline,
  QuoteContactInput,
  StructureConfig,
} from "../types/trussline";
import {
  CAMPAIGN_PRESETS,
  getFinishMeta,
  getGlazingMeta,
  getLoadZoneMeta,
  TIMELINE_OPTIONS,
} from "../lib/catalog";
import { formatCurrency } from "../lib/estimator";
import { productRegistry } from "../modules/ProductRegistry";

interface QuotePanelProps {
  config: StructureConfig;
  estimate: EngineeringEstimate;
  attribution: AttributionData;
  activePreset: CampaignPresetId | null;
  onSimulateCampaign: (preset: CampaignPresetId) => void;
  onSubmitLead: (contact: QuoteContactInput) => void;
}

export const QuotePanel: React.FC<QuotePanelProps> = ({
  config,
  estimate,
  attribution,
  activePreset,
  onSimulateCampaign,
  onSubmitLead,
}) => {
  const [fullName, setFullName] = useState("");
  const [workEmail, setWorkEmail] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [timeline, setTimeline] = useState<ProjectTimeline>("3-6-months");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mod = productRegistry.get(config.structure);
  const finish = getFinishMeta(config.finish);
  const glazing = getGlazingMeta(config.glazing);
  const loadZone = getLoadZoneMeta(config.loadZone);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !workEmail.trim() || !workEmail.includes("@")) {
      setError("Please enter your full name and a valid work email address.");
      return;
    }
    setError(null);
    onSubmitLead({
      fullName: fullName.trim(),
      workEmail: workEmail.trim(),
      company: company.trim() || "Independent Studio",
      phone: phone.trim(),
      timeline,
      notes: notes.trim(),
    });
  };

  return (
    <div className="panel-stack">
      {/* Compact Config Summary */}
      <section className="control-card summary-strip">
        <div className="section-head">
          <h2 className="section-title">Configured Specification</h2>
          <span className="mono section-code">{estimate.specCode}</span>
        </div>
        <div className="summary-line">
          <strong>{mod.label}</strong>
          <span>
            {config.widthFt}&apos; W × {config.depthFt}&apos; D ×{" "}
            {config.heightFt}&apos; H
          </span>
        </div>
        <div className="summary-tags">
          <span className="spec-tag">{finish.shortLabel}</span>
          <span className="spec-tag">{glazing.shortLabel}</span>
          <span className="spec-tag">{loadZone.shortLabel}</span>
          <span className="spec-tag mono">
            {formatCurrency(estimate.budgetLowUsd)}–
            {formatCurrency(estimate.budgetHighUsd)}
          </span>
        </div>
      </section>

      {/* Campaign Attribution Simulator */}
      <section className="control-card">
        <div className="section-head">
          <h2 className="section-title">
            <Radio size={14} className="inline-icon" /> Live Attribution Capture
          </h2>
          <span className="channel-badge">{attribution.channel}</span>
        </div>
        <p className="field-help">
          Simulate an inbound ad click to update the live URL query string and
          attached CRM attribution:
        </p>
        <div className="campaign-pills">
          {(Object.keys(CAMPAIGN_PRESETS) as CampaignPresetId[]).map((id) => (
            <button
              key={id}
              type="button"
              className={
                activePreset === id ? "campaign-pill active" : "campaign-pill"
              }
              onClick={() => onSimulateCampaign(id)}
            >
              {CAMPAIGN_PRESETS[id].label}
            </button>
          ))}
        </div>
        <div className="attrib-readout mono">
          <span>
            src={attribution.source} · med={attribution.medium}
          </span>
          <span>
            cmp={attribution.campaign}
            {attribution.gclid ? ` · gclid=${attribution.gclid.slice(0, 14)}…` : ""}
          </span>
        </div>
      </section>

      {/* Quote Request Form */}
      <form className="control-card form-stack" onSubmit={handleSubmit} noValidate>
        <div className="section-head">
          <h2 className="section-title">Request Engineering Package</h2>
          <span className="section-hint">Syncs to CRM</span>
        </div>

        <div className="form-grid-2">
          <label className="field-label">
            <span>Full Name *</span>
            <input
              type="text"
              placeholder="Jordan Ellis"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </label>
          <label className="field-label">
            <span>Work Email *</span>
            <input
              type="email"
              placeholder="jellis@atelier-north.com"
              value={workEmail}
              onChange={(e) => setWorkEmail(e.target.value)}
              required
            />
          </label>
        </div>

        <div className="form-grid-2">
          <label className="field-label">
            <span>Firm / Company</span>
            <input
              type="text"
              placeholder="Atelier North Architects"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
          </label>
          <label className="field-label">
            <span>Phone</span>
            <input
              type="tel"
              placeholder="(828) 555-0194"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
        </div>

        <label className="field-label">
          <span>Target Delivery Timeline</span>
          <select
            value={timeline}
            onChange={(e) => setTimeline(e.target.value as ProjectTimeline)}
          >
            {TIMELINE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field-label">
          <span>Project &amp; Site Notes</span>
          <textarea
            rows={3}
            placeholder="Structural substrate, anchorage constraints, or stamped calculation requirements..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>

        {error && <div className="form-error">{error}</div>}

        <button type="submit" className="primary-cta">
          <Send size={15} strokeWidth={2} />
          <span>Score &amp; Dispatch Lead to CRM</span>
        </button>

        <div className="prototype-disclaimer">
          <CheckCircle2 size={13} />
          <span>
            Prototype mode: leads stay in-browser and render live CRM webhook
            payloads without external transmission.
          </span>
        </div>
      </form>
    </div>
  );
};
