<?php

namespace ChatBot\Util;

use MediaWiki\Config\Config;

class ConfigurationCheck {

	/**
	 * @param Config $config
	 * @return string
	 */
	public function getServiceUrl( Config $config ): string {
		return $config->get( 'ChatBotService' )['url'] ?? '';
	}

	/**
	 * @param Config $config
	 * @return bool
	 */
	public function isConfigured( Config $config ): bool {
		return (bool)$this->getServiceUrl( $config );
	}
}