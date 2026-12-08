ext = ext || {};
ext.chatbot = ext.chatbot || {};
ext.chatbot.ui = ext.chatbot.ui || {};

const getServiceUrl = () => {
	if ( !mw.config.get( 'chatBotServiceUrl' ) ) {
		throw new Error( 'ext.chatbot.directResponse: ChatBot service URL is not configured.' );
	}
	return mw.config.get( 'chatBotServiceUrl' ).replace( /\/+$/, '' );
};
const makeServiceCall = async ( path, params, method = 'GET' ) => {
	params = params || {};
	method = String( method ).toUpperCase();
	if ( method !== 'GET' && method !== 'POST' ) {
		throw new Error( 'ext.chatbot.util.makeServiceCall: Unsupported method "' + method + '"' );
	}
	const serviceUrl = getServiceUrl();
	params.token = await mws.tokenAuthenticator.generateToken( true );

	path = path.replace( /^\/+/, '' );
	params.path = path;

	let requestUrl = serviceUrl;
	const options = {
		method: method,
		headers: { 'Content-Type': 'application/json' },
		cache: 'no-store',
		credentials: 'omit'
	};
	if ( method === 'GET' ) {
		requestUrl += '/?' + new URLSearchParams( params ).toString();
	} else {
		options.body = JSON.stringify( params );
	}

	const response = await fetch( requestUrl, options );
	if ( !response.ok ) {
		let result = null;
		try {
			result = await response.json();
		} catch ( e ) {
			// Non-JSON error body
		}
		throw { code: response.status, result: result };
	}
	return response.json();
};

const callRest = async ( path, method, body ) => {
	const options = {
		method: method,
		headers: { 'Content-Type': 'application/json' },
		credentials: 'same-origin',
		cache: 'no-store'
	};
	if ( method !== 'GET' ) {
		await mw.loader.using( 'mediawiki.api' );
		options.body = JSON.stringify( body );
	}
	const response = await fetch( mw.util.wikiScript( 'rest' ) + path, options );
	if ( !response.ok ) {
		let result = null;
		try {
			result = await response.json();
		} catch ( e ) {
			// Non-JSON error body
		}
		throw { code: response.status, result: result };
	}
	return response.json();
};

ext.chatbot.util = {
	isEnabled: function() {
		try {
			getServiceUrl();
			return true;
		} catch ( e ) {
			return false;
		}
	},
	directQuestion: async ( question, callback ) => {
		await ext.chatbot.util.executeWebSocketQuery( 'oneoff', {
			msg: question,
		}, callback );
	},
	searchSummary: async ( term, results, callback ) => {
		await ext.chatbot.util.executeWebSocketQuery( 'operation', {
			msg: '',
			meta: {
				action: 'search-summary',
				term: term,
				results: results
			}
		}, callback );
	},
	executeWebSocketQuery: async ( type, payload, callback ) => {
		const serviceUrl = getServiceUrl();
		const token = await mws.tokenAuthenticator.generateToken( true );

		const timeout = setTimeout( () => {
			callback( { eventType: 'error', error: 'Connection timeout' } );
			if ( this.socket ) {
				this.socket.close();
			}
			throw new Error( 'ChatBot direct query: Connection timeout' );
		}, 30000 );
		this.socket = new WebSocket(serviceUrl + '?token=' + token +  '&ping=0');
		this.socket.onmessage = (event) => {
			const data = JSON.parse(event.data);

			if (data.connection) {
				if (data.error) {
					this.socket.close();
					throw new Error('ChatBot direct WS connection error: ' + data.error);
				}

				// Upon successful connection, send the query
				payload.action = type;
				this.socket.send( JSON.stringify( payload ) );
				return;
			}
			// Stream started / response received
			clearTimeout(timeout);
			callback(data);
			if (data.eventType === 'streamEnd') {
				this.socket.close();
			}
		};
	},
	session: {
		list: async () => makeServiceCall( '/get_user_sessions' ),
		delete: async ( sessionId ) => makeServiceCall( '/delete_session', { session_id: sessionId } ),
		get_topic: async ( sessionId ) => makeServiceCall( '/get_session_topic', { session_id: sessionId } ),
		summarize: async ( sessionId ) => makeServiceCall( '/summarize_session', { session_id: sessionId } )
	},
	message: {
		get_topic: async ( message ) => makeServiceCall( '/get_message_topic', { message: message } ),
		convertToWikitext: async ( message ) => {
			const response = await fetch(mw.util.wikiScript( 'rest' ) + '/chatbot/convert-md', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ markdown: message } ),
			});

			if ( !response.ok ) throw new Error( response.statusText );
			const json = await response.json();
			return json.wikitext;
		}
	},
	task: {
		list: async () => callRest( '/chatbot/task/list', 'GET' ),
		save: async ( task ) => callRest( '/chatbot/task/save', 'POST', task ),
		delete: async ( id ) => callRest( '/chatbot/task/delete/' + encodeURIComponent( id ), 'POST', {} ),
		listTriggers: async () => callRest( '/chatbot/task_trigger/list', 'GET' ),

		// AI service calls
		manualTrigger: async ( taskId, params ) => makeServiceCall(
			'/task/trigger', Object.assign( { task_id: taskId }, params ), 'POST'
		),
		getRuns: async ( taskId ) => makeServiceCall( '/task/runs', { task_id: taskId } ),
		getRun: async ( runId ) => makeServiceCall( '/task/run', { task_run_id: runId } ),
	},
	getConfigItem: async ( item ) => {
		const config = await require( './../config.json' );
		return config[ item ] || null;
	},
	parseMarkdown: ( markdown ) => {
		return marked.marked( markdown, { async: false } );
	},
	parseMarkdownAsync: async ( markdown ) => {
		return marked.marked( markdown );
	}
};