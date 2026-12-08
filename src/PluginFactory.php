<?php

namespace ChatBot;

use Wikimedia\ObjectFactory\ObjectFactory;

class PluginFactory {

	/** @var array|null */
	private ?array $plugins = null;

	/**
	 * @param array $registry
	 * @param ObjectFactory $objectFactory
	 */
	public function __construct(
		private readonly array $registry,
		private readonly ObjectFactory $objectFactory
	) {
	}

	/**
	 * @param string $name
	 * @return IChatbotPlugin|null
	 */
	public function getPlugin( string $name ): ?IChatbotPlugin {
		$this->load();
		return $this->plugins[$name] ?? null;
	}

	/**
	 * @param string $interface
	 * @return array
	 */
	public function getPluginsOfType( string $interface ): array {
		$this->load();
		return array_filter(
			$this->plugins,
			fn( $plugin ) => $plugin instanceof $interface
		);
	}

	private function load(): void {
		if ( $this->plugins === null ) {
			$this->plugins = [];
			foreach ( $this->registry as $key => $pluginSpec ) {
				$plugin = $this->objectFactory->createObject( $pluginSpec );
				if ( !( $plugin instanceof IChatbotPlugin ) ) {
					throw new \InvalidArgumentException( "Plugin must implement " . IChatbotPlugin::class );
				}
				$this->plugins[$key] = $plugin;
			}
		}
	}
}
