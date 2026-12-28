import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { BRAND } from "./config/brand";
import type { StructureType, WpRuntimeConfig } from "./types/trussline";
import "./styles.css";

declare global {
  interface Window {
    TrusslineWpConfig?: WpRuntimeConfig;
  }
}

export function mountTrusslineEmbeds(): number {
  const embedNodes = document.querySelectorAll<HTMLElement>(
    BRAND.wpEmbedSelector
  );
  if (embedNodes.length > 0) {
    const wpConfig = window[BRAND.wpConfigGlobal] as
      | WpRuntimeConfig
      | undefined;
    let mounted = 0;

    embedNodes.forEach((node) => {
      if (node.dataset.trusslineMounted === "true") return;
      node.dataset.trusslineMounted = "true";

      const presetAttr = node.dataset.preset as StructureType | undefined;
      const titleAttr = node.dataset.title || undefined;
      const accentAttr = node.dataset.accent || undefined;

      ReactDOM.createRoot(node).render(
        <React.StrictMode>
          <App
            mode="wordpress"
            initialPreset={presetAttr}
            title={titleAttr}
            accentColor={accentAttr}
            wpConfig={wpConfig}
          />
        </React.StrictMode>
      );
      mounted += 1;
    });

    return mounted;
  }

  const standaloneRoot = document.getElementById("root");
  if (standaloneRoot && standaloneRoot.dataset.trusslineMounted !== "true") {
    standaloneRoot.dataset.trusslineMounted = "true";
    ReactDOM.createRoot(standaloneRoot).render(
      <React.StrictMode>
        <App mode="standalone" />
      </React.StrictMode>
    );
    return 1;
  }

  return 0;
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    mountTrusslineEmbeds();
  });
} else {
  mountTrusslineEmbeds();
}
