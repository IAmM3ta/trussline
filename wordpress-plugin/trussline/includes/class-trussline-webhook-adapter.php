<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class Trussline_Webhook_Adapter implements Trussline_Crm_Adapter_Interface {
	public function get_id(): string {
		return 'webhook';
	}

	public function get_label(): string {
		return 'Generic JSON Webhook';
	}

	public function build_payload( array $lead ): array {
		return array(
			'event'         => 'trussline.quote.submitted',
			'schemaVersion' => '1.0',
			'submittedAt'   => gmdate( 'c' ),
			'lead'          => $lead,
		);
	}

	public function dispatch( array $lead, array $settings ): array {
		$endpoint = esc_url_raw( (string) ( $settings['webhook_url'] ?? '' ) );
		$payload  = $this->build_payload( $lead );

		if ( empty( $endpoint ) ) {
			return array(
				'dispatched' => false,
				'mode'       => 'dry_run',
				'adapter'    => $this->get_id(),
				'payload'    => $payload,
			);
		}

		$response = wp_remote_post(
			$endpoint,
			array(
				'timeout' => 12,
				'headers' => array( 'Content-Type' => 'application/json' ),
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
