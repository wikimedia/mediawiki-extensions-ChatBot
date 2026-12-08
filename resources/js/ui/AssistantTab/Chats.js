ext.chatbot.ui.Chats = function( cfg ) {
	this.sessionId = cfg.sessionId;
	this.contextPage = cfg.contextPage;
	this.queryMode = cfg.queryMode;

	ext.chatbot.ui.Chats.parent.call( this, 'chatbot-chats', {
		toolbar: {
			actions: [
				new OOJSPlus.ui.toolbar.tool.ToolbarTool( {
					name: 'newChat',
					icon: 'add',
					displayBothIconAndLabel: true,
					title: mw.message( 'chatbot-ui-action-new-chat' ).text(),
					flags: [ 'primary', 'progressive' ],
					callback: () => {
						this.initNewChat();
					}
				} ),
				new OOJSPlus.ui.toolbar.tool.ToolbarTool( {
					name: 'deleteChat',
					icon: 'trash',
					displayBothIconAndLabel: true,
					title: mw.message( 'chatbot-ui-action-delete-chat' ).text(),
					flags: [ 'destructive' ],
					callback: () => {
						this.deleteSelectedChat();
					}
				} )
			]
		}
	} );
	this.toolbar.getTool( 'deleteChat' ).setDisabled( true );

	this.sessionsBooklet = new ext.chatbot.ui.SessionsBooklet( {
		expanded: false,
		padded: false,
		sessionId: this.sessionId,
		contextPage: this.contextPage,
		queryMode: this.queryMode
	} );
	this.sessionsBooklet.connect( this, {
		sessionSelected: ( session ) => {
			this.toolbar.getTool( 'deleteChat' ).setDisabled( !session );
		},
		loaded: ( sessions ) => {
			let count = Object.keys( sessions ).length;
			if ( count > 99 ) {
				count = '99+';
			}
			this.updateCount( count );
		}
	} );
	this.$element.append( this.sessionsBooklet.$element );
};

OO.inheritClass( ext.chatbot.ui.Chats, ext.chatbot.ui.AssistantTab );

ext.chatbot.ui.Chats.prototype.getTabLabel = function () {
	return mw.msg( 'chatbot-ui-tab-chats' );
};

ext.chatbot.ui.Chats.prototype.initNewChat = function() {
	this.sessionsBooklet.newSession();
};

ext.chatbot.ui.Chats.prototype.deleteSelectedChat = function() {
	this.sessionsBooklet.deleteSession();
};