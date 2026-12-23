import EventEmitter from "events";
import Message from "../model/Message";
import Accessibility from "./Accessibility";
import {Role} from "../BrowserSessionManager";

declare const mw: any;
declare const discovery_cookie: any;

export interface PromptOption {
	data: string,
	label: string
}

export default class Dom extends EventEmitter {

	public static readonly EVENT_SEND_MESSAGE: string = "sendMessage";

	public static readonly EVENT_MOUSE_WHEEL_USED: string = "wheelUsed";

	public static readonly EVENT_FOLLOWUP: string = "followup";

	public static readonly EVENT_MESSAGE_MODE_SELECTED: string = "messageModeSelected";

	protected chat: HTMLElement;

	protected chatBody: HTMLElement;

	protected followUpPanel: HTMLElement;

	protected restoreSessionMessage: HTMLElement;

	protected chatContainer: HTMLElement;

	protected statusMessageContainer: HTMLElement;

	protected errorMessageContainer: HTMLElement;

	protected dismissErrorButton: HTMLElement;

	protected sendButton: HTMLButtonElement;

	protected messageInput: HTMLInputElement;

	protected answerProcessingMessage: HTMLElement;

	protected loadingIndicator: HTMLElement;

	protected chatBanner: HTMLElement;

	protected selectedMessageMode = 'fast';

	protected accessibility: Accessibility;

	private promptInputNameSuffix = 0;

	public constructor() {
		super();
		this.initDomElements();
		this.accessibility = new Accessibility( this.statusMessageContainer, this.chatContainer )
	}

	public appendMessage( message: Message ): void {
		this.chatBody.appendChild( message.element );
	}

	public unappendMessage( message: Message ): void {
		this.chatBody.removeChild( message.element );
	}

	public disableSendMessages(): void {
		this.sendButton.setAttribute( 'disabled', 'disabled' );
		this.messageInput.setAttribute( 'disabled', 'disabled' );
	}

	public enableSendMessages(): void {
		this.sendButton.removeAttribute( 'disabled' );
		this.messageInput.removeAttribute( 'disabled' );

		this.messageInput.focus();

		this.resizeMessageInput();
	}

	public displayErrorMessage( message: string, clearOld = false ): void {
		const errorMessage = document.createElement( 'div' );
		errorMessage.classList.add( 'error' );
		errorMessage.innerText = message;
		if ( clearOld ) {
			this.errorMessageContainer.innerHTML = '';
		}
		this.errorMessageContainer.appendChild( errorMessage );
		this.errorMessageContainer.style.display = 'block';
		this.hideRestoreSessionMessage();
	}

	public clearErrors(): void {
		this.errorMessageContainer.innerHTML = '';
		this.errorMessageContainer.style.display = 'none';
	}

	public hideBanner(): void {
		this.chatBanner.classList.add( 'invisible' );
	}

	public showBanner(): void {
		this.chatBanner.classList.remove( 'invisible' );
	}

	public clearMessageInput(): void {
		this.messageInput.value = '';
		this.resizeMessageInput();
	}

	public setMessageMode( mode: string ): void {
		this.selectedMessageMode = mode;
		const selector = document.getElementById( 'modeSelector' );
		if ( !selector ) {
			return;
		}
		selector.querySelectorAll<HTMLElement>( '[data-mode]' ).forEach( ( option ) => {
			const active = option.dataset.mode === mode;
			option.classList.toggle( 'selected', active );
			option.setAttribute( 'aria-checked', active ? 'true' : 'false' );
		} );
	}

	private resizeMessageInput(): void {
		this.messageInput.style.height = 'auto';
		this.messageInput.style.height = Math.min( this.messageInput.scrollHeight, 140 ) + 'px';
	}

	public showLoadingIndicator(): void {
		this.loadingIndicator.classList.remove( 'hidden' );
		Dom.scroll( this.loadingIndicator );
	}

	public hideLoadingIndicator(): void {
		this.loadingIndicator.classList.add( 'hidden' );
	}

	public showRestoreSessionMessage(): void {
		this.restoreSessionMessage.classList.remove( 'hidden' );
		this.accessibility.setStatus( mw.message( 'chatbot-restore-session-text' ).text() );
	}

	public hideRestoreSessionMessage(): void {
		this.restoreSessionMessage.classList.add( 'hidden' );
	}

	public clearChat(): void {
		this.chatBody.innerHTML = '';
		this.messageInput.value = '';
		this.clearFollowUpOptions();
	}

	public getMessageMode(): string {
		return this.selectedMessageMode;
	}

	public getChatBody(): HTMLElement {
		return this.chatBody;
	}

	public toggleChat(): void {
	}

	public maximizeChat(): void {
	}

	public minimizeChat(): void {
	}

	public setChatButtonActive( _isActive: boolean ): void {
	}


	public setAnswerIsBeingProcessedMessage( show: boolean ) {
		if ( show ) {
			this.answerProcessingMessage = document.createElement( 'div' );
			this.answerProcessingMessage.classList.add( 'answer-processing' );
			this.chatBody.appendChild( this.answerProcessingMessage );
			Dom.scroll( this.answerProcessingMessage, "end" );
			this.accessibility.setStatus( mw.message( 'chatbot-answer-processing' ).text() );

			return
		}

		if ( this.answerProcessingMessage ) {
			this.answerProcessingMessage.remove();
		}
	}

	public showFollowUpOptions( followUps: string[] ): void {
		this.followUpPanel.classList.remove( 'hidden' );
		this.followUpPanel.innerHTML = ''; // Clear previous options
		if ( typeof followUps === 'string' ) {
			followUps = (followUps as string).split(';');
		}
		if ( followUps.length < 1 ) {
			return;
		}

		followUps.forEach( ( followUp: string ) => {
			const button = document.createElement( 'button' );
			button.classList.add( 'followup-option' );
			button.innerText = followUp;
			button.addEventListener( 'click', () => {
				this.emit( Dom.EVENT_FOLLOWUP, followUp );
			} );
			this.followUpPanel.appendChild( button );
		} );
	}

	public clearFollowUpOptions(): void {
		this.followUpPanel.classList.add( 'hidden' );
		this.followUpPanel.innerHTML = '';
	}

	public renderMultiselect( label: string, options: unknown[] = [] ): void {
		this.renderPromptSelection( label, options, 'multiple' );
	}

	public renderRadio( label: string, options: unknown[] = [] ): void {
		if ( options.length === 2 ) {
			this.renderPromptButtons( label, options as PromptOption[] );
			return;
		}
		this.renderPromptSelection( label, options, 'single' );
	}

	public closePrompts(): void {
		this.chatBody.querySelectorAll( '.prompt-message' ).forEach( ( prompt ) => {
			prompt.classList.add( 'prompt-answered' );
			prompt.querySelectorAll<HTMLInputElement | HTMLButtonElement>( 'input, button' ).forEach( ( control ) => {
				control.disabled = true;
			} );
		} );
	}

	public renderFreeInput( label: string ): void {
		const message = new Message( label, new Date().toISOString() );
		message.addClass( 'received' );
		this.appendMessage( message );
		message.scrollToBottom();
	}

	protected preserveSidebarState(): void {
		const preserve_obj = {};

		const sbPriState = discovery_cookie.get( 'sb-pri-cnt' );
		Object.assign( preserve_obj, { 'sb-pri-cnt': sbPriState } );

		const sbSecState = discovery_cookie.get( 'sb-sec-cnt' );
		Object.assign( preserve_obj, { 'sb-sec-cnt': sbSecState } );

		discovery_cookie.set(
			'chatbotPreserve',
			JSON.stringify( preserve_obj )
		);
	}

	private initFollowUpPanel(): void {
		this.followUpPanel = document.getElementById( 'followUpPanel' ) as HTMLElement;
	}

	private renderPromptButtons( label: string, options: PromptOption[] ): void {
		const buttons = document.createElement( 'div' );
		buttons.classList.add( 'prompt-buttons' );
		options.forEach( ( option, index ) => {
			const button = document.createElement( 'button' );
			button.classList.add( 'cdx-button' );
			if ( index === 0 ) {
				button.classList.add( 'cdx-button--action-progressive', 'cdx-button--weight-primary' );
			}
			button.type = 'button';
			button.textContent = option.label;
			button.addEventListener( 'click', () => this.emit( Dom.EVENT_SEND_MESSAGE, option.data ) );
			buttons.appendChild( button );
		} );
		this.appendPrompt( label, buttons );
	}

	private appendPrompt( label: string, controls: HTMLElement ): void {
		const prompt = new Message( label, new Date().toISOString() );
		prompt.addClass( 'received' );
		prompt.addClass( 'prompt-message' );
		prompt.appendToMessageContainer( controls );
		this.appendMessage( prompt );
		prompt.scrollToBottom();
	}

	private renderPromptSelection(
		label: string,
		options: unknown[],
		selectionType: 'single' | 'multiple'
	): void {
		const normalizedOptions = options || [];
		const inputType = selectionType === 'multiple' ? 'checkbox' : 'radio';
		const controls = document.createElement( 'div' );
		controls.classList.add( 'prompt-controls' );

		const optionsContainer = document.createElement( 'div' );
		optionsContainer.classList.add( 'prompt-options' );
		controls.appendChild( optionsContainer );

		const hasSelectableOptions = normalizedOptions.length > 0;
		const inputName = `chatbot-prompt-${ this.promptInputNameSuffix++ }`;
		normalizedOptions.forEach( ( option: PromptOption ) => {
			const optionLabel = document.createElement( 'label' );
			optionLabel.classList.add( 'prompt-option' );

			const input = document.createElement( 'input' );
			input.type = inputType;
			input.name = inputName;
			input.value = option.data;
			optionLabel.appendChild( input );
			optionLabel.appendChild( document.createTextNode( option.label ) );

			optionsContainer.appendChild( optionLabel );
		} );

		const confirmButton = document.createElement( 'button' );
		confirmButton.classList.add(
			'cdx-button',
			'cdx-button--action-progressive',
			'cdx-button--weight-primary',
			'prompt-confirm-button'
		);
		confirmButton.type = 'button';
		confirmButton.textContent = mw.message( 'chatbot-prompt-confirm-button-label' ).text();
		confirmButton.disabled = hasSelectableOptions;

		const updateConfirmState = (): void => {
			if ( !hasSelectableOptions ) {
				confirmButton.disabled = false;
				return;
			}
			confirmButton.disabled = !optionsContainer.querySelector( 'input:checked' );
		};

		optionsContainer.addEventListener( 'change', updateConfirmState );
		updateConfirmState();

		confirmButton.addEventListener( 'click', () => {
			const selectedOptions = Array.from( optionsContainer.querySelectorAll<HTMLInputElement>( 'input:checked' ) )
				.map( ( input ) => input.value );

			if ( selectedOptions.length === 0 ) {
				return;
			}
			this.emit( Dom.EVENT_SEND_MESSAGE, selectedOptions.join( ', ' ) );
		} );

		controls.appendChild( confirmButton );
		this.appendPrompt( label, controls );
	}

	private getPromptOptionField( option: object, fields: string[] ): string {
		for ( const field of fields ) {
			const value = ( option as Record<string, unknown> )[ field ];
			if ( typeof value === 'string' && value !== '' ) {
				return value;
			}
			if ( typeof value === 'number' || typeof value === 'boolean' ) {
				return String( value );
			}
		}
		return '';
	}

	public static scroll( element: HTMLElement, block: ScrollLogicalPosition = "start" ): void {
		element.scrollIntoView( { behavior: 'instant', block: block } );
	}

	private onSendMessage(): void {
		this.emit( Dom.EVENT_SEND_MESSAGE, this.messageInput.value );
	}

	private onDismissError(): void {
		this.errorMessageContainer.style.display = 'none';
	}

	private initDomElements(): void {
		this.sendButton = document.getElementById( 'sendMessage' ) as HTMLButtonElement;
		this.sendButton.addEventListener( 'click', this.onSendMessage.bind( this ) );

		this.dismissErrorButton = document.getElementById( 'dismissError' ) as HTMLElement;
		this.dismissErrorButton.addEventListener( 'click', this.onDismissError.bind( this ) );

		this.messageInput = document.getElementById( 'messageInput' ) as HTMLInputElement;
		this.messageInput.addEventListener( "keydown", ( event: KeyboardEvent ) => {
			if ( event.key === 'Enter' && !event.ctrlKey ) {
				event.preventDefault();
				this.onSendMessage();
				return;
			}
			// Set the height to the scrollHeight up to a maximum value
			this.messageInput.style.height = Math.min( this.messageInput.scrollHeight, 140 ) + 'px';

			if ( event.key === 'Enter' && event.ctrlKey ) {
				event.preventDefault();
				const start = this.messageInput.selectionStart;
				const end = this.messageInput.selectionEnd;
				const value = this.messageInput.value;

				this.messageInput.value = value.substring( 0, start ) + "\n" + value.substring( end );
				this.messageInput.selectionStart = this.messageInput.selectionEnd = start + 1;
				this.resizeMessageInput();
				return;
			}
		} );

		const autoGrow = this.messageInput.dataset.autogrow === 'true';
		this.messageInput.addEventListener( "input", () => {
			if ( autoGrow ) {
				this.resizeMessageInput();
				return;
			}
			if ( this.messageInput.scrollHeight < 80 ) {
				return;
			}
			this.messageInput.style.height = 'auto';
			// Set the height to the scrollHeight up to a maximum value
			this.messageInput.style.height = Math.min( this.messageInput.scrollHeight, 140 ) + 'px';
		} );
		// Make input not resizable.  By default 3 rows, max 6 rows, then scroll
		this.messageInput.style.resize = 'none';
		this.messageInput.setAttribute( 'rows', autoGrow ? '1' : '3' );

		const modeSelector = document.getElementById( 'modeSelector' );
		if ( modeSelector ) {
			modeSelector.querySelectorAll<HTMLElement>( '[data-mode]' ).forEach( ( option ) => {
				option.addEventListener( 'click', () => {
					this.setMessageMode( option.dataset.mode || 'fast' );
					this.emit( Dom.EVENT_MESSAGE_MODE_SELECTED, this.selectedMessageMode );
				} );
			} );
		}

		this.chat = document.getElementById( 'chat' ) as HTMLElement;

		this.chatContainer = document.getElementById( 'chatContainer' ) as HTMLElement;

		this.chatBody = document.getElementById( 'chatBody' ) as HTMLElement;
		this.chatBody.addEventListener( "wheel", ( event ) => {
			this.emit( Dom.EVENT_MOUSE_WHEEL_USED, event );
		} );

		this.errorMessageContainer = document.getElementById( 'errorMessageContainer' ) as HTMLElement;

		// Use bluespice wcag status container
		this.statusMessageContainer = document.createElement( 'div' ) as HTMLElement;
		this.statusMessageContainer.setAttribute( 'id', 'chatbot-status-cnt' );
		this.statusMessageContainer.classList.add( 'visually-hidden' );
		this.statusMessageContainer.setAttribute( 'role', 'status' );
		this.chat.append( this.statusMessageContainer );

		this.restoreSessionMessage = document.getElementById( 'restoreSessionMessage' ) as HTMLElement;
		this.restoreSessionMessage.classList.add( 'hidden' );


		this.loadingIndicator = document.getElementById( 'loadingIndicator' ) as HTMLElement;
		this.loadingIndicator.classList.add( 'hidden' );

		this.initFollowUpPanel();
	}
}
