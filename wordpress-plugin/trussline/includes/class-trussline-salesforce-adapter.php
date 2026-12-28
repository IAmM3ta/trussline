<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class Trussline_Salesforce_Adapter implements Trussline_Crm_Adapter_Interface {
	public function get_id(): string {
		return 'salesforce';
	}

	public function get_label(): string {
		return 'Salesforce REST Lead API';
	}

	public function build_payload( array $lead ): array {
		$name_parts = preg_split( '/\s+/', trim( (string) ( $lead['full_name'] ?? '' ) ) );
		$first_name = $name_parts[0] ?? 'Unknown';
		$last_name  = count( $name_parts ) > 1 ? implode( ' ', array_slice( $name_parts, 1 ) ) : '(Unspecified)';
		$tier       = (string) ( $lead['score']['tier'] ?? 'Nurture' );

		return array(
			'FirstName'                 => $first_name,
			'LastName'                  => $last_name,
			'Company'                   => (string) ( $lead['company'] ?? '' ),
			'Email'                     => strtolower( (string) ( $lead['work_email'] ?? '' ) ),
			'Phone'                     => (string) ( $lead['phone'] ?? '' ),
			'LeadSource'                => (string) ( $lead['channel'] ?? 'Direct' ),
			'Rating'                    => 'Hot' === $tier ? 'Hot' : ( 'Warm' === $tier ? 'Warm' : 'Cold' ),
			'Status'                    => 'Open - Not Contacted',
			'Description'               => (string) ( $lead['notes'] ?? '' ),
			'Trussline_Spec_Code__c'    => (string) ( $lead['spec_code'] ?? '' ),
			'Trussline_Structure__c'    => (string) ( $lead['structure'] ?? '' ),
			'Trussline_Estimate_Mid__c' => (int) ( $lead['budget_mid_usd'] ?? 0 ),
			'Trussline_Lead_Score__c'   => (int) ( $lead['score']['total'] ?? 0 ),
			'UTM_Source__c'             => (string) ( $lead['utm_source'] ?? 'direct' ),
			'UTM_Medium__c'             => (string) ( $lead['utm_medium'] ?? 'none' ),
			'UTM_Campaign__c'           => (string) ( $lead['utm_campaign'] ?? '(none)' ),
			'GCLID__c'                  => (string) ( $lead['gclid'] ?? '' ),
		);
	}

	public function dispatch( array $lead, array $settings ): array {
		$endpoint = esc_url_raw( (string) ( $settings['webhook_url'] ?? '' ) );
		$token    = (string) ( $settings['api_token'] ?? '' );
		$payload  = $this->build_payload( $lead );

		if ( empty( $endpoint ) ) {
			return array(
				'ok'         => true,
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

		$response = wp_safe_remote_post(
			$endpoint,
			array(
				'timeout' => 12,
				'headers' => $headers,
				'body'    => wp_json_encode( $payload ),
			)
		);

		if ( is_wp_error( $response ) ) {
			return array(
				'ok'          => false,
				'dispatched'  => false,
				'status_code' => 0,
				'error'       => $response->get_error_message(),
				'adapter'     => $this->get_id(),
				'payload'     => $payload,
			);
		}

		$status_code = (int) wp_remote_retrieve_response_code( $response );
		$is_2xx      = $status_code >= 200 && $status_code < 300;

		return array(
			'ok'          => $is_2xx,
			'dispatched'  => $is_2xx,
			'status_code' => $status_code,
			'error'       => $is_2xx ? '' : sprintf( 'Salesforce endpoint returned HTTP %d.', $status_code ),
			'adapter'     => $this->get_id(),
			'payload'     => $payload,
		);
	}
}
