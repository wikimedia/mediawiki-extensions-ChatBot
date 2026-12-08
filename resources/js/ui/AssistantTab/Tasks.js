ext.chatbot.ui.Tasks = function( cfg ) {
	ext.chatbot.ui.Tasks.parent.call( this, 'chatbot-tasks', {
		toolbar: {
			actions: [
				new OOJSPlus.ui.toolbar.tool.ToolbarTool( {
					name: 'newTask',
					icon: 'add',
					displayBothIconAndLabel: true,
					title: mw.message( 'chatbot-ui-action-new-task' ).text(),
					flags: [ 'primary', 'progressive' ],
					callback: () => {
						this.openNewTaskDialog();
					}
				} ),
				new OOJSPlus.ui.toolbar.tool.ToolbarTool( {
					name: 'editTask',
					icon: 'edit',
					displayBothIconAndLabel: true,
					title: mw.message( 'chatbot-ui-action-edit-task' ).text(),
					callback: () => {
						this.editTaskDialog();
					}
				} ),
				new OOJSPlus.ui.toolbar.tool.ToolbarTool( {
					name: 'deleteTask',
					icon: 'trash',
					displayBothIconAndLabel: true,
					title: mw.message( 'chatbot-ui-action-delete-task' ).text(),
					flags: [ 'destructive' ],
					callback: () => {
						this.deleteTaskDialog();
					}
				} ),
				new OOJSPlus.ui.toolbar.tool.ToolbarTool( {
					name: 'startRun',
					icon: 'play',
					displayBothIconAndLabel: true,
					title: mw.message( 'chatbot-ui-action-run-task' ).text(),
					flags: [ 'progressive' ],
					callback: () => {
						this.startTaskRun();
					}
				} )
			]
		}
	} );
	this.toolbar.getTool( 'editTask' ).setDisabled( true );
	this.toolbar.getTool( 'deleteTask' ).setDisabled( true );
	this.toolbar.getTool( 'startRun' ).setDisabled( true );

	this.currentTask = null;

	this.tasksBooklet = new ext.chatbot.ui.TasksBooklet( {
		expanded: false,
		padded: false
	} );
	this.tasksBooklet.connect( this, {
		taskSelected: ( task ) => {
			this.toolbar.getTool( 'editTask' ).setDisabled( !task );
			this.toolbar.getTool( 'deleteTask' ).setDisabled( !task );
			this.toolbar.getTool( 'startRun' ).setDisabled( !task );
			this.currentTask = task;
		},
		loaded: ( tasks ) => {
			this.updateCount( tasks.length > 99 ? '99+' : tasks.length );
		}
	} );
	this.$element.append( this.tasksBooklet.$element );
};

OO.inheritClass( ext.chatbot.ui.Tasks, ext.chatbot.ui.AssistantTab );

ext.chatbot.ui.Tasks.prototype.getTabLabel = function () {
	return mw.msg( 'chatbot-ui-tab-tasks' );
};

ext.chatbot.ui.Tasks.prototype.openNewTaskDialog = function() {
	this.tasksBooklet.newTask();
};

ext.chatbot.ui.Tasks.prototype.editTaskDialog = function() {
	this.tasksBooklet.editTask();
};

ext.chatbot.ui.Tasks.prototype.deleteTaskDialog = function() {
	this.tasksBooklet.deleteTask();
};

ext.chatbot.ui.Tasks.prototype.startTaskRun = async function() {
	if ( !this.currentTask ) {
		return;
	}
	const id = this.currentTask.task.id;
	const contextPages = this.currentTask.task.data.pages || [];

	try {
		await ext.chatbot.util.task.manualTrigger( id, {
			prompt: this.currentTask.task.prompt || '(empty)',
			context: contextPages.map( ( page ) => page.rag_id ),
		} );
	} catch ( err ) {
		mw.log.error( err );
		mw.notify( mw.msg( 'chatbot-task-run-error' ), { type: 'error' } );
	}
	this.currentTask.loadRuns();
};