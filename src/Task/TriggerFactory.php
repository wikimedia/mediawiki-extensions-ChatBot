<?php

namespace ChatBot\Task;

use ChatBot\Task\Trigger\IChatbotTaskTrigger;
use Wikimedia\ObjectFactory\ObjectFactory;

class TriggerFactory {

	/** @var array|null */
	private ?array $triggers = null;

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
	 * @return IChatbotTaskTrigger|null
	 */
	public function getTrigger( string $name ): ?IChatbotTaskTrigger {
		$this->load();
		return $this->triggers[$name] ?? throw new \InvalidArgumentException( "No trigger with name $name" );
	}

	/**
	 * @return IChatbotTaskTrigger[]
	 */
	public function getAllTriggers(): array {
		$this->load();
		return $this->triggers;
	}

	/**
	 * @return void
	 */
	private function load(): void {
		if ( $this->triggers === null ) {
			$this->triggers = [];
			foreach ( $this->registry as $key => $triggerSpec ) {
				$this->triggers[$key] = $this->objectFactory->createObject( $triggerSpec );
				if ( !$this->triggers[$key] instanceof IChatbotTaskTrigger ) {
					throw new \InvalidArgumentException( "Trigger must implement " . IChatbotTaskTrigger::class );
				}
			}
		}
	}
}