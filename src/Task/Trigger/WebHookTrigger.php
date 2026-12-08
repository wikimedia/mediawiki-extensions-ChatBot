<?php

namespace ChatBot\Task\Trigger;

use MWStake\MediaWiki\Component\FormEngine\IFormSpecification;

abstract class WebHookTrigger implements IChatbotTaskTrigger {

	/**
	 * @return bool
	 */
	public function allowContextPages(): bool {
		return false;
	}

	/**
	 * @return IFormSpecification|null
	 */
	public function getFormSpecification(): ?IFormSpecification {
		return null;
	}

	/**
	 * @param array $taskData
	 * @return string|null
	 */
	public function getValueMessage( array $taskData ): ?string {
		return null;
	}
}
