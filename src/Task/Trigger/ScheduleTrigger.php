<?php

namespace ChatBot\Task\Trigger;

use MediaWiki\Message\Message;
use MWStake\MediaWiki\Component\FormEngine\IFormSpecification;
use MWStake\MediaWiki\Component\FormEngine\StandaloneFormSpecification;

class ScheduleTrigger implements IChatbotTaskTrigger {

	/**
	 * @inheritDoc
	 */
	public function getName(): Message {
		return Message::newFromKey( 'chatbot-trigger-schedule' );
	}

	/**
	 * @inheritDoc
	 */
	public function getDescription(): Message {
		return Message::newFromKey( 'chatbot-trigger-schedule-desc' );
	}

	/**
	 * @inheritDoc
	 */
	public function allowContextPages(): bool {
		return true;
	}

	/**
	 * @inheritDoc
	 */
	public function getFormSpecification(): ?IFormSpecification {
		$formSpec = new StandaloneFormSpecification();
		$formSpec->setItems( [
			[
				'type' => 'dropdown',
				'name' => 'interval',
				'label' => Message::newFromKey( 'chatbot-trigger-schedule-field-interval' )->text(),
				'options' => [
					[
						'data' => 'hourly',
						'label' => Message::newFromKey( 'chatbot-trigger-schedule-field-interval-hourly' )->text()
					],
					[
						'data' => 'daily',
						'label' => Message::newFromKey( 'chatbot-trigger-schedule-field-interval-daily' )->text()
					],
					[
						'data' => 'weekly',
						'label' => Message::newFromKey( 'chatbot-trigger-schedule-field-interval-weekly' )->text()
					]
				],
				'widget_$overlay' => true,
			]
		] );

		return $formSpec;
	}

	public function getValueMessage( array $taskData ): ?string {
		$interval = $taskData['interval'] ?? 'hourly';

		// chatbot-trigger-schedule-field-interval-hourly
		// chatbot-trigger-schedule-field-interval-daily
		// chatbot-trigger-schedule-field-interval-weekly
		return Message::newFromKey( 'chatbot-trigger-schedule-field-interval-' . $interval )->text();
	}
}