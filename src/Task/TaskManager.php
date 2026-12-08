<?php

namespace ChatBot\Task;

use ChatBot\Content\AiTaskContent;
use ChatBot\Task\Trigger\IChatbotTaskTrigger;
use MediaWiki\CommentStore\CommentStoreComment;
use MediaWiki\Content\JsonContent;
use MediaWiki\Message\Message;
use MediaWiki\Page\DeletePageFactory;
use MediaWiki\Page\WikiPageFactory;
use MediaWiki\Permissions\Authority;
use MediaWiki\Revision\RevisionLookup;
use MediaWiki\Revision\SlotRecord;
use MediaWiki\Title\Title;
use MediaWiki\Title\TitleFactory;
use Psr\Log\LoggerInterface;
use Throwable;
use Wikimedia\Rdbms\ILoadBalancer;

/**
 * This class handles tasks stored on local pages
 * We may want to share tasks, and, for performance reasons, we may want a dedicated index
 */
class TaskManager {

	/**
	 * @param WikiPageFactory $wikiPageFactory
	 * @param ILoadBalancer $lb
	 * @param TitleFactory $titleFactory
	 * @param TriggerFactory $triggerFactory
	 * @param RevisionLookup $revisionLookup
	 * @param DeletePageFactory $deletePageFactory
	 * @param LoggerInterface $logger
	 */
	public function __construct(
		private readonly WikiPageFactory $wikiPageFactory,
		private readonly ILoadBalancer $lb,
		private readonly TitleFactory $titleFactory,
		private readonly TriggerFactory $triggerFactory,
		private readonly RevisionLookup $revisionLookup,
		private readonly DeletePageFactory $deletePageFactory,
		private readonly LoggerInterface $logger
	) {
	}

	/**
	 * @return Task[]
	 */
	public function getTasks(): array {
		$titles = $this->getTitles();
		$tasks = [];
		foreach ( $titles as $title ) {
			try {
				$tasks[] = $this->getTask( $title );
			} catch ( Throwable $e ) {
				$this->logger->error( "Failed to get task config for title {title}: {error}", [
					'title' => $title->getPrefixedText(),
					'error' => $e->getMessage()
				] );
				continue;
			}
		}

		return $tasks;
	}

	/**
	 * @param Title $title
	 * @return Task
	 * @throws \Exception
	 */
	public function getTask( Title $title ): Task {
		$rev = $this->revisionLookup->getRevisionByTitle( $title );
		$configContent = $rev?->getSlot( 'aitask-config' )
			->getContent();
		if ( ! ( $configContent instanceof JsonContent ) ) {
			throw new \Exception( "Content is not a JsonContent" );
		}
		$mainContent = $rev?->getSlot( SlotRecord::MAIN )->getContent();
		if ( !( $mainContent instanceof AiTaskContent ) ) {
			throw new \Exception( "Main content is not an AiTaskContent" );
		}
		$prompt = $mainContent->getText();
		if ( $prompt === '' ) {
			throw new \Exception( "Prompt is empty" );
		}
		$configStatus = $configContent->getData();
		if ( !$configStatus->isOK() ) {
			throw new \Exception( "Config content is not a valid JSON" );
		}
		$config = $configStatus->getValue();
		$trigger = $config->trigger ?? null;
		if ( $trigger ) {
			$this->verifyTrigger( $trigger );
		}
		unset( $config->trigger );

		return new Task( $title, $prompt, $trigger, (array)$config );
	}

	public function saveTask( Task $task, Authority $actor ): void {
		$title = $task->getTitle();
		$contentPrompt = new AiTaskContent( $task->getPrompt() );
		if ( $task->getTrigger() !== null ) {
			$this->verifyTrigger( $task->getTrigger() );
		}
		$contentConfig = new JsonContent( json_encode( array_merge( [
			'trigger' => $task->getTrigger(),
		], $task->getData() ), JSON_PRETTY_PRINT ) );

		$updater = $this->wikiPageFactory->newFromTitle( $title )->newPageUpdater( $actor );
		$updater->setContent( SlotRecord::MAIN, $contentPrompt );
		$updater->setContent( 'aitask-config', $contentConfig );
		$updater->saveRevision( CommentStoreComment::newUnsavedComment( '' ) );

		if ( !$updater->getStatus()->isOK() ) {
			$messages = $updater->getStatus()->getMessages();
			$errors = [];
			foreach ( $messages as $message ) {
				$errors[] = Message::newFromSpecifier( $message )->text();
			}
			$this->logger->error( "Failed to save task {title}: {errors}", [
				'title' => $title->getPrefixedText(),
				'errors' => implode( ', ', $errors ),
			] );
		}
	}

	/**
	 * @param Task $task
	 * @param Authority $actor
	 * @return void
	 */
	public function deleteTask( Task $task, Authority $actor ) {
		$this->deletePageFactory->newDeletePage(
			$task->getTitle()->toPageIdentity(), $actor
		)->deleteIfAllowed( '' );
	}

	/**
	 * @param string $name
	 * @return Title|null
	 */
	public function getTitleForTaskName( string $name ): ?Title {
		$title = $this->titleFactory->makeTitle( NS_MEDIAWIKI, $name );
		if ( $title->canExist() ) {
			return $title;
		}
		return null;
	}

	/**
	 * @param string $triggerKey
	 * @return void
	 */
	private function verifyTrigger( string $triggerKey ): void {
		if ( !( $this->triggerFactory->getTrigger( $triggerKey ) instanceof IChatbotTaskTrigger ) ) {
			throw new \InvalidArgumentException( "Trigger $triggerKey is not a valid trigger" );
		}
	}

	/**
	 * @return Title[]
	 */
	private function getTitles(): array {
		$db = $this->lb->getConnection( DB_REPLICA );
		$res = $db->newSelectQueryBuilder()
			->select( [ 'page_id', 'page_title', 'page_namespace' ] )
			->from( 'page' )
			->where( [ 'page_content_model' => 'aitask' ] )
			->caller( __METHOD__ )
			->fetchResultSet();

		$titles = [];
		foreach ( $res as $row ) {
			$titles[] = $this->titleFactory->newFromRow( $row );
		}
		return $titles;
	}
}