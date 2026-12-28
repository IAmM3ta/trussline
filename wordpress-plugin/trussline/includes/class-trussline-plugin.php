<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class Trussline_Plugin {
	private static ?Trussline_Plugin $instance = null;
	private static int $embed_counter = 0;
	private static bool $config_localized = false;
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
		add_filter( 'script_loader_tag', array( $this, 'add_module_attribute' ), 10, 3 );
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

	public function add_module_attribute( string $tag, string $handle, string $src ): string {
		if ( 'trussline-app' !== $handle ) {
			return $tag;
		}
		if ( false !== strpos( $tag, 'type="module"' ) || false !== strpos( $tag, "type='module'" ) ) {
			return $tag;
		}
		return sprintf(
			'<script type="module" src="%s" id="trussline-app-js"></script>' . "\n",
			esc_url( $src )
		);
	}

	public function render_shortcode( $atts = array() ): string {
		$opts = $this->admin_settings->get_settings();
		$atts = shortcode_atts(
			array(
				'preset' => $opts['default_preset'],
				'title'  => '',
				'accent' => '',
			),
			$atts,
			'trussline_configurator'
		);

		wp_enqueue_style( 'trussline-app' );
		wp_enqueue_script( 'trussline-app' );

		if ( ! self::$config_localized ) {
			wp_localize_script(
				'trussline-app',
				'TrusslineWpConfig',
				array(
					'restUrl'       => esc_url_raw( rest_url( 'trussline/v1/leads' ) ),
					'nonce'         => wp_create_nonce( 'wp_rest' ),
					'defaultPreset' => sanitize_key( $opts['default_preset'] ),
					'defaultCrm'    => sanitize_key( $opts['crm_adapter'] ),
					'mode'          => 'wordpress',
				)
			);
			self::$config_localized = true;
		}

		self::$embed_counter++;
		$instance_id = 'trussline-embed-' . self::$embed_counter;

		return sprintf(
			'<div id="%s" class="trussline-embed-root" data-preset="%s" data-title="%s" data-accent="%s"></div>',
			esc_attr( $instance_id ),
			esc_attr( sanitize_key( $atts['preset'] ) ),
			esc_attr( sanitize_text_field( (string) $atts['title'] ) ),
			esc_attr( sanitize_hex_color( (string) $atts['accent'] ) ?: '' )
		);
	}
}
