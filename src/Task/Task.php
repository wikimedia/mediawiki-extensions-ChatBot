<?php

namespace ChatBot\Task;

use MediaWiki\Title\Title;

class Task implements \JsonSerializable {

	/**
	 * @param Title $title
	 * @param string $prompt
	 * @param string|null $trigger
	 * @param array $data
	 */
	public function __construct(
		private Title $title,
		private string $prompt,
		private ?string $trigger = null,
		private array $data = []
	) {
	}

	/**
	 * @return Title
	 */
	public function getTitle(): Title {
		return $this->title;
	}

	/**
	 * @return string
	 */
	public function getPrompt(): string {
		return $this->prompt;
	}

	/**
	 * @return string|null
	 */
	public function getTrigger(): ?string {
		return $this->trigger;
	}

	/**
	 * @return array
	 */
	public function getData(): array {
		return $this->data;
	}

	/**
	 * @return array
	 */
	public function jsonSerialize(): array {
		return [
			'id' => $this->title->getArticleID(),
			'name' => $this->title->getText(),
			'prompt' => $this->prompt,
			'trigger' => $this->trigger,
			'data' => $this->data,
		];
	}
}