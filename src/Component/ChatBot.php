<?php

namespace ChatBot\Component;

use ChatBot\HookHandler\RegisterChatBotModule;
use ChatBot\Util\ConfigurationCheck;
use MediaWiki\Config\Config;
use MediaWiki\Context\IContextSource;
use MediaWiki\Html\TemplateParser;
use MediaWiki\Message\Message;
use MediaWiki\Title\Title;
use MWStake\MediaWiki\Component\CommonUserInterface\Component\Literal;

class ChatBot extends Literal {

	/**
	 * @param Config $config
	 */
	public function __construct( private Config $config ) {
		parent::__construct(
			'chatbot',
			$this->getTemplateHtml()
		);
	}

	/**
	 * @inheritDoc
	 */
	public function getRequiredRLModules(): array {
		return [
			RegisterChatBotModule::POPUP_MODULE_NAME,
			"ext.chatbot.attention.seeker"
		];
	}

	/**
	 * @inheritDoc
	 */
	public function shouldRender( IContextSource $context ): bool {
		$configurationCheck = new ConfigurationCheck();
		$serviceUrl = $configurationCheck->getServiceUrl( $context->getConfig() );
		if ( !$serviceUrl ) {
			return false;
		}
		// Module is only registered if the frontend bundle has been built
		if (
			!$context->getOutput()->getResourceLoader()->isModuleRegistered( RegisterChatBotModule::POPUP_MODULE_NAME )
		) {
			return false;
		}
		if ( !$context->getUser()->isAllowed( 'read' ) ) {
			return false;
		}

		$blacklistSpecialPages = [ 'Userlogin', 'WikiAssistant' ];
		foreach( $blacklistSpecialPages as $specialName ) {
			if ( $context->getTitle()->isSpecial( $specialName ) ) {
				return false;
			}
		}

		$context->getOutput()->addJsConfigVars( [
			"chatBotServiceUrl" => $serviceUrl,
		] );

		return true;
	}

	/**
	 * @return string
	 */
	private function getTemplateHtml(): string {
		$templateParser = new TemplateParser(
			dirname( dirname( __DIR__ ) ) . '/resources/templates'
		);

		$chatName = $this->config->get( 'ChatBotName' );

		return $templateParser->processTemplate( 'PopupChat', [
			'headline' => $chatName,
			'input_placeholder' => Message::newFromKey( 'chatbot-input-placeholder' )->text(),
			'send_button' => Message::newFromKey( 'chatbot-send-button-title' )->text(),
			'export_button' => Message::newFromKey( 'chatbot-export-button-title' )->text(),
			'resize_button' => Message::newFromKey( 'chatbot-resize-button-title' )->text(),
			'open_in_new_tab_button' => Message::newFromKey( 'chatbot-open-in-new-tab-button-title' )->text(),
			'maximize_button' => Message::newFromKey( 'chatbot-maximize-button-title' )->text(),
			'minimize_button' => Message::newFromKey( 'chatbot-minimize-button-title' )->text(),
			'close_button' => Message::newFromKey( 'chatbot-close-button-title' )->text(),
			'restore_session' => Message::newFromKey( 'chatbot-restore-session-text' )->text(),
			'chat_banner_message' => Message::newFromKey( 'chatbot-banner-label' )->parse(),
			'logo_link' => Title::newFromText( 'Chatbot-FAQ' )->getLocalURL(),
			'dismiss_error_button' => Message::newFromKey( 'chatbot-dismiss-error-button-title' )->text(),
			'mode_picker_title' => Message::newFromKey( 'chatbot-mode-picker-title' )->text(),
			'search_mode_label' => Message::newFromKey( 'chatbot-mode-search-label' )->text(),
			'agent_mode_label' => Message::newFromKey( 'chatbot-mode-agent-label' )->text(),
			'banner_help_button' => Message::newFromKey( 'chatbot-banner-help-button' )->text(),
			'banner_close_button' => Message::newFromKey( 'chatbot-banner-close-button' )->text(),
			'disclaimer_footer' => Message::newFromKey( 'chatbot-footer-disclaimer' )->parse(),
			'ai_disclaimer' => Message::newFromKey( 'chatbot-ai-disclaimer' )->text(),
		] );
	}
}
