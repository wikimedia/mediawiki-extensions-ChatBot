<?php

namespace ChatBot\Rest;

use ChatBot\Task\Task;
use ChatBot\Task\TaskManager;
use MediaWiki\Context\RequestContext;
use MediaWiki\Message\Message;
use MediaWiki\Permissions\PermissionManager;
use MediaWiki\Rest\HttpException;
use MediaWiki\Rest\SimpleHandler;
use MediaWiki\Title\TitleFactory;
use Wikimedia\ParamValidator\ParamValidator;

class TaskSaveHandler extends SimpleHandler {

	/**
	 * @param PermissionManager $permissionManager
	 * @param TitleFactory $titleFactory
	 * @param TaskManager $taskManager
	 */
	public function __construct(
		private readonly PermissionManager $permissionManager,
		private readonly TitleFactory $titleFactory,
		private readonly TaskManager $taskManager
	) {}

	/**
	 * @return void
	 * @throws HttpException
	 */
	public function execute() {
		if ( !$this->permissionManager->userHasRight( RequestContext::getMain()->getUser(), 'wikiadmin' ) ) {
			throw new HttpException( Message::newFromKey( 'chatbot-error-not-allowed' )->text(), 403 );
		}
		$params = $this->getValidatedBody();

		$id = $params['id'] ?? null;
		if ( $id ) {
			$title = $this->titleFactory->newFromID( $id );
		} else {
			$title = $this->taskManager->getTitleForTaskName( $params['name'] );
		}

		if ( !$title ) {
			throw new HttpException( Message::newFromKey( 'chatbot-task-not-found-invalid' )->text(), 404 );
		}
		if ( $title->exists() ) {
			// Try to retrieve task for existing title, if it doesn't throw, task is valid
			$this->taskManager->getTask( $title );
		}
		$task = new Task(
			$title,
			$params['prompt'],
			$params['trigger'] ?? null,
			$params['data'] ?? []
		);
		$this->taskManager->saveTask( $task, RequestContext::getMain()->getAuthority() );

		return $this->getResponseFactory()->createJson( $task->jsonSerialize() );
	}

	/**
	 * @return array[]
	 */
	public function getBodyParamSettings(): array {
		return [
			'id' => [
				static::PARAM_SOURCE => 'body',
				ParamValidator::PARAM_TYPE => 'integer',
				ParamValidator::PARAM_REQUIRED => false,
			],
			'name' => [
				static::PARAM_SOURCE => 'body',
				ParamValidator::PARAM_TYPE => 'string',
				ParamValidator::PARAM_REQUIRED => true,
			],
			'prompt' => [
				static::PARAM_SOURCE => 'body',
				ParamValidator::PARAM_TYPE => 'string',
				ParamValidator::PARAM_REQUIRED => true,
			],
			'trigger' => [
				static::PARAM_SOURCE => 'body',
				ParamValidator::PARAM_TYPE => 'string',
				ParamValidator::PARAM_REQUIRED => false,
			],
			'data' => [
				static::PARAM_SOURCE => 'body',
				ParamValidator::PARAM_TYPE => 'array',
				ParamValidator::PARAM_REQUIRED => false,
			]
		];
	}
}