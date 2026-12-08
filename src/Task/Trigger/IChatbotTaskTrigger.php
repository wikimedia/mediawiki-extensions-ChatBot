<?php

namespace ChatBot\Task\Trigger;

use MediaWiki\Message\Message;
use MWStake\MediaWiki\Component\FormEngine\IFormSpecification;

interface IChatbotTaskTrigger {

	/**
	 * @return Message
	 */
	public function getName(): Message;

	/**
	 * @return Message
	 */
	public function getDescription(): Message;

	/**
	 * @return bool
	 */
	public function allowContextPages(): bool;

	/**
	 * @return IFormSpecification|null
	 */
	public function getFormSpecification(): ?IFormSpecification;

	/**
	 * In case a trigger stores any of its data to the task, now is the time to parse it into a format
	 * that can be displayed on task page
	 * @param array $taskData
	 * @return string|null
	 */
	public function getValueMessage( array $taskData ): ?string;
}
