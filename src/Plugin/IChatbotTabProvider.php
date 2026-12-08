<?php

namespace ChatBot\Plugin;

use ChatBot\IChatbotPlugin;
use MediaWiki\Permissions\PermissionManager;
use MediaWiki\User\UserIdentity;

interface IChatbotTabProvider extends IChatbotPlugin {

	/**
	 * Return RL modules that load additional tabs
	 * @return array
	 */
	public function getTabModules(): array;

	/**
	 * @param UserIdentity $user
	 * @param PermissionManager $permissionManager
	 * @return bool
	 */
	public function tabAllowedFor( UserIdentity $user, PermissionManager $permissionManager ): bool;
}
