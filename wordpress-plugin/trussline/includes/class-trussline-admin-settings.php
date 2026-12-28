<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class Trussline_Admin_Settings {
	public const OPTION_KEY = 'trussline_settings';

	public function register_hooks(): void {
		add_action( 'admin_menu', array( $this, 'add_settings_page' ) );
		add_action( 'admin_init', array( $this, 'register_settings' ) );
	}

	public function add_settings_page(): void {
		add_options_page(
			'Trussline 3D Configurator',
			'Trussline',
			'manage_options',
			'trussline-settings',
			array( $this, 'render_page' )
		);
	}

	public function register_settings(): void {
		register_setting(
			'trussline_settings_group',
			self::OPTION_KEY,
			array( $this, 'sanitize_settings' )
		);

		add_settings_section(
			'trussline_crm_section',
			'CRM Adapter & Webhook Routing',
			'__return_false',
			'trussline-settings'
		);

		add_settings_field( 'crm_adapter', 'Active CRM Adapter', array( $this, 'render_adapter_field' ), 'trussline-settings', 'trussline_crm_section' );
		add_settings_field( 'webhook_url', 'Endpoint / Webhook URL', array( $this, 'render_webhook_field' ), 'trussline-settings', 'trussline_crm_section' );
		add_settings_field( 'api_token', 'Bearer API Token', array( $this, 'render_token_field' ), 'trussline-settings', 'trussline_crm_section' );
		add_settings_field( 'default_preset', 'Default 3D Preset', array( $this, 'render_preset_field' ), 'trussline-settings', 'trussline_crm_section' );
	}

	public function sanitize_settings( $input ): array {
		$input = is_array( $input ) ? $input : array();
		$allowed_adapters = array( 'hubspot', 'salesforce', 'webhook' );
		$allowed_presets  = array( 'canopy', 'curtain-wall', 'pavilion' );

		$adapter = sanitize_key( $input['crm_adapter'] ?? 'hubspot' );
		$preset  = sanitize_key( $input['default_preset'] ?? 'canopy' );

		return array(
			'crm_adapter'    => in_array( $adapter, $allowed_adapters, true ) ? $adapter : 'hubspot',
			'webhook_url'    => esc_url_raw( $input['webhook_url'] ?? '' ),
			'api_token'      => sanitize_text_field( $input['api_token'] ?? '' ),
			'default_preset' => in_array( $preset, $allowed_presets, true ) ? $preset : 'canopy',
		);
	}

	public function get_settings(): array {
		$defaults = array(
			'crm_adapter'    => 'hubspot',
			'webhook_url'    => '',
			'api_token'      => '',
			'default_preset' => 'canopy',
		);
		return wp_parse_args( (array) get_option( self::OPTION_KEY, array() ), $defaults );
	}

	public function render_adapter_field(): void {
		$s = $this->get_settings();
		echo '<select name="' . esc_attr( self::OPTION_KEY ) . '[crm_adapter]">';
		foreach ( array( 'hubspot' => 'HubSpot v3', 'salesforce' => 'Salesforce REST', 'webhook' => 'Generic Webhook' ) as $k => $label ) {
			printf( '<option value="%s" %s>%s</option>', esc_attr( $k ), selected( $s['crm_adapter'], $k, false ), esc_html( $label ) );
		}
		echo '</select>';
	}

	public function render_webhook_field(): void {
		$s = $this->get_settings();
		printf(
			'<input type="url" class="regular-text" name="%s[webhook_url]" value="%s" placeholder="https://api.hubapi.com/crm/v3/objects/contacts" />',
			esc_attr( self::OPTION_KEY ),
			esc_attr( $s['webhook_url'] )
		);
	}

	public function render_token_field(): void {
		$s = $this->get_settings();
		printf(
			'<input type="password" class="regular-text" name="%s[api_token]" value="%s" autocomplete="off" />',
			esc_attr( self::OPTION_KEY ),
			esc_attr( $s['api_token'] )
		);
	}

	public function render_preset_field(): void {
		$s = $this->get_settings();
		echo '<select name="' . esc_attr( self::OPTION_KEY ) . '[default_preset]">';
		foreach ( array( 'canopy' => 'Cantilevered Canopy', 'curtain-wall' => 'Curtain-Wall Bay', 'pavilion' => 'Architectural Pavilion' ) as $k => $label ) {
			printf( '<option value="%s" %s>%s</option>', esc_attr( $k ), selected( $s['default_preset'], $k, false ), esc_html( $label ) );
		}
		echo '</select>';
	}

	public function render_page(): void {
		echo '<div class="wrap"><h1>Trussline 3D Configurator</h1>';
		echo '<p>Embed on any page or post with <code>[trussline_configurator preset="canopy" crm="hubspot"]</code>.</p>';
		echo '<form method="post" action="options.php">';
		settings_fields( 'trussline_settings_group' );
		do_settings_sections( 'trussline-settings' );
		submit_button();
		echo '</form></div>';
	}
}
