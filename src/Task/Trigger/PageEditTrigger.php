<?php

namespace ChatBot\Task\Trigger;

use MediaWiki\Message\Message;

class PageEditTrigger extends WebHookTrigger {

	/**
	 * @return Message
	 */
	public function getName(): Message {
		return Message::newFromKey( 'chatbot-trigger-page-edit' );
	}

	/**
	 * @return Message
	 */
	public function getDescription(): Message {
		return Message::newFromKey( 'chatbot-trigger-page-edit-desc' );
	}
}
