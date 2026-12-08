<?php

namespace ChatBot\Rest;

use ChatBot\Task\TaskManager;
use ChatBot\Task\TriggerFactory;
use MediaWiki\Context\RequestContext;
use MediaWiki\Message\Message;
use MediaWiki\Permissions\PermissionManager;
use MediaWiki\Rest\HttpException;
use MediaWiki\Rest\SimpleHandler;

class ListTasksHandler extends SimpleHandler {

	public function __construct(
		private readonly PermissionManager $permissionManager,
		private readonly TaskManager $taskManager,
		private readonly TriggerFactory $triggerFactory
	) {
	}

	public function execute() {
		if ( !$this->permissionManager->userHasRight( RequestContext::getMain()->getUser(), 'wikiadmin' ) ) {
			throw new HttpException( Message::newFromKey( 'chatbot-error-not-allowed' )->text(), 403 );
		}

		$output = [];
		$tasks = $this->taskManager->getTasks();
		foreach ( $tasks as $task ) {
			$taskData = $task->jsonSerialize();
			$triggerKey = $task->getTrigger();
			if ( $triggerKey ) {
				$trigger = $this->triggerFactory->getTrigger( $task->getTrigger() );
				if ( $trigger ) {
					$taskData['triggerLabel'] = $trigger->getName()->text();
					$taskData['triggerDescription'] = $trigger->getDescription()->text();
					$taskData['triggerValue'] = $trigger->getValueMessage( $task->getData() );
				}
			}

			$output[] = $taskData;
		}
		return $this->getResponseFactory()->createJson( $output );
	}
}