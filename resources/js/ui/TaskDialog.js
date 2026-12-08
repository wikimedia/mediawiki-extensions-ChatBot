ext.chatbot.ui.TaskDialog = function ( cfg ) {
	ext.chatbot.ui.TaskDialog.parent.call( this, Object.assign( { size: 'large' }, cfg || {} ) );
	this.task = cfg.task || null;
	console.log( this.task );
	this.triggers = cfg.triggers || {};
};

OO.inheritClass( ext.chatbot.ui.TaskDialog, OO.ui.ProcessDialog );

ext.chatbot.ui.TaskDialog.static.name = 'chatbotTaskDialog';
ext.chatbot.ui.TaskDialog.static.actions = [
	{
		action: 'save',
		label: OO.ui.deferMsg( 'chatbot-ui-action-save' ),
		flags: [ 'primary', 'progressive' ]
	},
	{
		label: OO.ui.deferMsg( 'chatbot-ui-action-cancel' ),
		flags: [ 'safe', 'close' ]
	}
];

ext.chatbot.ui.TaskDialog.prototype.getSetupProcess = function ( data ) {
	return ext.chatbot.ui.TaskDialog.parent.prototype.getSetupProcess.call( this, data ).next( () => {
		this.title.setLabel( this.task ?
			mw.msg( 'chatbot-ui-action-edit-task' ) : mw.msg( 'chatbot-ui-action-new-task' ) );
	} );
};

ext.chatbot.ui.TaskDialog.prototype.initialize = function () {
	ext.chatbot.ui.TaskDialog.parent.prototype.initialize.call( this );

	this.nameInput = new OO.ui.TextInputWidget( {
		value: this.task ? this.task.name : '',
		disabled: !!this.task,
		required: true
	} );
	this.triggerInput = new OO.ui.DropdownInputWidget( {
		options: [ { data: '', label: mw.msg( 'chatbot-task-trigger-none' ) } ].concat(
			Object.keys( this.triggers ).map( ( key ) => ( {
				data: key,
				label: this.triggers[ key ].name
			} ) )
		),
		value: ext.chatbot.ui.TaskPanel.static.getTriggerId( this.task )
	} );
	this.promptInput = new OO.ui.MultilineTextInputWidget( {
		value: this.task ? this.task.prompt : '',
		rows: 10,
		autosize: true,
		required: true
	} );
	this.contextPicker = new OOJSPlus.ui.widget.TitleMultiselectWidget( {
		placeholder: mw.msg( 'chatbot-ui-context-pages-placeholder' ),
		mustExist: true
	} );
	this.contextPicker.setValueFromData( ( this.task && this.task.data && this.task.data.pages || [] ).map(
		( page ) => ( { data: page, label: page.prefixed } )
	) );
	this.contextField = new OO.ui.FieldLayout( this.contextPicker, {
		label: mw.msg( 'chatbot-task-field-context-pages' ),
		align: 'top'
	} );

	this.triggerInputLayout = new OO.ui.FieldLayout( this.triggerInput, {
		label: mw.msg( 'chatbot-task-field-trigger' ),
		align: 'top'
	} );
	this.triggerFormCnt = new OO.ui.Widget( { classes: [ 'chatbot-task-trigger-form' ] } );
	this.triggerFormField = new OO.ui.FieldLayout( this.triggerFormCnt );
	this.triggerFormField.toggle( false );
	this.triggerInput.connect( this, { change: 'updateTriggerHelp' } );
	this.updateTriggerHelp();


	const fieldset = new OO.ui.FieldsetLayout();
	fieldset.addItems( [
		new OO.ui.FieldLayout( this.nameInput, {
			label: mw.msg( 'chatbot-task-field-name' ),
			align: 'top'
		} ),
		this.triggerInputLayout,
		this.contextField,
		this.triggerFormField,
		new OO.ui.FieldLayout( this.promptInput, {
			label: mw.msg( 'chatbot-task-field-prompt' ),
			align: 'top'
		} )
	] );

	this.content = new OO.ui.PanelLayout( { padded: true, expanded: false } );
	this.content.$element.append( fieldset.$element );
	this.$body.append( this.content.$element );
};

ext.chatbot.ui.TaskDialog.prototype.getBodyHeight = function () {
	return this.content.$element.outerHeight( true );
};

ext.chatbot.ui.TaskDialog.prototype.updateTriggerHelp = function () {
	const trigger = this.triggers[ this.triggerInput.getValue() ];
	this.triggerInputLayout.setNotices( trigger ? [ trigger.description ] : [] );
	this.contextField.toggle( !trigger || !!trigger.allowPageContext );
	this.setTriggerForm( trigger );
	this.updateSize();
};

ext.chatbot.ui.TaskDialog.prototype.setTriggerForm = function ( trigger ) {
	this.triggerForm = null;
	this.triggerFormCnt.$element.empty();
	this.triggerFormField.toggle( false );
	if ( !trigger || !trigger.formSpec ) {
		return;
	}

	const spec = JSON.parse( JSON.stringify( trigger.formSpec ) );
	// Let widgets in the form render their popups in the dialog overlay
	for ( const field of ( spec.definition && spec.definition.items ) || [] ) {
		if ( Object.prototype.hasOwnProperty.call( field, 'widget_$overlay' ) ) {
			field.widget_$overlay = this.$overlay; // eslint-disable-line camelcase
		}
	}
	const sameTrigger = this.task &&
		ext.chatbot.ui.TaskPanel.static.getTriggerId( this.task ) === this.triggerInput.getValue();
	const form = new mw.ext.forms.standalone.Form(
		Object.assign( spec, { data: ( sameTrigger && this.task.data ) || {} } )
	);
	form.connect( this, {
		renderComplete: function ( rendered ) {
			for ( const key in rendered.items.inputs || {} ) {
				rendered.items.inputs[ key ].connect( this, {
					change: 'updateSize',
					focus: 'updateSize',
					blur: 'updateSize'
				} );
			}
			this.updateSize();
		}
	} );
	form.render();
	this.triggerForm = form;
	this.triggerFormCnt.$element.append( form.$element );
	this.triggerFormField.toggle( true );
};

ext.chatbot.ui.TaskDialog.prototype.getTriggerFormValue = function () {
	const dfd = $.Deferred();
	if ( !this.triggerForm ) {
		return dfd.resolve( null ).promise();
	}
	this.triggerForm.connect( this, {
		dataSubmitted: ( data ) => dfd.resolve( data ),
		validationFailed: () => dfd.reject()
	} );
	this.triggerForm.submit();
	return dfd.promise();
};

ext.chatbot.ui.TaskDialog.prototype.getContextPages = function () {
	const prefixed = this.contextPicker.getValuesByKey( 'prefixed' );
	const ragIds = this.contextPicker.getValuesByKey( 'rag_id' );
	return prefixed.map( ( title, i ) => ( { rag_id: ragIds[ i ], prefixed: title } ) );
};

ext.chatbot.ui.TaskDialog.prototype.getActionProcess = function ( action ) {
	if ( action !== 'save' ) {
		return ext.chatbot.ui.TaskDialog.parent.prototype.getActionProcess.call( this, action );
	}
	return new OO.ui.Process( () => {
		const name = this.nameInput.getValue().trim();
		const prompt = this.promptInput.getValue();
		if ( !name || !prompt.trim() ) {
			return new OO.ui.Error( mw.msg( 'chatbot-task-save-invalid' ), { recoverable: true } );
		}
		const data = { name: name, prompt: prompt };
		if ( this.task ) {
			data.id = this.task.id;
		}

		const contextData = {};
		const trigger = this.triggerInput.getValue();
		if ( trigger ) {
			data.trigger = trigger;
		}
		const selectedTrigger = this.triggers[ trigger ];
		if ( !trigger || ( selectedTrigger && selectedTrigger.allowPageContext ) ) {
			contextData.pages = this.getContextPages();
		}
		data.data = contextData;

		this.pushPending();
		const deferred = $.Deferred();
		this.getTriggerFormValue().then( ( formData ) => {
			if ( formData ) {
				data.data = Object.assign( data.data || {}, formData );
			}
			return ext.chatbot.util.task.save( data );
		}, () => {
			this.popPending();
			deferred.reject( new OO.ui.Error(
				mw.msg( 'chatbot-task-save-invalid' ), { recoverable: true }
			) );
			return new Promise( () => {} );
		} ).then( ( saved ) => {
			this.popPending();
			this.close( { saved: saved } );
			deferred.resolve();
		}, ( err ) => {
			this.popPending();
			const message = err && err.result && err.result.message;
			deferred.reject( new OO.ui.Error(
				message || mw.msg( 'chatbot-task-save-error' ), { recoverable: true }
			) );
		} );
		return deferred.promise();
	} );
};
