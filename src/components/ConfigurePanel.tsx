import React from "react";
import { ArrowRight } from "lucide-react";
import type { EngineeringEstimate, StructureConfig } from "../types/trussline";
import {
  FRAME_FINISHES,
  GLAZING_SPECS,
  LOAD_ZONES,
} from "../lib/catalog";
import { formatCurrency } from "../lib/estimator";
import { productRegistry } from "../modules/ProductRegistry";

interface ConfigurePanelProps {
  config: StructureConfig;
  estimate: EngineeringEstimate;
  onChange: (patch: Partial<StructureConfig>) => void;
  onRequestQuote: () => void;
}

export const ConfigurePanel: React.FC<ConfigurePanelProps> = ({
  config,
  estimate,
  onChange,
  onRequestQuote,
}) => {
  const modules = productRegistry.list();
  const activeModule = productRegistry.get(config.structure);
  const { bounds } = activeModule;

  return (
    <div className="panel-stack">
      {/* 1. Structure Selector (driven by ProductRegistry) */}
      <section className="control-card">
        <div className="section-head">
          <h2 className="section-title">Architectural System</h2>
          <span className="mono section-code">{estimate.specCode}</span>
        </div>
        <div className="structure-grid">
          {modules.map((mod) => {
            const active = config.structure === mod.id;
            return (
              <button
                key={mod.id}
                type="button"
                className={active ? "structure-card active" : "structure-card"}
                onClick={() => onChange({ structure: mod.id })}
              >
                <span className="structure-card-title">{mod.shortLabel}</span>
                <span className="structure-card-sub">{mod.subtitle}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Parametric Dimensions */}
      <section className="control-card">
        <div className="section-head">
          <h2 className="section-title">Dimensions</h2>
          <span className="section-hint">Imperial (ft)</span>
        </div>

        <div className="slider-group">
          <label className="slider-row">
            <div className="slider-meta">
              <span>Width</span>
              <span className="mono slider-val">{config.widthFt} ft</span>
            </div>
            <input
              type="range"
              min={bounds.widthFt.min}
              max={bounds.widthFt.max}
              step={bounds.widthFt.step}
              value={config.widthFt}
              onChange={(e) => onChange({ widthFt: Number(e.target.value) })}
            />
          </label>

          <label className="slider-row">
            <div className="slider-meta">
              <span>
                {config.structure === "curtain-wall"
                  ? "Bay Return Depth"
                  : "Projection / Depth"}
              </span>
              <span className="mono slider-val">{config.depthFt} ft</span>
            </div>
            <input
              type="range"
              min={bounds.depthFt.min}
              max={bounds.depthFt.max}
              step={bounds.depthFt.step}
              value={config.depthFt}
              onChange={(e) => onChange({ depthFt: Number(e.target.value) })}
            />
          </label>

          <label className="slider-row">
            <div className="slider-meta">
              <span>Clear Height</span>
              <span className="mono slider-val">{config.heightFt} ft</span>
            </div>
            <input
              type="range"
              min={bounds.heightFt.min}
              max={bounds.heightFt.max}
              step={bounds.heightFt.step}
              value={config.heightFt}
              onChange={(e) => onChange({ heightFt: Number(e.target.value) })}
            />
          </label>
        </div>
      </section>

      {/* 3. Frame Finish & Glazing Swatches */}
      <section className="control-card">
        <div className="section-head">
          <h2 className="section-title">Frame Finish</h2>
          <span className="section-hint">PBR Metallic</span>
        </div>
        <div className="swatch-grid">
          {FRAME_FINISHES.map((finish) => {
            const active = config.finish === finish.id;
            return (
              <button
                key={finish.id}
                type="button"
                className={active ? "swatch-chip active" : "swatch-chip"}
                onClick={() => onChange({ finish: finish.id })}
              >
                <span
                  className="swatch-dot"
                  style={{ background: finish.swatchHex }}
                  aria-hidden="true"
                />
                <span className="swatch-label">{finish.shortLabel}</span>
              </button>
            );
          })}
        </div>

        <div className="divider-line" />

        <div className="section-head">
          <h2 className="section-title">Glazing Specification</h2>
          <span className="section-hint">Laminated Safety</span>
        </div>
        <div className="swatch-grid">
          {GLAZING_SPECS.map((glaze) => {
            const active = config.glazing === glaze.id;
            return (
              <button
                key={glaze.id}
                type="button"
                className={active ? "swatch-chip active" : "swatch-chip"}
                onClick={() => onChange({ glazing: glaze.id })}
              >
                <span
                  className="swatch-dot swatch-glass"
                  style={{ background: glaze.swatchHex }}
                  aria-hidden="true"
                />
                <span className="swatch-label">{glaze.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Wind & Snow Load Zone */}
      <section className="control-card">
        <div className="section-head">
          <h2 className="section-title">Structural Load Zone</h2>
          <span className="section-hint">ASCE 7</span>
        </div>
        <div className="segmented-control" role="radiogroup" aria-label="Load zone">
          {LOAD_ZONES.map((zone) => {
            const active = config.loadZone === zone.id;
            return (
              <button
                key={zone.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={active ? "seg-btn active" : "seg-btn"}
                onClick={() => onChange({ loadZone: zone.id })}
              >
                {zone.shortLabel}
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. Live Engineering & Illustrative Estimate Card */}
      <section className="estimate-card">
        <div className="estimate-top">
          <div>
            <span className="estimate-eyebrow">Illustrative ROM Budget</span>
            <div className="mono estimate-range">
              {formatCurrency(estimate.budgetLowUsd)} –{" "}
              {formatCurrency(estimate.budgetHighUsd)}
            </div>
          </div>
          <span className="lead-time-pill mono">
            {estimate.leadTimeWeeks} wks
          </span>
        </div>

        <div className="metrics-grid">
          <div className="metric-cell">
            <span className="metric-label">Coverage</span>
            <span className="mono metric-val">
              {estimate.coverageSqFt.toLocaleString("en-US")} sq ft
            </span>
          </div>
          <div className="metric-cell">
            <span className="metric-label">Glass Panels</span>
            <span className="mono metric-val">
              {estimate.glassPanelCount} lites
            </span>
          </div>
          <div className="metric-cell">
            <span className="metric-label">Est. Steel</span>
            <span className="mono metric-val">
              {estimate.steelWeightLbs.toLocaleString("en-US")} lbs
            </span>
          </div>
          <div className="metric-cell">
            <span className="metric-label">Structural Bays</span>
            <span className="mono metric-val">{estimate.bayCount} bays</span>
          </div>
        </div>

        <button
          type="button"
          className="primary-cta"
          onClick={onRequestQuote}
        >
          <span>Request Spec &amp; Quote</span>
          <ArrowRight size={16} strokeWidth={2} />
        </button>
      </section>
    </div>
  );
};
