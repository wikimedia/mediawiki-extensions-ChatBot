ext.chatbot.ui.TasksBooklet = function ( cfg ) {
	ext.chatbot.ui.TasksBooklet.parent.call( this, Object.assign( {
		outlined: true
	}, cfg || {} ) );

	this.triggers = {};

	this.connect( this, {
		set: ( page ) => {
			this.emit( 'taskSelected', page || null );
		}
	} );

	this.windowManager = new OO.ui.WindowManager();
	$( document.body ).append( this.windowManager.$element );

	this.$element.addClass( 'chatbot-tasks-booklet' );
	this.load();
};

OO.inheritClass( ext.chatbot.ui.TasksBooklet, OO.ui.BookletLayout );

// `preset` may be a task object (matched by id, then by name) or a task id
ext.chatbot.ui.TasksBooklet.prototype.load = function ( preset ) {
	return Promise.all( [
		ext.chatbot.util.task.listTriggers(),
		ext.chatbot.util.task.list()
	] ).then( ( [ triggers, tasks ] ) => {
		this.triggers = triggers || {};
		this.tasks = tasks || [];
		this.clearPages();

		const pages = this.tasks.map( ( task ) => this.makePage( task ) );
		this.addPages( pages );
		this.emit( 'loaded', this.tasks );

		if ( pages.length === 0 ) {
			this.emit( 'taskSelected', null );
			return;
		}
		const presetObj = preset && typeof preset === 'object' ? preset : { id: preset };
		const match = this.tasks.find( ( task ) => ( presetObj.id && task.id === presetObj.id ) ||
			( presetObj.name && task.name === presetObj.name ) );
		this.setPage( match ? String( match.id ) : pages[ 0 ].getName() );
	}, ( err ) => {
		console.error( err );
		mw.notify( mw.msg( 'chatbot-task-load-error' ), { type: 'error' } );
	} );
};

ext.chatbot.ui.TasksBooklet.prototype.makePage = function ( task ) {
	return new ext.chatbot.ui.TaskPanel( task, { triggers: this.triggers } );
};

ext.chatbot.ui.TasksBooklet.prototype.openDialog = function ( task ) {
	const dialog = new ext.chatbot.ui.TaskDialog( { task: task, triggers: this.triggers } );
	this.windowManager.addWindows( [ dialog ] );
	this.windowManager.openWindow( dialog ).closed.then( ( data ) => {
		if ( data && data.saved ) {
			this.load( data.saved );
		}
	} );
};

ext.chatbot.ui.TasksBooklet.prototype.newTask = function () {
	this.openDialog( null )
};

ext.chatbot.ui.TasksBooklet.prototype.editTask = function () {
	const page = this.getCurrentPage();
	if ( page && page.task ) {
		this.openDialog( page.task );
	}
};

ext.chatbot.ui.TasksBooklet.prototype.deleteTask = function () {
	const page = this.getCurrentPage();
	if ( !page || !page.task ) {
		return;
	}

	OO.ui.confirm( mw.msg( 'chatbot-task-delete-prompt' ), {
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
	} ).then( ( confirmed ) => {
		if ( !confirmed ) {
			return;
		}
		ext.chatbot.util.task.delete( page.task.id ).then( () => {
			this.load();
		}, () => {
			mw.notify( mw.msg( 'chatbot-task-delete-error' ), { type: 'error' } );
		} );
	} );
};
