<?php

use ChatBot\Model\ChatMessageFactory;
use ChatBot\PluginFactory;
use ChatBot\Task\TaskManager;
use ChatBot\Task\TriggerFactory;
use MediaWiki\Logger\LoggerFactory;
use MediaWiki\MediaWikiServices;
use MediaWiki\Registration\ExtensionRegistry;

return [
	'ChatMessageFactory' => static function ( MediaWikiServices $services ) {
		return new ChatMessageFactory();
	},
	'ChatBot.TokenUsage' => static function ( MediaWikiServices $services ) {
		return new \ChatBot\TokenUsage(
			wikiId: \MediaWiki\WikiMap\WikiMap::getCurrentWikiId(),
			config: $services->getMainConfig(),
			requestFactory: $services->getHttpRequestFactory(),
			tokenGenerator: $services->get( 'MWStake.TokenAuthenticator.Authenticator' )
		);
	},
	'ChatBot.PluginFactory' => static function ( MediaWikiServices $services ) {
		return new PluginFactory(
			registry: ExtensionRegistry::getInstance()->getAttribute( 'ChatBotAssistantPlugins' ),
			objectFactory: $services->getObjectFactory(),
		);
	},
	'ChatBot.TaskTriggerFactory' => static function ( MediaWikiServices $services ) {
		return new TriggerFactory(
			registry: ExtensionRegistry::getInstance()->getAttribute( 'ChatBotTaskTriggers' ),
			objectFactory: $services->getObjectFactory(),
		);
	},
	'ChatBot.TaskManager' => static function ( MediaWikiServices $services ) {
		return new TaskManager(
			$services->getWikiPageFactory(),
			$services->getDBLoadBalancer(),
			$services->getTitleFactory(),
			$services->getService( 'ChatBot.TaskTriggerFactory' ),
			$services->getRevisionLookup(),
			$services->getDeletePageFactory(),
			LoggerFactory::getInstance( 'ChatBot.Task' )
		);
	}
];
