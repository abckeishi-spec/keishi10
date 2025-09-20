/**
 * WebSocket Client Service
 * Advanced WebSocket client with reconnection, message queuing, and event management
 */

class WebSocketClient {
    constructor(config = {}) {
        this.config = {
            url: config.url || '',
            protocols: config.protocols || [],
            reconnectInterval: config.reconnectInterval || 3000,
            maxReconnectAttempts: config.maxReconnectAttempts || 10,
            heartbeatInterval: config.heartbeatInterval || 30000,
            enableHeartbeat: config.enableHeartbeat !== false,
            enableAutoReconnect: config.enableAutoReconnect !== false,
            enableMessageQueue: config.enableMessageQueue !== false,
            maxQueueSize: config.maxQueueSize || 1000,
            ...config
        };
        
        this.socket = null;
        this.isConnected = false;
        this.isReconnecting = false;
        this.reconnectAttempts = 0;
        this.messageQueue = [];
        this.eventListeners = new Map();
        this.heartbeatTimer = null;
        this.reconnectTimer = null;
        this.connectionId = null;
        
        // Message handling
        this.messageHandlers = new Map();
        this.responseCallbacks = new Map();
        this.messageId = 0;
        
        // Connection metrics
        this.metrics = {
            connectTime: null,
            disconnectTime: null,
            messagesSent: 0,
            messagesReceived: 0,
            reconnectCount: 0,
            lastHeartbeat: null,
            latency: 0
        };
        
        this.init();
    }

    init() {
        console.log('Initializing WebSocket Client...');
        
        // Setup default message handlers
        this.setupDefaultHandlers();
        
        // Setup page visibility handling
        this.setupVisibilityHandling();
        
        console.log('WebSocket Client initialized successfully');
    }

    // Connection Management
    async connect(url = null) {
        if (this.isConnected || this.isReconnecting) {
            console.warn('WebSocket already connected or reconnecting');
            return;
        }

        const wsUrl = url || this.config.url;
        if (!wsUrl) {
            throw new Error('WebSocket URL is required');
        }

        try {
            console.log('Connecting to WebSocket:', wsUrl);
            
            this.isReconnecting = true;
            this.socket = new WebSocket(wsUrl, this.config.protocols);
            
            // Setup event handlers
            this.setupSocketEventHandlers();
            
            // Wait for connection
            await this.waitForConnection();
            
        } catch (error) {
            this.isReconnecting = false;
            console.error('WebSocket connection failed:', error);
            throw error;
        }
    }

    disconnect(code = 1000, reason = 'Client disconnect') {
        console.log('Disconnecting WebSocket:', reason);
        
        this.isReconnecting = false;
        this.clearTimers();
        
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.close(code, reason);
        }
        
        this.handleDisconnection();
    }

    reconnect() {
        if (this.isReconnecting) return;
        
        console.log('Attempting WebSocket reconnection...');
        
        this.disconnect(1000, 'Reconnecting');
        
        setTimeout(() => {
            if (this.reconnectAttempts < this.config.maxReconnectAttempts) {
                this.connect();
            } else {
                console.error('Max reconnection attempts reached');
                this.emit('maxReconnectAttemptsReached');
            }
        }, this.config.reconnectInterval);
    }

    setupSocketEventHandlers() {
        if (!this.socket) return;

        this.socket.onopen = (event) => {
            console.log('WebSocket connected');
            
            this.isConnected = true;
            this.isReconnecting = false;
            this.reconnectAttempts = 0;
            this.connectionId = this.generateConnectionId();
            this.metrics.connectTime = Date.now();
            this.metrics.reconnectCount++;
            
            // Start heartbeat
            this.startHeartbeat();
            
            // Process queued messages
            this.processMessageQueue();
            
            // Emit connection event
            this.emit('connected', {
                connectionId: this.connectionId,
                reconnectCount: this.metrics.reconnectCount
            });
        };

        this.socket.onmessage = (event) => {
            this.handleIncomingMessage(event);
        };

        this.socket.onclose = (event) => {
            console.log('WebSocket disconnected:', event.code, event.reason);
            
            this.handleDisconnection();
            
            // Attempt reconnection if enabled and not a normal close
            if (this.config.enableAutoReconnect && event.code !== 1000 && !this.isReconnecting) {
                this.scheduleReconnection();
            }
            
            this.emit('disconnected', {
                code: event.code,
                reason: event.reason,
                wasClean: event.wasClean
            });
        };

        this.socket.onerror = (error) => {
            console.error('WebSocket error:', error);
            
            this.emit('error', {
                error: error,
                connectionId: this.connectionId
            });
        };
    }

    handleDisconnection() {
        this.isConnected = false;
        this.metrics.disconnectTime = Date.now();
        this.clearTimers();
        
        // Clear response callbacks with timeout error
        this.responseCallbacks.forEach((callback, messageId) => {
            callback({
                error: 'Connection lost',
                type: 'connection_error'
            });
        });
        this.responseCallbacks.clear();
    }

    scheduleReconnection() {
        this.reconnectAttempts++;
        const delay = Math.min(
            this.config.reconnectInterval * Math.pow(2, this.reconnectAttempts - 1),
            30000 // Max 30 seconds
        );
        
        console.log(`Scheduling reconnection attempt ${this.reconnectAttempts}/${this.config.maxReconnectAttempts} in ${delay}ms`);
        
        this.reconnectTimer = setTimeout(() => {
            this.reconnect();
        }, delay);
    }

    waitForConnection(timeout = 10000) {
        return new Promise((resolve, reject) => {
            if (this.isConnected) {
                resolve();
                return;
            }

            const connectHandler = () => {
                cleanup();
                resolve();
            };

            const errorHandler = (event) => {
                cleanup();
                reject(new Error(`WebSocket connection failed: ${event.detail?.error?.message || 'Unknown error'}`));
            };

            const timeoutId = setTimeout(() => {
                cleanup();
                reject(new Error('WebSocket connection timeout'));
            }, timeout);

            const cleanup = () => {
                clearTimeout(timeoutId);
                this.off('connected', connectHandler);
                this.off('error', errorHandler);
            };

            this.on('connected', connectHandler);
            this.on('error', errorHandler);
        });
    }

    // Message Handling
    send(data, options = {}) {
        const message = {
            id: options.id || this.generateMessageId(),
            type: options.type || 'message',
            data: data,
            timestamp: Date.now()
        };

        if (this.isConnected && this.socket.readyState === WebSocket.OPEN) {
            try {
                this.socket.send(JSON.stringify(message));
                this.metrics.messagesSent++;
                
                // Handle response callback if provided
                if (options.callback && typeof options.callback === 'function') {
                    this.responseCallbacks.set(message.id, options.callback);
                    
                    // Set timeout for response
                    setTimeout(() => {
                        if (this.responseCallbacks.has(message.id)) {
                            this.responseCallbacks.delete(message.id);
                            options.callback({
                                error: 'Response timeout',
                                type: 'timeout'
                            });
                        }
                    }, options.timeout || 30000);
                }
                
                console.log('Message sent:', message.id);
                return message.id;
                
            } catch (error) {
                console.error('Failed to send message:', error);
                throw error;
            }
        } else {
            // Queue message if connection is not available
            if (this.config.enableMessageQueue) {
                this.queueMessage(message, options);
                return message.id;
            } else {
                throw new Error('WebSocket is not connected');
            }
        }
    }

    sendAndWait(data, options = {}) {
        return new Promise((resolve, reject) => {
            try {
                this.send(data, {
                    ...options,
                    callback: (response) => {
                        if (response.error) {
                            reject(new Error(response.error));
                        } else {
                            resolve(response);
                        }
                    }
                });
            } catch (error) {
                reject(error);
            }
        });
    }

    queueMessage(message, options) {
        if (this.messageQueue.length >= this.config.maxQueueSize) {
            // Remove oldest message
            const removed = this.messageQueue.shift();
            console.warn('Message queue full, removed oldest message:', removed.message.id);
        }
        
        this.messageQueue.push({ message, options });
        console.log(`Message queued: ${message.id} (queue size: ${this.messageQueue.length})`);
    }

    processMessageQueue() {
        if (!this.isConnected || this.messageQueue.length === 0) return;
        
        console.log(`Processing ${this.messageQueue.length} queued messages`);
        
        const queuedMessages = [...this.messageQueue];
        this.messageQueue = [];
        
        queuedMessages.forEach(({ message, options }) => {
            try {
                this.send(message.data, { ...options, id: message.id });
            } catch (error) {
                console.error('Failed to send queued message:', message.id, error);
                // Re-queue if it fails
                this.queueMessage(message, options);
            }
        });
    }

    handleIncomingMessage(event) {
        try {
            this.metrics.messagesReceived++;
            
            const message = JSON.parse(event.data);
            console.log('Message received:', message.type || 'unknown', message.id);
            
            // Handle response messages
            if (message.responseId && this.responseCallbacks.has(message.responseId)) {
                const callback = this.responseCallbacks.get(message.responseId);
                this.responseCallbacks.delete(message.responseId);
                callback(message);
                return;
            }
            
            // Handle heartbeat responses
            if (message.type === 'heartbeat_response') {
                this.handleHeartbeatResponse(message);
                return;
            }
            
            // Handle other message types
            const handler = this.messageHandlers.get(message.type);
            if (handler) {
                handler(message);
            }
            
            // Emit generic message event
            this.emit('message', message);
            
            // Emit specific message type event
            if (message.type) {
                this.emit(`message:${message.type}`, message);
            }
            
        } catch (error) {
            console.error('Failed to handle incoming message:', error);
            this.emit('messageError', { error, rawData: event.data });
        }
    }

    // Message Handlers
    addMessageHandler(type, handler) {
        this.messageHandlers.set(type, handler);
    }

    removeMessageHandler(type) {
        this.messageHandlers.delete(type);
    }

    setupDefaultHandlers() {
        // Connection info handler
        this.addMessageHandler('connection_info', (message) => {
            console.log('Connection info received:', message.data);
        });

        // Error handler
        this.addMessageHandler('error', (message) => {
            console.error('Server error:', message.data);
            this.emit('serverError', message.data);
        });

        // Notification handler
        this.addMessageHandler('notification', (message) => {
            console.log('Notification:', message.data);
            this.emit('notification', message.data);
        });
    }

    // Heartbeat Management
    startHeartbeat() {
        if (!this.config.enableHeartbeat) return;
        
        this.clearHeartbeat();
        
        this.heartbeatTimer = setInterval(() => {
            this.sendHeartbeat();
        }, this.config.heartbeatInterval);
        
        console.log('Heartbeat started');
    }

    clearHeartbeat() {
        if (this.heartbeatTimer) {
            clearInterval(this.heartbeatTimer);
            this.heartbeatTimer = null;
        }
    }

    sendHeartbeat() {
        if (!this.isConnected) return;
        
        const heartbeatTime = Date.now();
        
        this.send({
            type: 'heartbeat',
            timestamp: heartbeatTime
        }, {
            type: 'heartbeat',
            callback: (response) => {
                if (!response.error) {
                    this.metrics.latency = Date.now() - heartbeatTime;
                    this.metrics.lastHeartbeat = Date.now();
                }
            }
        });
    }

    handleHeartbeatResponse(message) {
        const now = Date.now();
        if (message.timestamp) {
            this.metrics.latency = now - message.timestamp;
        }
        this.metrics.lastHeartbeat = now;
        
        this.emit('heartbeat', {
            latency: this.metrics.latency,
            timestamp: now
        });
    }

    // Event Management
    on(event, handler) {
        if (!this.eventListeners.has(event)) {
            this.eventListeners.set(event, []);
        }
        this.eventListeners.get(event).push(handler);
    }

    off(event, handler) {
        const handlers = this.eventListeners.get(event);
        if (handlers) {
            const index = handlers.indexOf(handler);
            if (index > -1) {
                handlers.splice(index, 1);
            }
        }
    }

    emit(event, data = null) {
        const handlers = this.eventListeners.get(event);
        if (handlers) {
            handlers.forEach(handler => {
                try {
                    handler({ detail: data, type: event });
                } catch (error) {
                    console.error(`Error in event handler for ${event}:`, error);
                }
            });
        }
    }

    // Page Visibility Handling
    setupVisibilityHandling() {
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                // Page hidden - reduce heartbeat frequency
                if (this.heartbeatTimer && this.config.enableHeartbeat) {
                    this.clearHeartbeat();
                    this.heartbeatTimer = setInterval(() => {
                        this.sendHeartbeat();
                    }, this.config.heartbeatInterval * 2); // Double the interval
                }
            } else {
                // Page visible - restore normal heartbeat
                if (this.config.enableHeartbeat) {
                    this.startHeartbeat();
                }
                
                // Check connection status
                if (!this.isConnected && this.config.enableAutoReconnect) {
                    this.reconnect();
                }
            }
        });
    }

    // Utility Methods
    clearTimers() {
        this.clearHeartbeat();
        
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }
    }

    generateConnectionId() {
        return `conn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    generateMessageId() {
        return `msg_${++this.messageId}_${Date.now()}`;
    }

    // Status and Metrics
    getStatus() {
        return {
            isConnected: this.isConnected,
            isReconnecting: this.isReconnecting,
            reconnectAttempts: this.reconnectAttempts,
            connectionId: this.connectionId,
            queueSize: this.messageQueue.length,
            readyState: this.socket ? this.socket.readyState : WebSocket.CLOSED,
            metrics: { ...this.metrics }
        };
    }

    getMetrics() {
        return {
            ...this.metrics,
            uptime: this.metrics.connectTime ? Date.now() - this.metrics.connectTime : 0,
            queueSize: this.messageQueue.length,
            handlerCount: this.messageHandlers.size,
            listenerCount: Array.from(this.eventListeners.values()).reduce((total, handlers) => total + handlers.length, 0)
        };
    }

    // Cleanup
    destroy() {
        console.log('Destroying WebSocket client');
        
        this.disconnect(1000, 'Client destroyed');
        this.eventListeners.clear();
        this.messageHandlers.clear();
        this.responseCallbacks.clear();
        this.messageQueue = [];
    }
}

// WebSocket ready states for reference
WebSocketClient.CONNECTING = 0;
WebSocketClient.OPEN = 1;
WebSocketClient.CLOSING = 2;
WebSocketClient.CLOSED = 3;

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = WebSocketClient;
}

// Global access
window.WebSocketClient = WebSocketClient;