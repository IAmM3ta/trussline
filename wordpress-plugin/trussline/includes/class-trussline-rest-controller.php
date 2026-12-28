<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class Trussline_Rest_Controller {
	private Trussline_Lead_Scorer $scorer;
	private Trussline_Admin_Settings $settings;
	/** @var array<string, Trussline_Crm_Adapter_Interface> */
	private array $adapters = array();

	public function __construct(
		Trussline_Lead_Scorer $scorer,
		Trussline_Admin_Settings $settings,
		array $adapters
	) {
		$this->scorer   = $scorer;
		$this->settings = $settings;
		foreach ( $adapters as $adapter ) {
			if ( $adapter instanceof Trussline_Crm_Adapter_Interface ) {
				$this->adapters[ $adapter->get_id() ] = $adapter;
			}
		}
	}

	public function register_routes(): void {
		register_rest_route(
			'trussline/v1',
			'/leads',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'handle_submit_lead' ),
				'permission_callback' => array( $this, 'verify_nonce' ),
			)
		);
	}

	public function verify_nonce( WP_REST_Request $request ) {
		$nonce = $request->get_header( 'X-WP-Nonce' );
		if ( ! $nonce || ! wp_verify_nonce( $nonce, 'wp_rest' ) ) {
			return new WP_Error( 'trussline_invalid_nonce', 'Invalid or missing REST nonce.', array( 'status' => 403 ) );
		}
		return true;
	}

	public function handle_submit_lead( WP_REST_Request $request ): WP_REST_Response {
		$body = $request->get_json_params();
		$body = is_array( $body ) ? $body : array();

		$lead = array(
			'full_name'      => sanitize_text_field( (string) ( $body['fullName'] ?? '' ) ),
			'work_email'     => sanitize_email( (string) ( $body['workEmail'] ?? '' ) ),
			'company'        => sanitize_text_field( (string) ( $body['company'] ?? '' ) ),
			'phone'          => sanitize_text_field( (string) ( $body['phone'] ?? '' ) ),
			'timeline'       => sanitize_key( (string) ( $body['timeline'] ?? 'budgeting' ) ),
			'notes'          => sanitize_textarea_field( (string) ( $body['notes'] ?? '' ) ),
			'structure'      => sanitize_key( (string) ( $body['structure'] ?? 'canopy' ) ),
			'spec_code'      => sanitize_text_field( (string) ( $body['specCode'] ?? '' ) ),
			'budget_mid_usd' => absint( $body['budgetMidUsd'] ?? 0 ),
			'channel'        => sanitize_text_field( (string) ( $body['channel'] ?? 'Direct' ) ),
			'utm_source'     => sanitize_text_field( (string) ( $body['utmSource'] ?? 'direct' ) ),
			'utm_medium'     => sanitize_text_field( (string) ( $body['utmMedium'] ?? 'none' ) ),
			'utm_campaign'   => sanitize_text_field( (string) ( $body['utmCampaign'] ?? '(none)' ) ),
			'gclid'          => sanitize_text_field( (string) ( $body['gclid'] ?? '' ) ),
			'referrer'       => esc_url_raw( (string) ( $body['referrer'] ?? '' ) ),
		);

		if ( empty( $lead['full_name'] ) || ! is_email( $lead['work_email'] ) ) {
			return new WP_REST_Response(
				array(
					'ok'    => false,
					'error' => 'Valid fullName and workEmail are required.',
				),
				400
			);
		}

		$lead['score'] = $this->scorer->score( $lead );

		// Always use the admin-configured CRM adapter; ignore client-supplied adapter selection.
		$opts       = $this->settings->get_settings();
		$adapter_id = sanitize_key( (string) ( $opts['crm_adapter'] ?? 'hubspot' ) );
		$adapter    = $this->adapters[ $adapter_id ] ?? reset( $this->adapters );
		$dispatch   = $adapter->dispatch( $lead, $opts );

		$is_dry_run  = isset( $dispatch['mode'] ) && 'dry_run' === $dispatch['mode'];
		$dispatch_ok = $is_dry_run || ! empty( $dispatch['ok'] );

		if ( ! $dispatch_ok ) {
			return new WP_REST_Response(
				array(
					'ok'       => false,
					'error'    => (string) ( $dispatch['error'] ?? 'Upstream CRM rejected the lead payload.' ),
					'score'    => $lead['score'],
					'dispatch' => $dispatch,
				),
				502
			);
		}

		return new WP_REST_Response(
			array(
				'ok'       => true,
				'score'    => $lead['score'],
				'dispatch' => $dispatch,
			),
			201
		);
	}
}
