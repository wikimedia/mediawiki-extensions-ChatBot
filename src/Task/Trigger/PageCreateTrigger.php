<?php

namespace ChatBot\Task\Trigger;

use MediaWiki\Message\Message;

class PageCreateTrigger extends WebHookTrigger {

	/**
	 * @return Message
	 */
	public function getName(): Message {
		return Message::newFromKey( 'chatbot-trigger-page-create' );
	}

	/**
	 * @return Message
	 */
	public function getDescription(): Message {
		return Message::newFromKey( 'chatbot-trigger-page-create-desc' );
	}
}
