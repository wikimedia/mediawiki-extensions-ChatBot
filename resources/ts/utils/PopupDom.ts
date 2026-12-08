import ClosePopup from "../model/ClosePopup";
import BrowserStorage from "./BrowserStorage";
import SizePopup from "../model/SizePopup";
import Dom from "./Dom";

declare const mw: any;
declare const blueSpiceDiscovery: any;
declare const discovery_cookie: any;

export enum ChatSizeMode {
	Small = "small",
	Medium = "medium",
	Large = "large"
}

export default class PopupDom extends Dom {
	public static readonly EVENT_OPEN_CHAT: string = "openChat";

	public static readonly EVENT_MINIMIZE_CHAT: string = "minimizeChat";

	public static readonly EVENT_OPEN_IN_NEW_TAB: string = "openInNewTab";

	public static readonly EVENT_CLOSE_CHAT: string = "closeChat";

	private maximizeButton: HTMLButtonElement;

	private minimizeButton: HTMLButtonElement;

	private resizeButton: HTMLButtonElement;

	private openInNewTabButton: HTMLButtonElement;

	private closeButton: HTMLButtonElement;

	private closeDialog: ClosePopup;

	private resizeDialog: SizePopup;

	private mode: ChatSizeMode;

	private browserStorage: BrowserStorage;

	public constructor() {
		super();
		this.browserStorage = new BrowserStorage();
		this.initPopupDomElements();
		this.mode = ChatSizeMode.Small;
	}

	public toggleChat(): void {
		if ( this.chatContainer.classList.contains( 'hidden' ) ) {
			this.maximizeChat();
			return;
		}
		this.minimizeChat();
	}

	public maximizeChat(): void {
		this.chatContainer.classList.remove( 'hidden' );
		//this.maximizeButton.classList.add( 'hidden' );
		this.emit( PopupDom.EVENT_OPEN_CHAT );
		// TODO: Remove if possible to attach to event fired above
		const event = new Event( PopupDom.EVENT_OPEN_CHAT );
		window.dispatchEvent( event );
		this.browserStorage.setMaximized();
		this.accessibility.enableFocusTrap( this.resizeButton, this.sendButton );
	}

	public minimizeChat(): void {
		this.chatContainer.classList.add( 'hidden' );
		this.maximizeButton.classList.remove( 'hidden' );
		this.clearChat();
		this.setMode( ChatSizeMode.Small );
		this.browserStorage.unsetMaximized();

		this.emit( PopupDom.EVENT_MINIMIZE_CHAT );
		// TODO: Remove is possible to attach to event fired above
		const event = new Event( PopupDom.EVENT_MINIMIZE_CHAT );
		window.dispatchEvent( event );
		this.accessibility.disableFocusTrap();
	}

	public setChatButtonActive( isActive: boolean ): void {
		if ( isActive ) {
			this.maximizeButton.classList.add( 'active' );
		} else {
			this.maximizeButton.classList.remove( 'active' );
		}
	}

	public setMode( mode: ChatSizeMode ): void {
		if ( this.mode === mode ) {
			return;
		}

		this.browserStorage.setMode( mode );

		if ( window.hasOwnProperty( 'blueSpiceDiscovery' ) && mode !== ChatSizeMode.Small ) {
			this.preserveSidebarState();
			blueSpiceDiscovery.ui.hideSidebarPrimary();
			blueSpiceDiscovery.ui.hideSidebarSecondary();
		}

		if ( mode === ChatSizeMode.Medium ) {
			this.chat.classList.add( 'medium' );
			this.chat.classList.remove( 'large' );
			this.mode = ChatSizeMode.Medium;
			this.toggleContentAndChatSideBySide( true );
			document.body.style.overflow = 'auto';
			this.accessibility.setStatus( mw.message( 'chatbot-status-mode-side-by-side' ).text() );

			return;
		}

		if ( mode === ChatSizeMode.Small ) {
			if ( window.hasOwnProperty( 'blueSpiceDiscovery' ) ) {
				this.restoreSidebarState();
			}
			this.toggleContentAndChatSideBySide( false );
			this.chat.classList.remove( 'medium' );
			this.chat.classList.remove( 'large' );
			document.body.style.overflow = 'auto';
			this.mode = ChatSizeMode.Small;
			this.accessibility.setStatus( mw.message( 'chatbot-status-mode-normal' ).text() );

			return;
		}

		this.toggleContentAndChatSideBySide( false );
		this.chat.classList.remove( 'medium' );
		this.chat.classList.add( 'large' );
		document.body.style.overflow = 'hidden';
		this.mode = ChatSizeMode.Large;
		this.accessibility.setStatus( mw.message( 'chatbot-status-mode-full-screen' ).text() );
	}

	private restoreSidebarState(): void {
		const preserve = discovery_cookie.get( 'chatbotPreserve' );
		let preserve_obj = {};
		if ( preserve ) {
			preserve_obj = JSON.parse( preserve );

			for ( const id in preserve_obj ) {
				const sbState = discovery_cookie.get( id );
				if ( sbState === 'false' ) {
					blueSpiceDiscovery.ui.toggleSidebar( id, preserve_obj[ id ] );
				} else {
					blueSpiceDiscovery.ui.toggleSidebar( id, sbState );
				}
			}
		}
	}

	private resizeChat(): void {
		if ( !this.resizeDialog ) {
			this.resizeDialog = new SizePopup( this.resizeButton.parentElement, this.resizeButton, this.mode );
			this.resizeDialog.on( SizePopup.RESIZE, this.onResizeChat.bind( this ) );
		}
		this.resizeDialog.toggle();
		this.resizeDialog.updateActive( this.mode );
	}

	private onResizeChat( mode: ChatSizeMode ): void {
		this.setMode( mode );
	}

	private onOpenInNewTab(): void {
		this.emit( PopupDom.EVENT_OPEN_IN_NEW_TAB );
	}

	private toggleContentAndChatSideBySide( active: boolean ): void {
		if ( active ) {
			document.body.classList.add( 'chatbot-medium-content-wrapper' );
		} else {
			document.body.classList.remove( 'chatbot-medium-content-wrapper' );
		}
	}

	private onCloseChat(): void {
		if ( !this.closeDialog ) {
			this.closeDialog = new ClosePopup( this.closeButton.parentElement, this.closeButton );
			this.closeDialog.on( ClosePopup.CLOSE, this.closeChat.bind( this ) );
		}
		this.closeDialog.toggle();
	}

	private closeChat(): void {
		this.minimizeChat();
		this.emit( PopupDom.EVENT_CLOSE_CHAT );
	}

	private initPopupDomElements(): void {
		this.maximizeButton = document.getElementById( 'maximizeChat' ) as HTMLButtonElement;
		this.maximizeButton.addEventListener( 'click', this.toggleChat.bind( this ) );
		if ( this.browserStorage.getRunningSession() ) {
			this.setChatButtonActive( true );
		}

		this.minimizeButton = document.getElementById( 'minimizeChat' ) as HTMLButtonElement;
		this.minimizeButton.addEventListener( 'click', this.minimizeChat.bind( this ) );

		this.resizeButton = document.getElementById( 'resizeChat' ) as HTMLButtonElement;
		this.resizeButton.addEventListener( 'click', this.resizeChat.bind( this ) );

		this.openInNewTabButton = document.getElementById( 'openInNewTab' ) as HTMLButtonElement;
		this.openInNewTabButton.addEventListener( 'click', this.onOpenInNewTab.bind( this ) );

		this.closeButton = document.getElementById( 'closeChat' ) as HTMLButtonElement;
		this.closeButton.addEventListener( 'click', this.onCloseChat.bind( this ) );

		this.chatContainer.classList.add( 'hidden' );
	}
}
