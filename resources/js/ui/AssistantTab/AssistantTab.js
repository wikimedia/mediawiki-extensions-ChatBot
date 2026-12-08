ext.chatbot.ui.AssistantTab = function( name, cfg ) {
	ext.chatbot.ui.AssistantTab.parent.call( this, name, Object.assign( {
		expanded: false,
		padded: false
	}, cfg) );

	this.initToolbar( cfg.toolbar || {} );
};

OO.inheritClass( ext.chatbot.ui.AssistantTab, OO.ui.TabPanelLayout );

ext.chatbot.ui.AssistantTab.prototype.initToolbar = function( cfg ) {
	this.toolbar = new OOJSPlus.ui.toolbar.ManagerToolbar( {
		saveable: cfg.saveable || false,
		sticky: cfg.sticky || false,
		actions: cfg.actions || []
	} );
	this.toolbar.setup();
	this.toolbar.initialize();

	this.$element.append( this.toolbar.$element );
};

ext.chatbot.ui.AssistantTab.prototype.onSelected = function() {
	console.log( "TAB SELECTED" );
};

ext.chatbot.ui.AssistantTab.prototype.updateCount = function ( count ) {
	this.countLabel.setLabel( count + '' );
};

ext.chatbot.ui.AssistantTab.prototype.setupTabItem = function() {
	this.countLabel = new OO.ui.LabelWidget({
		label: '',
		classes: ['chatbot-tab-number']
	} );
	this.tabItem.setLabel( new OO.ui.HtmlSnippet(
		$( '<span>' ).text( this.getTabLabel ).append( this.countLabel.$element ) )
	);
};