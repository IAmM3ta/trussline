=== Trussline 3D Configurator & CRM Engine ===
Contributors: iamm3ta
Tags: 3d-configurator, threejs, architectural, crm, lead-scoring
Requires at least: 6.2
Tested up to: 6.8
Requires PHP: 8.0
Stable tag: 1.0.0
License: MIT

Parametric 3D product configurator shortcode with live UTM/GCLID capture, deterministic PHP lead scoring, and pluggable OOP CRM adapters.

== Description ==

Trussline embeds an interactive Three.js parametric product configurator into any WordPress page via a single shortcode:

    [trussline_configurator preset="canopy"]

Compiled ES module assets enqueue conditionally only on pages containing the shortcode, with CSS scoped under .trussline-app so host themes remain unaffected. Multiple shortcodes on the same page mount independently. Submitted quotes post to POST /wp-json/trussline/v1/leads with X-WP-Nonce verification, strict sanitization, PHP lead scoring (Trussline_Lead_Scorer), and wp_safe_remote_post() dispatch through any class implementing Trussline_Crm_Adapter_Interface (HubSpot v3, Salesforce REST, or Generic JSON Webhook) with HTTP 2xx status verification.

== Installation ==

1. Upload trussline-wp-plugin.zip (or copy wordpress-plugin/trussline/ into wp-content/plugins/).
2. Activate Trussline 3D Configurator & CRM Engine in WordPress Plugins.
3. Configure your active CRM adapter and endpoint under Settings -> Trussline.
4. Place [trussline_configurator preset="canopy"] on any page.
