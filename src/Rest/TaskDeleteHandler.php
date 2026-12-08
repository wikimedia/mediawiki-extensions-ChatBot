<?php

namespace ChatBot\Rest;

use ChatBot\Task\TaskManager;
use MediaWiki\Context\RequestContext;
use MediaWiki\Message\Message;
use MediaWiki\Permissions\PermissionManager;
use MediaWiki\Rest\HttpException;
use MediaWiki\Rest\SimpleHandler;
use MediaWiki\Title\TitleFactory;
use Wikimedia\ParamValidator\ParamValidator;

class TaskDeleteHandler extends SimpleHandler {

	/**
	 * @param PermissionManager $permissionManager
	 * @param TitleFactory $titleFactory
	 * @param TaskManager $taskManager
	 */
	public function __construct(
		private readonly PermissionManager $permissionManager,
		private readonly TitleFactory $titleFactory,
		private readonly TaskManager $taskManager
	) {
	}

	public function execute() {
		if ( !$this->permissionManager->userHasRight( RequestContext::getMain()->getUser(), 'wikiadmin' ) ) {
			throw new HttpException( Message::newFromKey( 'chatbot-error-not-allowed' )->text(), 403 );
		}
		$params = $this->getValidatedParams();
		$title = $this->titleFactory->newFromID( $params['id'] );
		if ( !$title ) {
			throw new HttpException( Message::newFromKey( 'chatbot-task-not-found-invalid' )->text(), 404 );
		}
		$task = $this->taskManager->getTask( $title );
		$this->taskManager->deleteTask( $task, RequestContext::getMain()->getAuthority() );

		return $this->getResponseFactory()->createJson( [ 'success' => true ] );
	}

	/**
	 * @return array[]
	 */
	public function getParamSettings() {
		return [
			'id' => [
				static::PARAM_SOURCE => 'path',
				ParamValidator::PARAM_REQUIRED => true,
				ParamValidator::PARAM_TYPE => 'integer',
			]
		];
	}

	public function getBodyParamSettings(): array {
		return [];
	}
}