<?php

namespace ChatBot\Special;

use ChatBot\HookHandler\RegisterChatBotModule;
use ChatBot\Plugin\IChatbotTabProvider;
use ChatBot\PluginFactory;
use ChatBot\Util\ConfigurationCheck;
use MediaWiki\Extension\WikiRAG\ResourceIdGenerator;
use MediaWiki\Html\Html;
use MediaWiki\Html\TemplateParser;
use MediaWiki\Message\Message;
use MediaWiki\Permissions\PermissionManager;
use MediaWiki\Title\Title;
use MediaWiki\Title\TitleFactory;
use OOJSPlus\Special\OOJSSpecialPage;
use OOUI\MessageWidget;

class WikiAssistant extends OOJSSpecialPage {

	/**
	 */
	public function __construct(
		private readonly PluginFactory $pluginFactory,
		private readonly TitleFactory $titleFactory,
		private readonly PermissionManager $permissionManager
	) {
		parent::__construct( 'WikiAssistant' );

		$this->templateParser = new TemplateParser(
			dirname( __DIR__, 2 ) . '/resources/templates'
		);
	}

	protected function doExecute( $subPage ) {
		$session = $this->getRequest()->getText( 'session_id', null );
		$contextPage = $this->getRequest()->getText( 'page', null );
		$mode = $this->getRequest()->getText( 'mode', 'fast' );

		if ( $contextPage ) {
			$contextTitle = $this->titleFactory->newFromText( $contextPage );
			if ( $contextTitle ) {
				$contextPage = ( new ResourceIdGenerator() )->getIdBase( $contextTitle );
			}
		}

		$chatName = $this->getConfig()->get( 'ChatBotName' );
		$this->getOutput()->setPageTitle( $chatName );

		$configurationCheck = new ConfigurationCheck();
		$serviceUrl = $configurationCheck->getServiceUrl( $this->getConfig() );
		if ( !$serviceUrl ) {
			$this->error( 'chatbot-error-service-url-not-configured' );
			return;
		}

		$plugins = $this->pluginFactory->getPluginsOfType( IChatbotTabProvider::class );

		if (
			!$this->getOutput()->getResourceLoader()->isModuleRegistered( RegisterChatBotModule::SPECIAL_PAGE_MODULE_NAME )
		) {
			$this->error( 'chatbot-error-frontend-bundle-not-built' );
			return;
		}
		$modules = [ RegisterChatBotModule::SPECIAL_PAGE_MODULE_NAME, 'ext.chatbot.special' ];
		$tabModules = [];
		/** @var IChatbotTabProvider $plugin */
		foreach ( $plugins as $plugin ) {
			if ( !$plugin->tabAllowedFor( $this->getUser(), $this->permissionManager ) ) {
				continue;
			}
			$tabModules = array_merge( $tabModules, $plugin->getTabModules() );
		}
		$this->getOutput()->addModules( array_merge( $modules, $tabModules ) );

		$this->getOutput()->addJsConfigVars( [
			'chatBotServiceUrl' => $serviceUrl,
			'chatBotTabModules' => $tabModules,
			'chatBotIsAdmin' => $this->permissionManager->userHasRight( $this->getUser(), 'wikiadmin' )
		] );

		$this->getOutput()->addHTML(
			Html::rawElement(
				'div',
				[
					'id' => 'chatbot-cnt',
					'data-session' => $session,
					'data-context-page' => $contextPage,
					'data-mode' => $mode,
				]
			)
		);

		// Single chat instance, moved by the UI into the selected session page
		$this->getOutput()->addHTML(
			Html::rawElement(
				'div',
				[ 'id' => 'chatbot-holder', 'style' => 'display: none;' ],
				Html::rawElement( 'div', [
					'id' => 'chatbot-main',
					'data-mode' => $mode,
					'data-context-page' => $contextPage,
				], $this->renderChat( $chatName ) )
			)
		);
	}

	private function renderChat( string $chatName ): string {
		return $this->templateParser->processTemplate( 'StandaloneChat', [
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

	/**
	 * @return string
	 */
	public function getTemplateName() {
		return 'WikiAssistantLoader';
	}

	/**
	 * @param string $msg
	 * @return void
	 */
	private function error( string $msg ) {
		$this->getOutput()->enableOOUI();
		$this->getOutput()->addHTML(
			new MessageWidget( [
				'message' => $this->getContext()->msg( $msg )->text(),
				'type' => 'error',
			] )
		);
	}

}