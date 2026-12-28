<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class Trussline_HubSpot_Adapter implements Trussline_Crm_Adapter_Interface {
	public function get_id(): string {
		return 'hubspot';
	}

	public function get_label(): string {
		return 'HubSpot v3 Contacts API';
	}

	public function build_payload( array $lead ): array {
		$name_parts = preg_split( '/\s+/', trim( (string) ( $lead['full_name'] ?? '' ) ) );
		$first_name = $name_parts[0] ?? 'Unknown';
		$last_name  = count( $name_parts ) > 1 ? implode( ' ', array_slice( $name_parts, 1 ) ) : '(Unspecified)';
		$tier       = (string) ( $lead['score']['tier'] ?? 'Nurture' );

		return array(
			'properties' => array(
				'email'                      => strtolower( (string) ( $lead['work_email'] ?? '' ) ),
				'firstname'                  => $first_name,
				'lastname'                   => $last_name,
				'company'                    => (string) ( $lead['company'] ?? '' ),
				'phone'                      => (string) ( $lead['phone'] ?? '' ),
				'lifecyclestage'             => 'Hot' === $tier ? 'salesqualifiedlead' : 'marketingqualifiedlead',
				'hs_lead_status'             => 'Hot' === $tier ? 'IN_PROGRESS' : 'NEW',
				'trussline_spec_code'        => (string) ( $lead['spec_code'] ?? '' ),
				'trussline_structure'        => (string) ( $lead['structure'] ?? '' ),
				'trussline_estimate_mid_usd' => (int) ( $lead['budget_mid_usd'] ?? 0 ),
				'trussline_lead_score'       => (int) ( $lead['score']['total'] ?? 0 ),
				'trussline_lead_tier'        => $tier,
				'utm_source'                 => (string) ( $lead['utm_source'] ?? 'direct' ),
				'utm_medium'                 => (string) ( $lead['utm_medium'] ?? 'none' ),
				'utm_campaign'               => (string) ( $lead['utm_campaign'] ?? '(none)' ),
				'gclid'                      => (string) ( $lead['gclid'] ?? '' ),
				'project_notes'              => (string) ( $lead['notes'] ?? '' ),
			),
		);
	}

	public function dispatch( array $lead, array $settings ): array {
		$endpoint = ! empty( $settings['webhook_url'] )
			? esc_url_raw( $settings['webhook_url'] )
			: 'https://api.hubapi.com/crm/v3/objects/contacts';
		$token    = (string) ( $settings['api_token'] ?? '' );
		$payload  = $this->build_payload( $lead );

		if ( empty( $token ) && empty( $settings['webhook_url'] ) ) {
			return array(
				'dispatched' => false,
				'mode'       => 'dry_run',
				'adapter'    => $this->get_id(),
				'payload'    => $payload,
			);
		}

		$headers = array( 'Content-Type' => 'application/json' );
		if ( ! empty( $token ) ) {
			$headers['Authorization'] = 'Bearer ' . $token;
		}

		$response = wp_remote_post(
			$endpoint,
			array(
				'timeout' => 12,
				'headers' => $headers,
				'body'    => wp_json_encode( $payload ),
			)
		);

		return array(
			'dispatched'  => ! is_wp_error( $response ),
			'status_code' => is_wp_error( $response ) ? 0 : (int) wp_remote_retrieve_response_code( $response ),
			'adapter'     => $this->get_id(),
			'payload'     => $payload,
		);
	}
}
