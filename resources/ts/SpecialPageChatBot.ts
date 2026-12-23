import EventEmitter from "events";
import MessageFactory from "./utils/MessageFactory";
import Dom from "./utils/Dom";
import BrowserStorage from "./utils/BrowserStorage";
import MessageReceived from "./model/MessageReceived";
import { ChatHistoryAiMessage, ChatHistoryMessage, Role } from "./BrowserSessionManager";
import ChatbotApi from "./Api";
import Message from "./model/Message";

class SpecialPageChatBot extends EventEmitter {
	private main: HTMLElement;

	public static readonly EVENT_SESSION_AVAILABLE: string = 'sessionAvailable';

	private sessionId: string = '';

	private contextPages: string[] = [];

	private sessionLoaded: boolean = false;

	private queryMode: string;

	private api: ChatbotApi;

	private dom: Dom;

	private messageFactory: MessageFactory;

	private browserStorage: BrowserStorage = new BrowserStorage();

	private currentMessage: MessageReceived;

	private historyInitialized: boolean = false;

	public constructor() {
		super();
		this.main = document.getElementById( 'chatbot-main' ) as HTMLElement;
		if ( !this.main ) {
			return;
		}

		this.queryMode = this.main.dataset.mode || '';

		const serviceUrl = mw.config.get( 'chatBotServiceUrl' ) as string;
		this.dom = new Dom();
		this.messageFactory = new MessageFactory( this.dom );
		this.api = new ChatbotApi( serviceUrl );

		this.init();
	}

	private init(): void {
		this.dom.on( Dom.EVENT_SEND_MESSAGE, this.sendMessage.bind( this ) );
		this.dom.on( Dom.EVENT_FOLLOWUP, this.sendMessage.bind( this ) );
		this.dom.on( Dom.EVENT_MOUSE_WHEEL_USED, this.setAutoScrolling.bind( this ) );
		this.dom.on( Dom.EVENT_MESSAGE_MODE_SELECTED, ( mode: string ) => {
			this.browserStorage.setMessageMode( mode, this.sessionId );
		} );

		this.api.on( ChatbotApi.EVENT_ERROR, this.onSocketError.bind( this ) );
		this.api.on( ChatbotApi.EVENT_SOCKET_CLOSED, this.onSocketClose.bind( this ) );
		this.api.on( ChatbotApi.EVENT_SOCKET_MESSAGE, this.receiveMessage.bind( this ) );
		this.api.on( ChatbotApi.STREAM_EVENT_DELTA, this.onStreamEventDelta.bind( this ) );
		this.api.on( ChatbotApi.EVENT_STREAM_ERROR, this.onStreamError.bind( this ) );
		this.api.on( ChatbotApi.PROMPT_EVENT, this.onPrompt.bind( this ) );
		this.api.on( ChatbotApi.EVENT_CONNECTED, this.onConnected.bind( this ) );
		this.api.on( ChatbotApi.EVENT_CONNECTION_ERROR, this.onConnectionError.bind( this ) );
		this.api.on( ChatbotApi.EVENT_SESSION_AVAILABLE, this.onSessionAvailable.bind( this ) );
	}

	public setContextPages( titles: string[] ): void {
		this.contextPages = titles || [];
	}

	public getRunningSession(): string {
		return this.browserStorage.getRunningSession();
	}

	public mount( container: HTMLElement ): void {
		if ( this.main && this.main.parentElement !== container ) {
			container.appendChild( this.main );
		}
	}

	public async loadSession( sessionId: string ): Promise<void> {
		sessionId = sessionId || '';
		if ( this.sessionLoaded && sessionId === this.sessionId ) {
			return;
		}
		this.sessionLoaded = true;
		this.sessionId = sessionId;
		this.historyInitialized = false;
		this.currentMessage = null;
		this.dom.clearChat();
		this.dom.clearErrors();
		this.dom.disableSendMessages();
		this.dom.showRestoreSessionMessage();
		//this.sessions.setSelectedSession( this.sessionId );
		this.syncSession( this.sessionId );
		this.restoreMessageMode();

		await this.api.disconnect();
		await this.api.connect( this.sessionId );
	}

	private async onConnected( sessionId: string, history: any[] ): Promise<void> {
		if ( !this.historyInitialized ) {
			this.initChatHistory( sessionId, history || [] );
		}
		this.dom.clearErrors();
		this.dom.hideRestoreSessionMessage();
		this.dom.enableSendMessages();
		this.historyInitialized = true;
	}

	private onConnectionError(): void {
		this.sessionId = '';
		this.syncSession( '' );
	}

	private onSessionAvailable( sessionId: string ): void {
		if ( !sessionId || sessionId === this.sessionId ) {
			return;
		}
		this.sessionId = sessionId;
		this.syncSession( sessionId );
		this.browserStorage.setMessageMode( this.dom.getMessageMode(), sessionId );
		this.emit( SpecialPageChatBot.EVENT_SESSION_AVAILABLE, sessionId );
	}

	private async sendMessage( message: string ): Promise<void> {
		if ( !message ) {
			return;
		}
		this.currentMessage = null;

		this.dom.clearFollowUpOptions();
		this.dom.closePrompts();
		this.messageFactory.createSentMessage( message );
		this.dom.clearMessageInput();
		this.dom.disableSendMessages();
		this.dom.setAnswerIsBeingProcessedMessage( true );

		await this.api.sendMessage( message, this.sessionId, this.dom.getMessageMode(), this.contextPages );
	}

	private receiveMessage( message: ChatHistoryAiMessage ): void {
		this.finalizeStreamEvent( message );
	}

	private onStreamError( error: string ): void {
		this.dom.setAnswerIsBeingProcessedMessage( false );
		if ( this.currentMessage ) {
			this.dom.unappendMessage( this.currentMessage );
			this.currentMessage = null;
		}
		this.dom.clearMessageInput();
		this.dom.enableSendMessages();
		this.throwError( error );
	}

	private onStreamEventDelta( delta: string ): void {
		if ( !this.currentMessage ) {
			this.startReceivedMessage();
		}

		this.currentMessage.appendText( delta );
	}

	private startReceivedMessage(): void {
		this.currentMessage = this.messageFactory.createReceivedMessage();
		this.currentMessage.startStreaming();
		this.currentMessage.on( MessageReceived.STREAM_FINISHED_EVENT, this.onStreamFinished.bind( this ) );
		this.dom.setAnswerIsBeingProcessedMessage( false );
	}

	private onPrompt( data ): void {
		this.dom.setAnswerIsBeingProcessedMessage( false );
		this.dom.enableSendMessages();

		switch ( data.type ) {
			case 'multiselect':
				this.dom.renderMultiselect( data.label, data.options );
				break;
			case 'radio':
				this.dom.renderRadio( data.label, data.options );
				break;
			default:
				this.dom.renderFreeInput( data.label );
				break;
		}
	}

	private onStreamFinished(): void {
		this.dom.clearMessageInput();
		this.dom.enableSendMessages();
		this.currentMessage.scrollToBottom();
		this.currentMessage = null;
	}

	private finalizeStreamEvent( response: ChatHistoryAiMessage ): void {
		if ( !this.currentMessage ) {
			if ( !response.content ) {
				return;
			}
			this.startReceivedMessage();
		}

		this.dom.showFollowUpOptions( response.follow_up_questions );
		this.currentMessage.stopStreaming( response );
	}

	private onSocketError( message: string ): void {
		this.throwError( message, true );
	}

	private onSocketClose(): void {
		this.dom.disableSendMessages();
	}

	private initChatHistory( sessionId: string, chatHistory: any[] ): void {
		if ( !sessionId ) {
			this.messageFactory.createGreetingMessage();
			return;
		}

		chatHistory.forEach( ( message, index, arr ) => {
			const normalized: any = {
				role: message.role,
				content: message.content,
				timestamp: message.timestamp,
				sources: message.ai_metadata ? ( message.ai_metadata.sources || [] ) : [],
				follow_up_questions: message.ai_metadata ? ( message.ai_metadata.follow_up_questions || [] ) : []
			};

			if ( normalized.role === 'ai' ) {
				normalized.role = Role.AI;
			}
			if ( normalized.role === Role.AI ) {
				const isLast = index === arr.length - 1;
				const answer = this.addAiMessage( normalized as ChatHistoryAiMessage, isLast );
				if ( isLast ) {
					Dom.scroll( answer.element );
				}
				return;
			}
			if ( normalized.role === Role.HUMAN ) {
				this.addHumanMessage( normalized as ChatHistoryMessage );
				return;
			}

			this.throwError( mw.message( 'chatbot-unknown-role', normalized.role ).text() );
		} );
	}

	private addAiMessage( message: ChatHistoryAiMessage, isLast: boolean ): MessageReceived {
		const answer = this.messageFactory.createReceivedMessage(
			message.content,
			message.timestamp
		);

		answer.appendSourceList( message.sources || [] );
		answer.appendMessageButtons();

		if ( isLast ) {
			this.dom.showFollowUpOptions( message.follow_up_questions );
		}

		return answer;
	}

	private addHumanMessage( message: ChatHistoryMessage ): Message {
		return this.messageFactory.createSentMessage(
			message.content,
			message.timestamp
		);
	}

	private setAutoScrolling( event: WheelEvent ): void {
		if ( !this.currentMessage ) {
			return;
		}

		const scrolledDown = event.deltaY > 0;
		if ( scrolledDown ) {
			const element = event.currentTarget as HTMLElement;
			const buffer = 600;
			const atBottom = element.scrollHeight - element.scrollTop <= element.clientHeight + buffer;

			if ( atBottom ) {
				this.currentMessage.allowScrolling();
				return;
			}
		}

		this.currentMessage.preventScrolling();
	}

	private restoreMessageMode(): void {
		// The mode from the URL only counts for the first chat shown
		if ( [ 'fast', 'agent' ].includes( this.queryMode ) ) {
			this.browserStorage.setMessageMode( this.queryMode, this.sessionId );
		}
		this.queryMode = '';
		this.dom.setMessageMode( this.browserStorage.getMessageMode( this.sessionId ) );
	}

	/**
	 * Keep the current chat in the URL, for a reload, and in the storage, for the popup on other pages
	 */
	private syncSession( sessionId: string ): void {
		const url = new URL( window.location.href );
		if ( sessionId ) {
			url.searchParams.set( 'session_id', sessionId );
			this.browserStorage.setRunningSession( sessionId );
		} else {
			url.searchParams.delete( 'session_id' );
			this.browserStorage.deleteCurrentSession();
		}
		url.searchParams.delete( 'mode' );
		window.history.replaceState( {}, '', url.toString() );
	}

	private throwError( message: string, clearOld = false ): void {
		const localized = mw.message( 'chatbot-external-error-' + message );
		if ( localized.exists() ) {
			message = localized.text();
		}
		this.dom.displayErrorMessage( message, clearOld );
	}
}

function onReady() {
	const w = window as any;
	w.ext = w.ext || {};
	w.ext.chatbot = w.ext.chatbot || {};
	w.ext.chatbot.specialPageChatBot = new SpecialPageChatBot();
}

if ( document.readyState !== "loading" ) {
	onReady();
} else {
	document.addEventListener( "DOMContentLoaded", onReady );
}
