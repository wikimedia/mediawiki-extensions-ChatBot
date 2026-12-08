<?php

namespace ChatBot\Content;

use MediaWiki\Content\WikitextContentHandler;

class AiTaskContentHandler extends WikitextContentHandler {

	/**
	 * @inheritDoc
	 */
	protected function getContentClass() {
		return AiTaskContent::class;
	}
}
