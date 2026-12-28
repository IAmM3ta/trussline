import React from "react";
import type { ActiveTab, AppMode } from "../types/trussline";
import { BRAND } from "../config/brand";

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  leadCount: number;
  mode: AppMode;
  customTitle?: string;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  leadCount,
  mode,
  customTitle,
}) => {
  const isWordPress = mode === "wordpress";

  return (
    <header className="site-header">
      <div className="brand-cluster">
        <svg
          className="brand-mark"
          width="24"
          height="24"
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
        >
          <rect width="32" height="32" rx="7" fill="#1C252C" />
          <path
            d="M7 22V10h18M7 10l9 12M16 10l9 7M7 16h18"
            stroke="#F6F5F0"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="10" r="2.2" fill="#9A6E3A" />
        </svg>
        <span className="brand-wordmark">{customTitle || BRAND.name}</span>
        {!isWordPress && <span className="brand-pill">Prototype</span>}
      </div>

      <nav className="header-tabs" role="tablist" aria-label="Showroom views">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "configure"}
          className={activeTab === "configure" ? "nav-pill active" : "nav-pill"}
          onClick={() => onTabChange("configure")}
        >
          Configure
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "quote"}
          className={activeTab === "quote" ? "nav-pill active" : "nav-pill"}
          onClick={() => onTabChange("quote")}
        >
          {isWordPress ? "Request Quote" : "Quote"}
        </button>
        {!isWordPress && (
          <>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "crm"}
              className={activeTab === "crm" ? "nav-pill active" : "nav-pill"}
              onClick={() => onTabChange("crm")}
            >
              CRM &amp; WP
              <span className="nav-count">{leadCount}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "about"}
              className={activeTab === "about" ? "nav-pill active" : "nav-pill"}
              onClick={() => onTabChange("about")}
            >
              About
            </button>
          </>
        )}
      </nav>
    </header>
  );
};
