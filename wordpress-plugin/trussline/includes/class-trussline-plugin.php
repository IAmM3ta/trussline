<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class Trussline_Plugin {
	private static ?Trussline_Plugin $instance = null;
	private Trussline_Admin_Settings $admin_settings;
	private Trussline_Rest_Controller $rest_controller;

	public static function boot(): Trussline_Plugin {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	private function __construct() {
		$this->admin_settings  = new Trussline_Admin_Settings();
		$scorer                = new Trussline_Lead_Scorer();
		$adapters              = apply_filters(
			'trussline_crm_adapters',
			array(
				new Trussline_HubSpot_Adapter(),
				new Trussline_Salesforce_Adapter(),
				new Trussline_Webhook_Adapter(),
			)
		);
		$this->rest_controller = new Trussline_Rest_Controller( $scorer, $this->admin_settings, $adapters );

		$this->admin_settings->register_hooks();
		add_action( 'rest_api_init', array( $this->rest_controller, 'register_routes' ) );
		add_action( 'wp_enqueue_scripts', array( $this, 'register_assets' ) );
		add_shortcode( 'trussline_configurator', array( $this, 'render_shortcode' ) );
	}

	public function register_assets(): void {
		wp_register_style(
			'trussline-app',
			TRUSSLINE_PLUGIN_URL . 'assets/trussline.css',
			array(),
			TRUSSLINE_VERSION
		);
		wp_register_script(
			'trussline-app',
			TRUSSLINE_PLUGIN_URL . 'assets/trussline.js',
			array(),
			TRUSSLINE_VERSION,
			true
		);
	}

	public function render_shortcode( $atts = array() ): string {
		$opts = $this->admin_settings->get_settings();
		$atts = shortcode_atts(
			array(
				'preset' => $opts['default_preset'],
				'crm'    => $opts['crm_adapter'],
			),
			$atts,
			'trussline_configurator'
		);

		wp_enqueue_style( 'trussline-app' );
		wp_enqueue_script( 'trussline-app' );
		wp_localize_script(
			'trussline-app',
			'TrusslineWpConfig',
			array(
				'restUrl'       => esc_url_raw( rest_url( 'trussline/v1/leads' ) ),
				'nonce'         => wp_create_nonce( 'wp_rest' ),
				'defaultPreset' => sanitize_key( $atts['preset'] ),
				'crmAdapter'    => sanitize_key( $atts['crm'] ),
			)
		);

		return sprintf(
			'<div class="trussline-embed-root" data-preset="%s" data-crm="%s"></div>',
			esc_attr( $atts['preset'] ),
			esc_attr( $atts['crm'] )
		);
	}
}
