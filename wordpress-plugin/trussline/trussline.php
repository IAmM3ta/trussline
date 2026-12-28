<?php
/**
 * Plugin Name:       Trussline 3D Configurator & CRM Engine
 * Plugin URI:        https://github.com/IAmM3ta/trussline
 * Description:       Theme-independent parametric 3D product configurator shortcode with live UTM/GCLID attribution, deterministic PHP lead scoring, and pluggable CRM webhook adapters (HubSpot, Salesforce, Generic Webhook).
 * Version:           1.0.0
 * Requires at least: 6.2
 * Requires PHP:      8.0
 * Author:            Robert F. Thomas
 * Author URI:        https://m0rphos.vercel.app
 * License:           MIT
 * Text Domain:       trussline
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'TRUSSLINE_VERSION', '1.0.0' );
define( 'TRUSSLINE_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );
define( 'TRUSSLINE_PLUGIN_URL', plugin_dir_url( __FILE__ ) );

require_once TRUSSLINE_PLUGIN_DIR . 'includes/interface-trussline-crm-adapter.php';
require_once TRUSSLINE_PLUGIN_DIR . 'includes/class-trussline-hubspot-adapter.php';
require_once TRUSSLINE_PLUGIN_DIR . 'includes/class-trussline-salesforce-adapter.php';
require_once TRUSSLINE_PLUGIN_DIR . 'includes/class-trussline-webhook-adapter.php';
require_once TRUSSLINE_PLUGIN_DIR . 'includes/class-trussline-lead-scorer.php';
require_once TRUSSLINE_PLUGIN_DIR . 'includes/class-trussline-admin-settings.php';
require_once TRUSSLINE_PLUGIN_DIR . 'includes/class-trussline-rest-controller.php';
require_once TRUSSLINE_PLUGIN_DIR . 'includes/class-trussline-plugin.php';

Trussline_Plugin::boot();
