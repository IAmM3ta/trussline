import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Radio, Send } from "lucide-react";
import type {
  AppMode,
  AttributionData,
  CampaignPresetId,
  EngineeringEstimate,
  ProjectTimeline,
  QuoteContactInput,
  StructureConfig,
  SubmitLeadResult,
} from "../types/trussline";
import {
  CAMPAIGN_PRESETS,
  getFinishMeta,
  getGlazingMeta,
  getLoadZoneMeta,
  TIMELINE_OPTIONS,
} from "../lib/catalog";
import { formatCurrency } from "../lib/estimator";
import { isValidWorkEmail } from "../lib/leadScoring";
import { productRegistry } from "../modules/ProductRegistry";

interface QuotePanelProps {
  mode: AppMode;
  config: StructureConfig;
  estimate: EngineeringEstimate;
  attribution: AttributionData;
  activePreset: CampaignPresetId | null;
  isSubmitting: boolean;
  submitResult: SubmitLeadResult | null;
  onSimulateCampaign: (preset: CampaignPresetId) => void;
  onSubmitLead: (contact: QuoteContactInput) => Promise<void> | void;
}

export const QuotePanel: React.FC<QuotePanelProps> = ({
  mode,
  config,
  estimate,
  attribution,
  activePreset,
  isSubmitting,
  submitResult,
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

  const isWordPress = mode === "wordpress";
  const mod = productRegistry.get(config.structure);
  const finish = getFinishMeta(config.finish);
  const glazing = getGlazingMeta(config.glazing);
  const loadZone = getLoadZoneMeta(config.loadZone);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!isValidWorkEmail(workEmail)) {
      setError(
        "Please enter a valid work email address with a domain (for example, name@company.com)."
      );
      return;
    }
    setError(null);
    void onSubmitLead({
      fullName: fullName.trim(),
      workEmail: workEmail.trim(),
      company: company.trim(),
      phone: phone.trim(),
      timeline,
      notes: notes.trim(),
    });
  };

  return (
    <div className="panel-stack">
      {/* 1. Active 3D Specification Summary */}
      <section className="control-card">
        <div className="section-head">
          <h2 className="section-title">Active 3D Specification</h2>
          <span className="mono section-code">{estimate.specCode}</span>
        </div>
        <div className="summary-line">
          <strong>{mod.label}</strong>
          <span className="mono">
            {formatCurrency(estimate.budgetLowUsd)} -{" "}
            {formatCurrency(estimate.budgetHighUsd)}
          </span>
        </div>
        <div className="summary-tags">
          <span className="spec-tag mono">
            {config.widthFt}&apos; x {config.depthFt}&apos; x {config.heightFt}
            &apos;
          </span>
          <span className="spec-tag">{finish.label}</span>
          <span className="spec-tag">{glazing.label}</span>
          <span className="spec-tag">{loadZone.label}</span>
        </div>
      </section>

      {/* 2. Live Attribution Strip (Standalone demo only) */}
      {!isWordPress && (
        <section className="control-card">
          <div className="section-head">
            <h2 className="section-title">
              <Radio size={14} className="inline-icon" /> Live Attribution
            </h2>
            <span className="channel-badge">{attribution.channel}</span>
          </div>
          <p className="field-help">
            Simulates inbound campaign parameters and persists them in
            sessionStorage.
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
              src={attribution.source} | med={attribution.medium} | cmp=
              {attribution.campaign}
            </span>
            {attribution.gclid && <span>gclid={attribution.gclid}</span>}
          </div>
        </section>
      )}

      {/* 3. Quote Form */}
      <section className="control-card">
        <div className="section-head">
          <h2 className="section-title">Request Engineering Quote</h2>
          <span className="mono section-code">
            {isWordPress ? "WordPress REST" : "Simulated Preview"}
          </span>
        </div>

        {!isWordPress && (
          <p className="demo-inline-notice">
            Browser preview mode: submitted quotes are scored locally and saved
            in browser localStorage. No external CRM is contacted from this
            static demo.
          </p>
        )}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="form-grid-2">
            <label className="field-label">
              <span>Full Name *</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Jordan Mercer"
                required
              />
            </label>
            <label className="field-label">
              <span>Work Email *</span>
              <input
                type="email"
                value={workEmail}
                onChange={(e) => setWorkEmail(e.target.value)}
                placeholder="jmercer@studio-arch.com"
                required
              />
            </label>
          </div>

          <div className="form-grid-2">
            <label className="field-label">
              <span>Company / Firm</span>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Mercer Architectural Group"
              />
            </label>
            <label className="field-label">
              <span>Phone</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(828) 555-0194"
              />
            </label>
          </div>

          <label className="field-label">
            <span>Target Procurement Timeline</span>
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
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Site location, attachment substrate, or structural engineering requirements..."
            />
          </label>

          {error && (
            <div className="form-error" role="alert">
              <AlertCircle size={14} />
              <span>{error}</span>
            </div>
          )}

          {submitResult && submitResult.ok && (
            <div className="form-success" role="status">
              <CheckCircle2 size={15} />
              <span>
                {submitResult.mode === "wordpress"
                  ? `Quote submitted to WordPress (Ref: ${submitResult.leadId}).`
                  : `Lead ${submitResult.leadId} scored locally in preview mode.`}
              </span>
            </div>
          )}

          {submitResult && !submitResult.ok && (
            <div className="form-error" role="alert">
              <AlertCircle size={14} />
              <span>
                {submitResult.error ||
                  "Quote submission failed. Please try again or contact the site administrator."}
              </span>
            </div>
          )}

          <button
            type="submit"
            className="primary-cta"
            disabled={isSubmitting}
          >
            <Send size={15} />
            <span>
              {isSubmitting
                ? "Submitting Quote..."
                : isWordPress
                  ? "Request Project Quote"
                  : "Score Lead (Local Preview)"}
            </span>
          </button>

          <p className="prototype-disclaimer">
            <CheckCircle2 size={12} />{" "}
            {isWordPress
              ? "Submits your 3D specification and attribution parameters to this site's WordPress REST endpoint."
              : "Independent prototype with fictional pricing. Leads stay in browser localStorage and are never sent to a remote server."}
          </p>
        </form>
      </section>
    </div>
  );
};
