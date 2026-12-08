<?php

namespace ChatBot\Rest;

use ChatBot\Task\TriggerFactory;
use MediaWiki\Context\RequestContext;
use MediaWiki\Message\Message;
use MediaWiki\Permissions\PermissionManager;
use MediaWiki\Rest\HttpException;
use MediaWiki\Rest\SimpleHandler;

class ListTaskTriggersHandler extends SimpleHandler {

	public function __construct(
		private readonly PermissionManager $permissionManager,
		private readonly TriggerFactory $triggerFactory
	) {
	}


	public function execute() {
		if ( !$this->permissionManager->userHasRight( RequestContext::getMain()->getUser(), 'wikiadmin' ) ) {
			throw new HttpException( Message::newFromKey( 'chatbot-error-not-allowed' )->text(), 403 );
		}

		$triggers = $this->triggerFactory->getAllTriggers();

		$triggerData = [];
		foreach ( $triggers as $key => $trigger ) {
			$triggerData[$key] = [
				'name' => $trigger->getName()->text(),
				'description' => $trigger->getDescription()->text(),
				'allowPageContext' => $trigger->allowContextPages(),
				'formSpec' => $trigger->getFormSpecification()?->getSerialized()
			];
		}

		return $this->getResponseFactory()->createJson( $triggerData );
	}

}