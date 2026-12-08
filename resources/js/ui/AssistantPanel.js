ext.chatbot.ui.AssistantPanel = function ( cfg ) {
	ext.chatbot.ui.AssistantPanel.parent.call( this, {
		expanded: false,
		padded: false,
		framed: false
	} );

	this.sessionId = cfg.sessionId;
	this.contextPage = cfg.contextPage;
	this.queryMode = cfg.queryMode;

	this.isAdmin = mw.config.get( 'chatBotIsAdmin' ) || false;

	this.chatsTab = new ext.chatbot.ui.Chats( {
		sessionId: this.sessionId,
		contextPage: this.contextPage,
		queryMode: this.queryMode
	} );
	this.panels = [ this.chatsTab ];

	if ( this.isAdmin ) {
		this.tasksPanel = new ext.chatbot.ui.Tasks();
		this.panels.push( this.tasksPanel );
	}

	mw.hook( 'chatbot.registerTabPanels' ).fire( this );

	console.log( this.panels );
	this.addTabPanels( this.panels );
	this.connect( this, {
		set: ( tabPanel ) => {
			tabPanel.onSelected();
		}
	} );
};

OO.inheritClass( ext.chatbot.ui.AssistantPanel, OO.ui.IndexLayout );