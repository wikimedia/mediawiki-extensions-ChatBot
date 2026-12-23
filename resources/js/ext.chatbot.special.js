$( async () => {
	const $chatbot = $( '#chatbot-cnt' );
	if ( !$chatbot.length ) {
		return;
	}
	// Plugin tab modules must be loaded before the panel fires chatbot.registerTabPanels
	try {
		await mw.loader.using( mw.config.get( 'chatBotTabModules' ) || [] );
	} catch ( e ) {
		mw.log.error( e );
	}
	$( '#oojsplus-skeleton-cnt' ).remove();

	const chatbot = ext.chatbot.specialPageChatBot;
	const contextPage = $chatbot[0].dataset.contextPage || null;
	let sessionId = $chatbot[0].dataset.session || null;
	if ( !sessionId && !contextPage && chatbot ) {
		sessionId = chatbot.getRunningSession();
	}

	const panel = new ext.chatbot.ui.AssistantPanel( {
		sessionId: sessionId,
		contextPage: contextPage,
		queryMode: $chatbot[0].dataset.mode || null
	} );
	$chatbot.html( panel.$element );

	const $contextPicker = $( '#chatContextPicker' );
	if ( chatbot && $contextPicker.length ) {
		const contextPicker = new OOJSPlus.ui.widget.TitleMultiselectWidget( {
			placeholder: mw.msg( 'chatbot-ui-context-pages-placeholder' ),
			mustExist: true
		} );
		contextPicker.connect( contextPicker, {
			change: () => chatbot.setContextPages( contextPicker.getValuesByKey( 'rag_id' ) )
		} );
		contextPicker.setValueFromData( [
			{ data: { rag_id: $chatbot[0].dataset.contextPage, prefixed: 'Hauptseite' }, label: 'Hauptseite' }
		] );

		$contextPicker.append( contextPicker.$element );
	}
} );