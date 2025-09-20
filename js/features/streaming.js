/**
 * Streaming Response Module
 * Real-time streaming responses with Server-Sent Events, WebSocket support, and progressive loading
 */

class StreamingEngine {
    constructor(config) {
        this.config = config;
        this.eventSource = null;
        this.webSocket = null;
        this.isStreaming = false;
        this.streamType = 'sse'; // 'sse' or 'websocket'
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectDelay = 1000;
        this.streamBuffer = [];
        this.messageQueue = [];
        this.heartbeatInterval = null;
        this.connectionTimeout = null;
        
        // Streaming settings
        this.settings = {
            autoReconnect: true,
            heartbeatInterval: 30000, // 30 seconds
            connectionTimeout: 60000, // 60 seconds
            bufferSize: 1000,
            chunkDelay: 50, // ms between chunks for smooth rendering
            enableCompression: true,
            enableHeartbeat: true
        };

        // Performance metrics
        this.metrics = {
            startTime: null,
            endTime: null,
            bytesReceived: 0,
            chunksReceived: 0,
            averageChunkSize: 0,
            connectionLatency: 0,
            reconnectionCount: 0
        };

        this.init();
    }

    async init() {
        try {
            console.log('Initializing Streaming Engine...');
            
            // Load settings
            this.loadSettings();
            
            // Setup event listeners
            this.setupEventListeners();
            
            // Check WebSocket support
            this.checkWebSocketSupport();
            
            console.log('Streaming Engine initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize Streaming Engine:', error);
            throw error;
        }
    }

    checkWebSocketSupport() {
        const wsSupported = typeof WebSocket !== 'undefined';
        const sseSupported = typeof EventSource !== 'undefined';
        
        console.log('Streaming support:', { 
            webSocket: wsSupported, 
            serverSentEvents: sseSupported 
        });
        
        // Prefer WebSocket if available, fallback to SSE
        if (wsSupported && this.config.preferWebSocket) {
            this.streamType = 'websocket';
        } else if (sseSupported) {
            this.streamType = 'sse';
        } else {
            throw new Error('No streaming technology supported');
        }
    }

    setupEventListeners() {
        // Handle page visibility for connection management
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && this.isStreaming) {
                this.handlePageHidden();
            } else if (!document.hidden && this.reconnectAttempts > 0) {
                this.handlePageVisible();
            }
        });

        // Handle online/offline events
        window.addEventListener('online', () => {
            if (this.reconnectAttempts > 0) {
                console.log('Connection restored, attempting reconnect');
                this.reconnect();
            }
        });

        window.addEventListener('offline', () => {
            console.log('Connection lost');
            this.handleConnectionLoss();
        });
    }

    async startStreaming(endpoint, params = {}) {
        if (this.isStreaming) {
            throw new Error('Already streaming');
        }

        try {
            console.log(`Starting ${this.streamType} streaming to:`, endpoint);
            
            this.resetMetrics();
            this.isStreaming = true;
            this.metrics.startTime = Date.now();
            
            // Clear any existing connections
            this.cleanup();
            
            if (this.streamType === 'websocket') {
                await this.startWebSocketStreaming(endpoint, params);
            } else {
                await this.startSSEStreaming(endpoint, params);
            }
            
            // Setup connection timeout
            this.setupConnectionTimeout();
            
            // Start heartbeat if enabled
            if (this.settings.enableHeartbeat) {
                this.startHeartbeat();
            }
            
            // Dispatch streaming started event
            document.dispatchEvent(new CustomEvent('streamingStarted', {
                detail: { 
                    type: this.streamType, 
                    endpoint, 
                    params 
                }
            }));
            
        } catch (error) {
            this.isStreaming = false;
            console.error('Failed to start streaming:', error);
            throw error;
        }
    }

    async startWebSocketStreaming(endpoint, params) {
        return new Promise((resolve, reject) => {
            try {
                // Build WebSocket URL
                const wsUrl = this.buildWebSocketURL(endpoint, params);
                this.webSocket = new WebSocket(wsUrl);
                
                this.webSocket.onopen = (event) => {
                    console.log('WebSocket connection established');
                    this.reconnectAttempts = 0;
                    this.metrics.connectionLatency = Date.now() - this.metrics.startTime;
                    resolve();
                };
                
                this.webSocket.onmessage = (event) => {
                    this.handleWebSocketMessage(event);
                };
                
                this.webSocket.onerror = (error) => {
                    console.error('WebSocket error:', error);
                    this.handleStreamError(error);
                    if (!this.reconnectAttempts) reject(error);
                };
                
                this.webSocket.onclose = (event) => {
                    console.log('WebSocket connection closed:', event.code, event.reason);
                    this.handleConnectionClose(event);
                };
                
            } catch (error) {
                reject(error);
            }
        });
    }

    async startSSEStreaming(endpoint, params) {
        return new Promise((resolve, reject) => {
            try {
                // Build SSE URL
                const sseUrl = this.buildSSEURL(endpoint, params);
                this.eventSource = new EventSource(sseUrl);
                
                this.eventSource.onopen = (event) => {
                    console.log('SSE connection established');
                    this.reconnectAttempts = 0;
                    this.metrics.connectionLatency = Date.now() - this.metrics.startTime;
                    resolve();
                };
                
                this.eventSource.onmessage = (event) => {
                    this.handleSSEMessage(event);
                };
                
                this.eventSource.onerror = (error) => {
                    console.error('SSE error:', error);
                    this.handleStreamError(error);
                    if (!this.reconnectAttempts) reject(error);
                };
                
                // Handle custom event types
                this.setupSSEEventHandlers();
                
            } catch (error) {
                reject(error);
            }
        });
    }

    setupSSEEventHandlers() {
        if (!this.eventSource) return;
        
        // Handle different message types
        this.eventSource.addEventListener('chunk', (event) => {
            this.handleSSEMessage(event, 'chunk');
        });
        
        this.eventSource.addEventListener('complete', (event) => {
            this.handleSSEMessage(event, 'complete');
        });
        
        this.eventSource.addEventListener('error', (event) => {
            this.handleSSEMessage(event, 'error');
        });
        
        this.eventSource.addEventListener('heartbeat', (event) => {
            this.handleHeartbeat(event);
        });
    }

    handleWebSocketMessage(event) {
        try {
            const data = JSON.parse(event.data);
            this.processStreamMessage(data);
            
        } catch (error) {
            console.error('Failed to parse WebSocket message:', error);
            this.processStreamMessage({ type: 'raw', content: event.data });
        }
    }

    handleSSEMessage(event, eventType = null) {
        try {
            const data = JSON.parse(event.data);
            data.eventType = eventType || 'message';
            this.processStreamMessage(data);
            
        } catch (error) {
            console.error('Failed to parse SSE message:', error);
            this.processStreamMessage({ 
                type: 'raw', 
                content: event.data, 
                eventType: eventType || 'message' 
            });
        }
    }

    processStreamMessage(data) {
        try {
            // Update metrics
            this.updateMetrics(data);
            
            // Add to buffer
            this.streamBuffer.push(data);
            
            // Process based on message type
            switch (data.type) {
                case 'chunk':
                    this.handleChunk(data);
                    break;
                    
                case 'complete':
                    this.handleStreamComplete(data);
                    break;
                    
                case 'error':
                    this.handleStreamError(data);
                    break;
                    
                case 'heartbeat':
                    this.handleHeartbeat(data);
                    break;
                    
                case 'metadata':
                    this.handleMetadata(data);
                    break;
                    
                default:
                    this.handleGenericMessage(data);
                    break;
            }
            
        } catch (error) {
            console.error('Failed to process stream message:', error);
        }
    }

    handleChunk(data) {
        // Dispatch chunk received event
        document.dispatchEvent(new CustomEvent('streamingChunk', {
            detail: {
                content: data.content,
                index: data.index,
                timestamp: Date.now(),
                metadata: data.metadata
            }
        }));
        
        // Add to message queue for progressive rendering
        this.messageQueue.push(data);
        this.processMessageQueue();
    }

    handleStreamComplete(data) {
        this.metrics.endTime = Date.now();
        this.isStreaming = false;
        
        console.log('Stream completed');
        
        // Process final metadata
        const streamMetrics = this.getStreamMetrics();
        
        // Dispatch completion event
        document.dispatchEvent(new CustomEvent('streamingComplete', {
            detail: {
                finalContent: data.content,
                metadata: data.metadata,
                metrics: streamMetrics,
                buffer: this.streamBuffer
            }
        }));
        
        this.cleanup();
    }

    handleStreamError(error) {
        console.error('Stream error:', error);
        
        // Dispatch error event
        document.dispatchEvent(new CustomEvent('streamingError', {
            detail: {
                error: error,
                metrics: this.getStreamMetrics(),
                reconnectAttempts: this.reconnectAttempts
            }
        }));
        
        // Attempt reconnection if enabled
        if (this.settings.autoReconnect && this.reconnectAttempts < this.maxReconnectAttempts) {
            this.attemptReconnection();
        } else {
            this.isStreaming = false;
            this.cleanup();
        }
    }

    handleHeartbeat(data) {
        console.log('Heartbeat received');
        
        // Reset connection timeout
        this.resetConnectionTimeout();
        
        // Dispatch heartbeat event
        document.dispatchEvent(new CustomEvent('streamingHeartbeat', {
            detail: { timestamp: Date.now(), data }
        }));
    }

    handleMetadata(data) {
        // Dispatch metadata event
        document.dispatchEvent(new CustomEvent('streamingMetadata', {
            detail: { metadata: data.metadata }
        }));
    }

    handleGenericMessage(data) {
        // Dispatch generic message event
        document.dispatchEvent(new CustomEvent('streamingMessage', {
            detail: { data }
        }));
    }

    processMessageQueue() {
        if (this.messageQueue.length === 0) return;
        
        // Process messages with delay for smooth rendering
        const processNext = () => {
            if (this.messageQueue.length > 0) {
                const message = this.messageQueue.shift();
                
                document.dispatchEvent(new CustomEvent('streamingProgressiveUpdate', {
                    detail: {
                        content: message.content,
                        queueLength: this.messageQueue.length
                    }
                }));
                
                if (this.messageQueue.length > 0) {
                    setTimeout(processNext, this.settings.chunkDelay);
                }
            }
        };
        
        processNext();
    }

    attemptReconnection() {
        this.reconnectAttempts++;
        const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1); // Exponential backoff
        
        console.log(`Attempting reconnection ${this.reconnectAttempts}/${this.maxReconnectAttempts} in ${delay}ms`);
        
        setTimeout(() => {
            this.reconnect();
        }, delay);
    }

    async reconnect() {
        try {
            this.cleanup();
            
            // Get last endpoint and params from the most recent connection
            const lastConnection = this.getLastConnectionInfo();
            if (lastConnection) {
                await this.startStreaming(lastConnection.endpoint, lastConnection.params);
                
                this.metrics.reconnectionCount++;
                
                document.dispatchEvent(new CustomEvent('streamingReconnected', {
                    detail: { 
                        attempts: this.reconnectAttempts,
                        totalReconnections: this.metrics.reconnectionCount
                    }
                }));
            }
            
        } catch (error) {
            console.error('Reconnection failed:', error);
            
            if (this.reconnectAttempts < this.maxReconnectAttempts) {
                this.attemptReconnection();
            } else {
                this.isStreaming = false;
                this.cleanup();
                
                document.dispatchEvent(new CustomEvent('streamingReconnectionFailed', {
                    detail: { 
                        attempts: this.reconnectAttempts,
                        error
                    }
                }));
            }
        }
    }

    stopStreaming() {
        if (!this.isStreaming) return;
        
        console.log('Stopping streaming');
        
        this.isStreaming = false;
        this.cleanup();
        
        document.dispatchEvent(new CustomEvent('streamingStopped', {
            detail: { metrics: this.getStreamMetrics() }
        }));
    }

    cleanup() {
        // Close WebSocket connection
        if (this.webSocket) {
            this.webSocket.close();
            this.webSocket = null;
        }
        
        // Close EventSource connection
        if (this.eventSource) {
            this.eventSource.close();
            this.eventSource = null;
        }
        
        // Clear timeouts and intervals
        if (this.heartbeatInterval) {
            clearInterval(this.heartbeatInterval);
            this.heartbeatInterval = null;
        }
        
        if (this.connectionTimeout) {
            clearTimeout(this.connectionTimeout);
            this.connectionTimeout = null;
        }
    }

    setupConnectionTimeout() {
        if (this.connectionTimeout) {
            clearTimeout(this.connectionTimeout);
        }
        
        this.connectionTimeout = setTimeout(() => {
            console.warn('Connection timeout');
            this.handleStreamError(new Error('Connection timeout'));
        }, this.settings.connectionTimeout);
    }

    resetConnectionTimeout() {
        this.setupConnectionTimeout();
    }

    startHeartbeat() {
        if (this.heartbeatInterval) {
            clearInterval(this.heartbeatInterval);
        }
        
        this.heartbeatInterval = setInterval(() => {
            this.sendHeartbeat();
        }, this.settings.heartbeatInterval);
    }

    sendHeartbeat() {
        if (this.webSocket && this.webSocket.readyState === WebSocket.OPEN) {
            this.webSocket.send(JSON.stringify({ type: 'heartbeat', timestamp: Date.now() }));
        }
    }

    handlePageHidden() {
        if (this.isStreaming && this.settings.autoReconnect) {
            console.log('Page hidden, maintaining connection');
            // Keep connection alive but reduce heartbeat frequency
            if (this.heartbeatInterval) {
                clearInterval(this.heartbeatInterval);
                this.heartbeatInterval = setInterval(() => {
                    this.sendHeartbeat();
                }, this.settings.heartbeatInterval * 2);
            }
        }
    }

    handlePageVisible() {
        if (this.isStreaming) {
            console.log('Page visible, resuming normal operation');
            // Resume normal heartbeat frequency
            this.startHeartbeat();
        }
    }

    handleConnectionLoss() {
        if (this.isStreaming) {
            this.handleStreamError(new Error('Connection lost'));
        }
    }

    handleConnectionClose(event) {
        this.isStreaming = false;
        
        if (event.code !== 1000 && this.settings.autoReconnect) {
            // Unexpected close, attempt reconnection
            this.attemptReconnection();
        }
    }

    buildWebSocketURL(endpoint, params) {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const host = window.location.host;
        const queryString = new URLSearchParams(params).toString();
        
        return `${protocol}//${host}${endpoint}${queryString ? '?' + queryString : ''}`;
    }

    buildSSEURL(endpoint, params) {
        const protocol = window.location.protocol;
        const host = window.location.host;
        const queryString = new URLSearchParams(params).toString();
        
        return `${protocol}//${host}${endpoint}${queryString ? '?' + queryString : ''}`;
    }

    updateMetrics(data) {
        this.metrics.chunksReceived++;
        
        if (data.content) {
            const contentSize = new Blob([data.content]).size;
            this.metrics.bytesReceived += contentSize;
            this.metrics.averageChunkSize = this.metrics.bytesReceived / this.metrics.chunksReceived;
        }
    }

    getStreamMetrics() {
        const duration = this.metrics.endTime ? 
            (this.metrics.endTime - this.metrics.startTime) : 
            (Date.now() - this.metrics.startTime);
            
        return {
            ...this.metrics,
            duration,
            throughput: this.metrics.bytesReceived / (duration / 1000), // bytes per second
            chunkRate: this.metrics.chunksReceived / (duration / 1000) // chunks per second
        };
    }

    getLastConnectionInfo() {
        // This would typically be stored during connection establishment
        // For now, return null - implement based on your needs
        return null;
    }

    updateSettings(newSettings) {
        this.settings = { ...this.settings, ...newSettings };
        this.saveSettings();
    }

    loadSettings() {
        try {
            const saved = localStorage.getItem('streaming_settings');
            if (saved) {
                this.settings = { ...this.settings, ...JSON.parse(saved) };
            }
        } catch (error) {
            console.warn('Failed to load streaming settings:', error);
        }
    }

    saveSettings() {
        try {
            localStorage.setItem('streaming_settings', JSON.stringify(this.settings));
        } catch (error) {
            console.warn('Failed to save streaming settings:', error);
        }
    }

    getStatus() {
        return {
            isStreaming: this.isStreaming,
            streamType: this.streamType,
            reconnectAttempts: this.reconnectAttempts,
            bufferSize: this.streamBuffer.length,
            queueSize: this.messageQueue.length,
            metrics: this.getStreamMetrics(),
            settings: this.settings
        };
    }
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = StreamingEngine;
}

// Global access
window.StreamingEngine = StreamingEngine;