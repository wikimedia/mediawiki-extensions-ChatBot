<?php

namespace ChatBot\HookHandler;

use MediaWiki\Hook\MediaWikiServicesHook;
use MediaWiki\Revision\SlotRoleRegistry;

class RegisterAiTaskSlotRole implements MediaWikiServicesHook {

	/**
	 * @inheritDoc
	 */
	public function onMediaWikiServices( $services ) {
		$services->addServiceManipulator(
			'SlotRoleRegistry',
			static function ( SlotRoleRegistry $slotRoleRegistry ): void {
				if ( $slotRoleRegistry->isDefinedRole( 'aitask-config' ) ) {
					return;
				}

				$slotRoleRegistry->defineRoleWithModel(
					'aitask-config',
					CONTENT_MODEL_JSON,
					[
						'display' => 'none'
					]
				);
			}
		);
	}
}
