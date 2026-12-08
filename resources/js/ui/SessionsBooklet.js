const SessionPage = function ( sessionId, cfg ) {
	SessionPage.parent.call( this, sessionId || '_new', {
		expanded: false,
		padded: false
	} );
	this.hasLabel = !!cfg.label;
	this.sessionId = sessionId;

	this.sessionLabel = cfg.label || mw.msg( 'chatbot-session-unknown-label' );
	if ( !sessionId ) {
		this.sessionLabel = mw.msg( 'chatbot-session-new-label' );
	}
};

OO.inheritClass( SessionPage, OO.ui.PageLayout );

// Single chatbot instance is re-attached to the page being shown
SessionPage.prototype.setupChat = function () {
	const chatbot = ext.chatbot.specialPageChatBot;
	if ( !chatbot ) {
		return;
	}
	chatbot.mount( this.$element[ 0 ] );
	chatbot.loadSession( this.sessionId || '' );
};

SessionPage.prototype.setupOutlineItem = function () {
	let label = this.sessionLabel;
	if ( this.hasLabel && label.length > 32 ) {
		label = label.substring( 0, 32 ) + '...';
		this.outlineItem.setTitle( this.sessionLabel );
	}
	this.outlineItem.setLabel( label );
};

ext.chatbot.ui.SessionsBooklet = function ( cfg ) {

	this.contextPage = cfg.contextPage;
	this.queryMode = cfg.queryMode;

	ext.chatbot.ui.SessionsBooklet.parent.call( this, Object.assign( {
		outlined: true
	}, cfg || {} ) );

	this.connect( this, {
		set: ( page ) => {
			if ( page ) {
				page.setupChat();
			}
			if ( !page || page.getName() === '_new' ) {
				this.emit( 'sessionSelected', null );
				return;
			}
			this.emit( 'sessionSelected', page.getName() );
		}
	} );

	const chatbot = ext.chatbot.specialPageChatBot;
	if ( chatbot ) {
		// Chat created a session on first message: replace "new" page with the real one
		chatbot.on( 'sessionAvailable', ( sessionId ) => {
			const current = this.getCurrentPage();
			if ( current && current.getName() === '_new' ) {
				this.load( sessionId );
			}
		} );
	}

	this.load( cfg.sessionId || null );
	this.$element.addClass( 'chatbot-sessions-booklet' );
};

OO.inheritClass( ext.chatbot.ui.SessionsBooklet, OO.ui.BookletLayout );

ext.chatbot.ui.SessionsBooklet.prototype.load = function( presetSessionId ) {
	ext.chatbot.util.session.list().then( ( sessions ) => {
		this.sessions = sessions;
		this.clearPages();
		const pages = [];
		for ( const sessionId in sessions ) {
			const page = new SessionPage( sessionId, { label: sessions[sessionId] } );
			pages.push( page );
		}
		this.emit( 'loaded', this.sessions );

		this.addPages( pages );
		if ( pages.length === 0 || !presetSessionId ) {
			this.newSession();
			return;
		}

		if ( presetSessionId && presetSessionId in this.sessions ) {
			this.setPage( presetSessionId );
		} else {
			this.setPage( pages[0].getName() );
		}
	}, ( err ) => {
		// TODO SET LOADING ERROR
		console.error( err );
	} );
};

ext.chatbot.ui.SessionsBooklet.prototype.newSession = function() {
	if ( this.getPage( '_new' ) ) {
		// There already is a new session open
		return;
	}
	const newSessionPage = new SessionPage( null, { label: null } );
	this.addPages( [ newSessionPage ], 0 );
	this.setPage( '_new' );
};

ext.chatbot.ui.SessionsBooklet.prototype.deleteSession = function() {
	const page = this.getCurrentPage();
	if ( !page || !page.sessionId ) {
		return;
	}

	OO.ui.confirm( mw.msg( 'chatbot-session-delete-prompt'),
		{
			actions: [
				{
					label: mw.msg( 'chatbot-ui-action-delete' ),
					flags: [ 'destructive' ],
					action: 'accept'
				},
				{
					label: mw.msg( 'chatbot-ui-action-cancel' ),
					action: 'cancel'
				}
			]
		} )
		.then( ( confirmed ) => {
			if ( confirmed ) {
				ext.chatbot.util.session.delete( page.sessionId ).then( ( a ) => {
					this.load();
				}, ( err ) => {
					mw.notify( mw.msg( 'chatbot-session-delete-error' ), { type: 'error' } );
				} );
			}
		} );
};
