<?php

namespace ChatBot\Content;

use MediaWiki\Content\WikitextContent;

class AiTaskContent extends WikitextContent {

	public const MODEL_ID = 'aitask';

	/**
	 * @param string $text
	 */
	public function __construct( $text ) {
		parent::__construct( $text );
		$this->model_id = self::MODEL_ID;
	}

}
