ext.chatbot.ui.TaskPanel = function ( task, cfg ) {
	cfg = cfg || {};
	this.task = task;
	this.triggers = cfg.triggers || {};

	ext.chatbot.ui.TaskPanel.parent.call( this, String( task.id ), {
		expanded: false,
		padded: true
	} );

	const triggerId = ext.chatbot.ui.TaskPanel.static.getTriggerId( task );
	const trigger = this.triggers[ triggerId ];

	const triggerValue = this.task.triggerValue || '';
	this.fieldset = new OO.ui.FieldsetLayout( { label: task.name } );
	this.fieldset.addItems( [
		new OO.ui.FieldLayout(
			new OO.ui.LabelWidget( {
				label: ( trigger ? trigger.name : mw.msg( 'chatbot-task-trigger-none' ) ) +
					( triggerValue ? ` (${ triggerValue })` : '' ),
			} ),
			{
				label: mw.msg( 'chatbot-task-field-trigger' ),
				align: 'left',
				help: trigger && trigger.description,
				helpInline: true
			}
		),
		new OO.ui.FieldLayout(
			new OO.ui.LabelWidget( {
				label: new OO.ui.HtmlSnippet( ext.chatbot.util.parseMarkdown( task.prompt ) ),
				classes: [ 'chatbot-task-prompt' ]
			} ),
			{
				label: mw.msg( 'chatbot-task-field-prompt' ),
				align: 'top'
			}
		)
	] );

	const pages = ( task.data && task.data.pages ) || [];
	if ( pages.length ) {
		const $pages = $( '<span>' );
		pages.forEach( ( page, i ) => {
			const title = mw.Title.newFromText( page.prefixed );
			if ( i > 0 ) {
				$pages.append( document.createTextNode( ', ' ) );
			}
			$pages.append( title ?
				$( '<a>' ).attr( 'href', title.getUrl() ).text( title.getPrefixedText() ) :
				document.createTextNode( page.prefixed ) );
		} );
		this.fieldset.addItems( [
			new OO.ui.FieldLayout(
				new OO.ui.LabelWidget( { label: $pages } ),
				{ label: mw.msg( 'chatbot-task-run-for-pages' ), align: 'top' }
			)
		] );
	}

	this.runsFieldset = new OO.ui.FieldsetLayout( { label: mw.msg( 'chatbot-task-runs-label' ) } );
	this.$runs = $( '<div>' ).addClass( 'chatbot-task-runs' );
	this.reloadRunsButton = new OO.ui.ButtonWidget( {
		label: mw.msg( 'chatbot-task-reload-runs' ),
		flags: [ 'primary', 'progressive' ],
		icon: 'reload',
		framed: false
	} );
	this.reloadRunsButton.connect( this, {
		click: 'loadRuns'
	} );
	this.runsFieldset.$group.append( this.reloadRunsButton.$element, this.$runs );

	this.$element.addClass( 'chatbot-task-panel' ).append(
		this.fieldset.$element, this.runsFieldset.$element
	);
	this.loadRuns();
};

OO.inheritClass( ext.chatbot.ui.TaskPanel, OO.ui.PageLayout );

// The backend may return the trigger as a plain id or as the config object `{ trigger: id }`
ext.chatbot.ui.TaskPanel.static.getTriggerId = function ( task ) {
	if ( !task || !task.trigger ) {
		return '';
	}
	return typeof task.trigger === 'object' ? ( task.trigger.trigger || '' ) : task.trigger;
};

ext.chatbot.ui.TaskPanel.prototype.loadRuns = function () {
	this.reloadRunsButton.setDisabled( true );
	this.$runs.text( mw.msg( 'chatbot-task-runs-loading' ) );
	ext.chatbot.util.task.getRuns( this.task.id ).then( ( runs ) => {
		this.renderRuns( Array.isArray( runs ) ? runs : ( runs && runs.runs ) || [] );
		this.reloadRunsButton.setDisabled( false );
	}, () => {
		this.reloadRunsButton.setDisabled( false );
		this.$runs.text( mw.msg( 'chatbot-task-runs-error' ) );
	} );
};

ext.chatbot.ui.TaskPanel.prototype.renderRuns = function ( runs ) {
	this.$runs.empty();
	if ( !runs.length ) {
		this.$runs.text( mw.msg( 'chatbot-task-runs-empty' ) );
		return;
	}
	runs.sort( ( a, b ) => new Date( b.started_at ) - new Date( a.started_at ) );
	runs.forEach( ( run ) => {
		const status = run.status || 'unknown';
		const date = new Date( run.started_at );
		const $run = $( '<div>' ).addClass( 'chatbot-task-run chatbot-task-run-' + status );
		$run.append( $( '<div>' ).addClass( 'chatbot-task-run-header' ).append(
			$( '<span>' ).addClass( 'chatbot-task-run-status' ).text( status ),
			$( '<span>' ).addClass( 'chatbot-task-run-date' ).text(
				isNaN( date ) ? run.started_at : date.toLocaleString()
			)
		) );
		if ( run.error_message ) {
			$run.append( $( '<div>' ).addClass( 'chatbot-task-run-error' ).text( run.error_message ) );
		}
		if ( run.findings && run.findings.length ) {
			const $findings = $( '<ul>' ).addClass( 'chatbot-task-run-findings' );
			run.findings.forEach( ( finding ) => {
				$findings.append( $( '<li>' ).text(
					typeof finding === 'string' ? finding : finding.message || JSON.stringify( finding )
				) );
			} );
			$run.append( $findings );
		}
		this.$runs.append( $run );
	} );
};

ext.chatbot.ui.TaskPanel.prototype.setupOutlineItem = function () {
	this.outlineItem.setLabel( this.task.name );
};
