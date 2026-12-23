<?php

namespace ChatBot\HookHandler;

use MediaWiki\Logger\LoggerFactory;
use MediaWiki\ResourceLoader\Hook\ResourceLoaderRegisterModulesHook;
use MediaWiki\ResourceLoader\ResourceLoader;

/**
 * The script of "ext.chatbot" is built from TypeScript sources (`npm run build`)
 * and is not part of the repository. Only register the module if the bundle
 * is available, so that environments without a build (e.g. CI) stay consistent.
 */
class RegisterChatBotModule implements ResourceLoaderRegisterModulesHook {

	public const POPUP_MODULE_NAME = 'ext.chatbot';
	public const SPECIAL_PAGE_MODULE_NAME = 'ext.chatbot.special.dist';
	private const BUNDLE_FILE = 'js/dist/hallowelt.chatbot.bundle.js';
	private const SPECIAL_PAGE_BUNDLE_FILE = 'js/dist/hallowelt.chatbot-special.bundle.js';

	/**
	 * @inheritDoc
	 */
	public function onResourceLoaderRegisterModules( ResourceLoader $rl ): void {
		$localBasePath = dirname( __DIR__, 2 ) . '/resources';
		if ( !is_file( $localBasePath . '/' . static::BUNDLE_FILE ) ) {
			LoggerFactory::getInstance( 'ChatBot' )->warning(
				'Module {module} not registered: bundle {file} not found. Run "npm run build".',
				[ 'module' => static::POPUP_MODULE_NAME, 'file' => $localBasePath . '/' . static::BUNDLE_FILE ]
			);
			return;
		}

		$rl->register( static::POPUP_MODULE_NAME, [
			'localBasePath' => $localBasePath,
			'remoteExtPath' => 'ChatBot/resources',
			'scripts' => [
				static::BUNDLE_FILE
			],
			'styles' => [
				'styles/chatBot.less'
			],
			'messages' => [
				'chatbot-greeting',
				'chatbot-api-error',
				'chatbot-api-load-error',
				'chatbot-api-stream-error',
				'chatbot-answer-processing',
				'chatbot-prompt-confirm-button-label',
				'chatbot-missing-config',
				'chatbot-api-references-not-found-error',
				'chatbot-reference-list-button',
				'chatbot-close-popup-info-label',
				'chatbot-close-popup-close-and-export-btn-label',
				'chatbot-close-popup-close-btn-label',
				'chatbot-close-popup-cancel-btn-label',
				'chatbot-export-popup-title',
				'chatbot-export-popup-export-button',
				'chatbot-export-popup-cancel-button',
				'chatbot-export-popup-format-label',
				'chatbot-close-popup-header',
				'chatbot-export-error',
				'chatbot-copy-to-clipboard',
				'chatbot-attachments-popup-header',
				'chatbot-reference-attachments',
				'chatbot-all-documents-popup-header',
				'chatbot-copy-button-title',
				'chatbot-restore-session-text',
				'chatbot-status-mode-side-by-side',
				'chatbot-status-mode-normal',
				'chatbot-status-mode-full-screen',
				'chatbot-size-popup-title',
				'chatbot-size-large-button-title',
				'chatbot-size-medium-button-title',
				'chatbot-size-small-button-title',
				'chatbot-restore-error',
				'chatbot-connection-error',
				'chatbot-connection-error-final',
				'chatbot-save-page-button-title',
				'chatbot-save-page-saved-label',
				'chatbot-save-page-resources-label',
				'chatbot-api-error-topic-api-label',
				'chatbot-external-error-token-limit-reached'
			],
			'dependencies' => [
				'mwstake.component.tokenAuthenticator',
				'ext.chatbot.util'
			]
		] );

		if ( !is_file( $localBasePath . '/' . static::SPECIAL_PAGE_BUNDLE_FILE ) ) {
			LoggerFactory::getInstance( 'ChatBot' )->warning(
				'Module {module} not registered: bundle {file} not found. Run "npm run build".',
				[
					'module' => static::SPECIAL_PAGE_MODULE_NAME,
					'file' => $localBasePath . '/' . static::SPECIAL_PAGE_BUNDLE_FILE
				]
			);
			return;
		}

		$rl->register( 'ext.chatbot.special.dist', [
			'localBasePath' => $localBasePath,
			'remoteExtPath' => 'ChatBot/resources',
			'scripts' => [
				static::SPECIAL_PAGE_BUNDLE_FILE
			]
		] );
	}
}
