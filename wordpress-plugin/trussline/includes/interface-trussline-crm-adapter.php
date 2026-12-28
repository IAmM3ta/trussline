<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

interface Trussline_Crm_Adapter_Interface {
	public function get_id(): string;
	public function get_label(): string;
	public function build_payload( array $lead ): array;
	public function dispatch( array $lead, array $settings ): array;
}
