import React, { useState } from "react";
import type { ActiveTab } from "../types/trussline";

interface AboutGuideProps {
  onNavigate: (tab: ActiveTab) => void;
}

const GITHUB_URL = "https://github.com/IAmM3ta/trussline";
const MORPHOS_URL = "https://m0rphos.vercel.app";
const SHORTCODE = '[trussline_configurator preset="canopy" crm="hubspot"]';

const PIPELINE = [
  {
    step: "01",
    title: "Parametric 3D Spec",
    body: "Real-time Three.js geometry and PBR finishes respond to every slider. Each configuration resolves to a generated spec code, an engineering estimate, and an illustrative budget range.",
    tags: ["Three.js", "PBR", "Spec code"],
  },
  {
    step: "02",
    title: "Attribution Capture",
    body: "Live URL UTM parameters, the Google Ads click ID (GCLID), and the referrer are read on arrival and kept attached to the 3D spec through to submission.",
    tags: ["utm_*", "gclid", "Referrer"],
  },
  {
    step: "03",
    title: "Deterministic Lead Scoring",
    body: "A transparent 0–100 score across five weighted factors sorts each request into Hot, Warm, or Nurture. Thresholds and weights are injectable per client.",
    tags: ["0–100", "5 factors", "Injectable"],
  },
  {
    step: "04",
    title: "Pluggable CRM Dispatch",
    body: "The scored lead is normalized into HubSpot v3, Salesforce REST, or custom webhook JSON and forwarded server-side through the WordPress REST proxy.",
    tags: ["HubSpot", "Salesforce", "Webhook"],
  },
] as const;

const SCORE_FACTORS = [
  { label: "Estimated Scope", short: "Scope", max: 30 },
  { label: "Project Timeline", short: "Timeline", max: 25 },
  { label: "Corporate Domain", short: "Domain", max: 20 },
  { label: "Acquisition Intent", short: "Intent", max: 15 },
  { label: "Brief Completeness", short: "Brief", max: 10 },
] as const;

const DEPLOY_STEPS = [
  {
    n: "1",
    title: "Upload & activate",
    body: "Upload the wordpress-plugin/trussline/ folder as a plugin and activate it. It registers its own shortcode, REST route, and settings page, independent of the active theme.",
  },
  {
    n: "2",
    title: "Configure the CRM",
    body: "Open Settings → Trussline, choose the default CRM adapter (HubSpot, Salesforce, or Webhook), set the webhook URL or API token, and pick the default product preset.",
  },
  {
    n: "3",
    title: "Embed the shortcode",
    body: "Paste the shortcode into any page or post. Override the preset and CRM per page with the preset and crm attributes.",
  },
] as const;

const CopyButton: React.FC<{ text: string; label?: string }> = ({
  text,
  label = "Copy",
}) => {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };
  return (
    <button
      type="button"
      className={copied ? "about-copy-btn copied" : "about-copy-btn"}
      onClick={handleCopy}
      aria-live="polite"
    >
      {copied ? "Copied" : label}
    </button>
  );
};

const K: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="tok-key">{children}</span>
);
const S: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="tok-str">{children}</span>
);
const C: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="tok-com">{children}</span>
);
const F: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="tok-fn">{children}</span>
);

export const AboutGuide: React.FC<AboutGuideProps> = ({ onNavigate }) => {
  return (
    <main className="about-view" aria-label="About Trussline">
      <div className="about-inner">
        {/* Hero */}
        <section className="about-hero">
          <p className="about-eyebrow mono">
            Technical Monograph · Architecture &amp; Deployment
          </p>
          <h1 className="about-headline">
            Parametric 3D quoting built for B2B WordPress teams.
          </h1>
          <p className="about-thesis">
            Architectural and manufacturing buyers arrive from paid search with
            a project in mind, then meet a photo gallery and a blank contact
            form that asks them to describe it. Trussline replaces that dead end
            with a live 3D specification, an instant ballpark estimate, and a
            scored, attributed lead delivered straight to the CRM.
          </p>
          <div className="about-cta-row">
            <button
              type="button"
              className="about-btn about-btn-primary"
              onClick={() => onNavigate("configure")}
            >
              Launch 3D Configurator <span aria-hidden="true">→</span>
            </button>
            <a
              className="about-btn about-btn-secondary"
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
            >
              View Source on GitHub <span aria-hidden="true">↗</span>
            </a>
          </div>
          <dl className="about-meta-strip">
            <div>
              <dt className="mono">Frontend</dt>
              <dd>React · TypeScript · Three.js</dd>
            </div>
            <div>
              <dt className="mono">CMS</dt>
              <dd>WordPress shortcode plugin</dd>
            </div>
            <div>
              <dt className="mono">CRM</dt>
              <dd>HubSpot · Salesforce · Webhook</dd>
            </div>
            <div>
              <dt className="mono">Design</dt>
              <dd>Object-oriented, registry-based</dd>
            </div>
          </dl>
        </section>

        {/* Pipeline */}
        <section className="about-section" aria-labelledby="about-pipeline">
          <div className="about-section-head">
            <span className="about-section-index mono">§ 01</span>
            <h2 id="about-pipeline" className="about-section-title">
              End-to-end pipeline
            </h2>
            <p className="about-section-lede">
              One continuous record from the first slider movement to the CRM
              inbox. The spec, the campaign source, and the score travel
              together.
            </p>
          </div>

          <ol className="pipeline-grid">
            {PIPELINE.map((stage, i) => (
              <li key={stage.step} className="pipeline-card">
                <div className="pipeline-top">
                  <span className="pipeline-step mono">{stage.step}</span>
                  {i < PIPELINE.length - 1 && (
                    <span className="pipeline-arrow" aria-hidden="true">
                      →
                    </span>
                  )}
                </div>
                <h3 className="pipeline-title">{stage.title}</h3>
                <p className="pipeline-body">{stage.body}</p>
                <div className="pipeline-tags">
                  {stage.tags.map((t) => (
                    <span key={t} className="pipeline-tag mono">
                      {t}
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ol>

          <div className="score-strip">
            <div className="score-strip-label">
              <span className="mono">Lead score · 100 pts</span>
              <span>Hot ≥ 75 · Warm ≥ 50 · Nurture &lt; 50</span>
            </div>
            <div className="score-bars" role="img" aria-label="Lead score factor weights">
              {SCORE_FACTORS.map((f) => (
                <div key={f.label} className="score-bar-cell" style={{ flexGrow: f.max }}>
                  <div className="score-bar-fill" />
                  <span className="score-bar-name">
                    <span className="score-bar-long">{f.label}</span>
                    <span className="score-bar-short">{f.short}</span>
                  </span>
                  <span className="score-bar-pts mono">{f.max}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Architecture */}
        <section className="about-section" aria-labelledby="about-arch">
          <div className="about-section-head">
            <span className="about-section-index mono">§ 02</span>
            <h2 id="about-arch" className="about-section-title">
              Modular, object-oriented architecture
            </h2>
            <p className="about-section-lede">
              Products, CRMs, and scoring rules sit behind abstract contracts
              and registries. A studio selling shelving, signage, awnings, or
              machinery swaps the modules; the core stays the same.
            </p>
          </div>

          <div className="arch-grid">
            <article className="arch-card arch-card-wide">
              <div className="arch-card-head">
                <span className="arch-kicker mono">Product Modules</span>
                <h3 className="arch-title">
                  <code>BaseProductModule</code> + <code>ProductRegistry</code>
                </h3>
              </div>
              <p className="arch-body">
                Canopy, Curtain Wall, and Pavilion are self-contained classes.
                Each owns its labels, dimension bounds, pricing rates,{" "}
                <code>estimate()</code> logic, and <code>buildGeometry()</code>{" "}
                Three.js output. The viewport and configuration panel read
                whatever the registry lists, so adding shelving, signage,
                awnings, or machinery means registering one new class, with no
                edits to the 3D viewport or UI shell.
              </p>
              <div className="code-block">
                <div className="code-block-bar">
                  <span className="mono">src/modules/ShelvingModule.ts</span>
                  <span className="mono">TypeScript</span>
                </div>
                <pre className="mono">
                  <code>
                    <K>class</K> <F>ShelvingModule</F> <K>extends</K> BaseProductModule{"{"}
                    {"\n"}  <K>readonly</K> id = <S>"shelving"</S>;
                    {"\n"}  <K>readonly</K> label = <S>"Modular Shelving"</S>;
                    {"\n"}  <K>readonly</K> specPrefix = <S>"SHELF"</S>;
                    {"\n"}  <C>{"// …rates, bounds, estimate(), buildGeometry()"}</C>
                    {"\n"}{"}"}
                    {"\n"}
                    {"\n"}<C>{"// Register it — viewport & UI unchanged"}</C>
                    {"\n"}productRegistry.<F>register</F>(<K>new</K> <F>ShelvingModule</F>());
                  </code>
                </pre>
              </div>
              <p className="arch-note">
                Product ids are a typed union today, so a new product line also
                adds its id to <code>StructureType</code>. The registry itself
                keys modules by string.
              </p>
            </article>

            <article className="arch-card">
              <div className="arch-card-head">
                <span className="arch-kicker mono">CRM Adapters</span>
                <h3 className="arch-title">
                  <code>CrmAdapter</code> + <code>CrmAdapterRegistry</code>
                </h3>
              </div>
              <p className="arch-body">
                Each adapter is a swappable payload transformer.{" "}
                <code>HubSpotAdapter</code>, <code>SalesforceAdapter</code>, and{" "}
                <code>WebhookAdapter</code> turn the same lead record into
                HubSpot v3 properties, a Salesforce REST body, or generic
                webhook JSON. A new CRM or ERP endpoint is one subclass and one{" "}
                <code>register()</code> call; the quote form and scoring logic
                never change.
              </p>
              <ul className="arch-list">
                <li>
                  <span className="mono">HubSpotAdapter</span>
                  <span>Contacts v3 properties + attribution</span>
                </li>
                <li>
                  <span className="mono">SalesforceAdapter</span>
                  <span>Lead object via REST</span>
                </li>
                <li>
                  <span className="mono">WebhookAdapter</span>
                  <span>Normalized JSON for any endpoint</span>
                </li>
              </ul>
            </article>

            <article className="arch-card">
              <div className="arch-card-head">
                <span className="arch-kicker mono">WordPress Plugin</span>
                <h3 className="arch-title">
                  Object-oriented <code>wordpress-plugin/trussline/</code>
                </h3>
              </div>
              <p className="arch-body">
                A theme-independent plugin composed of single-responsibility
                classes. Assets are registered up front and enqueued only on
                pages where the shortcode renders.
              </p>
              <ul className="arch-list arch-list-stack">
                <li>
                  <span className="mono">Trussline_Plugin</span>
                  <span>Boots the plugin, registers the shortcode</span>
                </li>
                <li>
                  <span className="mono">Trussline_Rest_Controller</span>
                  <span>
                    <span className="mono">POST /wp-json/trussline/v1/leads</span>, nonce check, sanitization
                  </span>
                </li>
                <li>
                  <span className="mono">Trussline_Lead_Scorer</span>
                  <span>Server-side 0–100 PHP scoring</span>
                </li>
                <li>
                  <span className="mono">Trussline_Crm_Adapter_Interface</span>
                  <span>
                    Extended through the <span className="mono">trussline_crm_adapters</span> filter
                  </span>
                </li>
                <li>
                  <span className="mono">Trussline_Admin_Settings</span>
                  <span>Settings → Trussline</span>
                </li>
              </ul>
            </article>
          </div>
        </section>

        {/* Deployment */}
        <section className="about-section" aria-labelledby="about-deploy">
          <div className="about-section-head">
            <span className="about-section-index mono">§ 03</span>
            <h2 id="about-deploy" className="about-section-title">
              Deployment &amp; shortcode quickstart
            </h2>
            <p className="about-section-lede">
              Three steps from plugin folder to an embedded configurator on a
              client page.
            </p>
          </div>

          <div className="deploy-card">
            <ol className="deploy-steps">
              {DEPLOY_STEPS.map((s) => (
                <li key={s.n} className="deploy-step">
                  <span className="deploy-num mono">{s.n}</span>
                  <h3 className="deploy-title">{s.title}</h3>
                  <p className="deploy-body">{s.body}</p>
                </li>
              ))}
            </ol>
            <div className="shortcode-row">
              <span className="shortcode-label mono">Shortcode</span>
              <code className="shortcode-code mono">{SHORTCODE}</code>
              <CopyButton text={SHORTCODE} label="Copy" />
            </div>
            <p className="deploy-footnote">
              Leads post to the WordPress REST route, which verifies the nonce,
              sanitizes input, scores the lead, and dispatches it through{" "}
              <code>wp_remote_post()</code> so CRM credentials stay on the
              server.
            </p>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="about-closing">
          <div>
            <p className="about-eyebrow mono">Try it</p>
            <h2 className="about-closing-title">
              Configure a structure, then follow the lead into the CRM.
            </h2>
          </div>
          <div className="about-cta-row">
            <button
              type="button"
              className="about-btn about-btn-primary"
              onClick={() => onNavigate("configure")}
            >
              Launch 3D Configurator <span aria-hidden="true">→</span>
            </button>
            <button
              type="button"
              className="about-btn about-btn-secondary"
              onClick={() => onNavigate("crm")}
            >
              Open CRM &amp; WP <span aria-hidden="true">→</span>
            </button>
          </div>
        </section>

        <footer className="about-footer">
          <span>
            Independent Prototype · Fictional Data · Built by Robert F. Thomas
            (Metta)
          </span>
          <span className="about-footer-links">
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">
              GitHub ↗
            </a>
            <span aria-hidden="true">·</span>
            <a href={MORPHOS_URL} target="_blank" rel="noreferrer">
              MORPHOS ↗
            </a>
          </span>
        </footer>
      </div>
    </main>
  );
};

export default AboutGuide;
