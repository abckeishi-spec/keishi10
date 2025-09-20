/**
 * Chat Interface Component
 * Advanced chat UI with message rendering, typing indicators, and real-time updates
 */

class ChatInterface {
    constructor(container, options = {}) {
        this.container = container;
        this.options = {
            maxMessages: 100,
            autoScroll: true,
            showTimestamps: true,
            enableMarkdown: true,
            enableCodeHighlighting: true,
            enableEmotionIndicators: true,
            enableVoicePlayback: true,
            animationDuration: 300,
            typingSpeed: 50,
            ...options
        };
        
        this.messages = [];
        this.isTyping = false;
        this.currentUser = 'user';
        this.participants = new Map();
        this.messageTemplates = new Map();
        this.customRenderers = new Map();
        this.eventListeners = new Map();
        
        this.init();
    }

    init() {
        try {
            console.log('Initializing Chat Interface...');
            
            // Create chat structure
            this.createChatStructure();
            
            // Setup message templates
            this.setupMessageTemplates();
            
            // Setup custom renderers
            this.setupCustomRenderers();
            
            // Setup event listeners
            this.setupEventListeners();
            
            // Load chat history
            this.loadChatHistory();
            
            console.log('Chat Interface initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize Chat Interface:', error);
            throw error;
        }
    }

    createChatStructure() {
        this.container.innerHTML = `
            <div class="chat-header">
                <div class="chat-title">
                    <h3>AI Search Assistant</h3>
                    <div class="chat-status">
                        <span class="status-indicator" id="connectionStatus">●</span>
                        <span class="status-text">Ready</span>
                    </div>
                </div>
                <div class="chat-controls">
                    <button class="btn btn-icon" id="clearChatBtn" title="Clear Chat">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                        </svg>
                    </button>
                    <button class="btn btn-icon" id="exportChatBtn" title="Export Chat">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
                        </svg>
                    </button>
                    <button class="btn btn-icon" id="settingsBtn" title="Chat Settings">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="12" cy="12" r="3"/>
                            <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/>
                        </svg>
                    </button>
                </div>
            </div>

            <div class="chat-messages" id="chatMessages">
                <div class="welcome-message">
                    <div class="welcome-icon">🤖</div>
                    <h4>Welcome to AI Search Assistant!</h4>
                    <p>I'm here to help you with intelligent search across multiple AI models. You can:</p>
                    <ul>
                        <li>🔍 Ask questions in natural language</li>
                        <li>🎤 Use voice commands</li>
                        <li>📊 Get real-time streaming responses</li>
                        <li>😊 Emotion-aware interactions</li>
                    </ul>
                    <p class="welcome-tip">Try saying "Search for the latest AI developments" or click the microphone to start!</p>
                </div>
            </div>

            <div class="typing-indicator" id="typingIndicator" style="display: none;">
                <div class="typing-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                </div>
                <span class="typing-text">AI is thinking...</span>
            </div>

            <div class="chat-input-container">
                <div class="chat-input-wrapper">
                    <textarea 
                        class="chat-input" 
                        id="chatInput" 
                        placeholder="Type your question or use voice..." 
                        rows="1"
                        maxlength="2000"></textarea>
                    <div class="input-controls">
                        <button class="btn btn-icon voice-btn" id="voiceBtn" title="Voice Input">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3zM19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8"/>
                            </svg>
                        </button>
                        <button class="btn btn-icon attach-btn" id="attachBtn" title="Attach File">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66L9.64 16.2a2 2 0 01-2.83-2.83l8.49-8.49"/>
                            </svg>
                        </button>
                        <button class="btn btn-primary send-btn" id="sendBtn" title="Send Message">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <line x1="22" y1="2" x2="11" y2="13"/>
                                <polygon points="22,2 15,22 11,13 2,9"/>
                            </svg>
                        </button>
                    </div>
                </div>
                <div class="input-status">
                    <span class="char-count">0/2000</span>
                    <span class="input-mode">Text Mode</span>
                </div>
            </div>
        `;

        // Cache DOM elements
        this.messagesContainer = this.container.querySelector('#chatMessages');
        this.chatInput = this.container.querySelector('#chatInput');
        this.sendBtn = this.container.querySelector('#sendBtn');
        this.voiceBtn = this.container.querySelector('#voiceBtn');
        this.attachBtn = this.container.querySelector('#attachBtn');
        this.clearBtn = this.container.querySelector('#clearChatBtn');
        this.exportBtn = this.container.querySelector('#exportChatBtn');
        this.settingsBtn = this.container.querySelector('#settingsBtn');
        this.typingIndicator = this.container.querySelector('#typingIndicator');
        this.connectionStatus = this.container.querySelector('#connectionStatus');
        this.statusText = this.container.querySelector('.status-text');
        this.charCount = this.container.querySelector('.char-count');
        this.inputMode = this.container.querySelector('.input-mode');
    }

    setupMessageTemplates() {
        // User message template
        this.messageTemplates.set('user', (message) => `
            <div class="message user-message" data-id="${message.id}" data-timestamp="${message.timestamp}">
                <div class="message-avatar">
                    <div class="avatar-icon">👤</div>
                </div>
                <div class="message-content">
                    <div class="message-header">
                        <span class="message-sender">You</span>
                        ${this.options.showTimestamps ? `<span class="message-time">${this.formatTime(message.timestamp)}</span>` : ''}
                    </div>
                    <div class="message-text">${this.renderMessageContent(message.content, message.type)}</div>
                    ${message.emotion ? this.renderEmotionIndicator(message.emotion) : ''}
                </div>
                <div class="message-actions">
                    <button class="btn btn-icon copy-btn" title="Copy Message" data-content="${this.escapeHtml(message.content)}">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
                        </svg>
                    </button>
                </div>
            </div>
        `);

        // AI message template
        this.messageTemplates.set('ai', (message) => `
            <div class="message ai-message" data-id="${message.id}" data-timestamp="${message.timestamp}">
                <div class="message-avatar">
                    <div class="avatar-icon ai-avatar">🤖</div>
                </div>
                <div class="message-content">
                    <div class="message-header">
                        <span class="message-sender">
                            AI Assistant
                            ${message.model ? `<span class="model-badge">${message.model}</span>` : ''}
                        </span>
                        ${this.options.showTimestamps ? `<span class="message-time">${this.formatTime(message.timestamp)}</span>` : ''}
                    </div>
                    <div class="message-text">${this.renderMessageContent(message.content, message.type)}</div>
                    ${message.emotion ? this.renderEmotionIndicator(message.emotion) : ''}
                    ${message.metadata ? this.renderMessageMetadata(message.metadata) : ''}
                </div>
                <div class="message-actions">
                    ${this.options.enableVoicePlayback ? `
                        <button class="btn btn-icon voice-play-btn" title="Play with Voice" data-text="${this.escapeHtml(message.content)}">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polygon points="11,5 6,9 2,9 2,15 6,15 11,19"/>
                                <path d="M19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.07"/>
                            </svg>
                        </button>
                    ` : ''}
                    <button class="btn btn-icon copy-btn" title="Copy Message" data-content="${this.escapeHtml(message.content)}">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
                        </svg>
                    </button>
                    <button class="btn btn-icon regenerate-btn" title="Regenerate Response" data-query="${this.escapeHtml(message.originalQuery || '')}">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="23,4 23,10 17,10"/>
                            <path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/>
                        </svg>
                    </button>
                </div>
            </div>
        `);

        // System message template
        this.messageTemplates.set('system', (message) => `
            <div class="message system-message" data-id="${message.id}" data-timestamp="${message.timestamp}">
                <div class="system-content">
                    <span class="system-icon">${message.icon || 'ℹ️'}</span>
                    <span class="system-text">${message.content}</span>
                    ${this.options.showTimestamps ? `<span class="system-time">${this.formatTime(message.timestamp)}</span>` : ''}
                </div>
            </div>
        `);

        // Streaming message template
        this.messageTemplates.set('streaming', (message) => `
            <div class="message ai-message streaming-message" data-id="${message.id}" data-timestamp="${message.timestamp}">
                <div class="message-avatar">
                    <div class="avatar-icon ai-avatar streaming">🤖</div>
                </div>
                <div class="message-content">
                    <div class="message-header">
                        <span class="message-sender">
                            AI Assistant
                            <span class="streaming-indicator">●</span>
                        </span>
                        <span class="message-time">${this.formatTime(message.timestamp)}</span>
                    </div>
                    <div class="message-text streaming-text" id="streaming-${message.id}">
                        <span class="streaming-cursor">|</span>
                    </div>
                </div>
            </div>
        `);
    }

    setupCustomRenderers() {
        // Markdown renderer
        this.customRenderers.set('markdown', (content) => {
            if (!this.options.enableMarkdown) return content;
            
            // Basic markdown rendering (simplified)
            return content
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                .replace(/\*(.*?)\*/g, '<em>$1</em>')
                .replace(/`(.*?)`/g, '<code>$1</code>')
                .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
                .replace(/\n/g, '<br>');
        });

        // Code highlighting renderer
        this.customRenderers.set('code', (content) => {
            if (!this.options.enableCodeHighlighting) return content;
            
            // Basic code block detection and highlighting
            return content.replace(/```(\w+)?\n([\s\S]*?)```/g, (match, lang, code) => {
                const language = lang || 'text';
                return `<div class="code-block">
                    <div class="code-header">
                        <span class="code-language">${language}</span>
                        <button class="btn btn-sm copy-code-btn" data-code="${this.escapeHtml(code)}">Copy</button>
                    </div>
                    <pre><code class="language-${language}">${this.escapeHtml(code)}</code></pre>
                </div>`;
            });
        });
    }

    setupEventListeners() {
        // Send message on Enter (Shift+Enter for new line)
        this.chatInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        // Auto-resize textarea
        this.chatInput.addEventListener('input', () => {
            this.autoResizeTextarea();
            this.updateCharCount();
        });

        // Send button click
        this.sendBtn.addEventListener('click', () => {
            this.sendMessage();
        });

        // Voice button click
        this.voiceBtn.addEventListener('click', () => {
            this.toggleVoiceMode();
        });

        // Attach button click
        this.attachBtn.addEventListener('click', () => {
            this.openFileDialog();
        });

        // Clear chat button
        this.clearBtn.addEventListener('click', () => {
            this.clearChat();
        });

        // Export chat button
        this.exportBtn.addEventListener('click', () => {
            this.exportChat();
        });

        // Settings button
        this.settingsBtn.addEventListener('click', () => {
            this.openSettings();
        });

        // Message action buttons (event delegation)
        this.messagesContainer.addEventListener('click', (e) => {
            const button = e.target.closest('button');
            if (!button) return;

            if (button.classList.contains('copy-btn')) {
                this.copyToClipboard(button.dataset.content);
            } else if (button.classList.contains('voice-play-btn')) {
                this.playMessageWithVoice(button.dataset.text);
            } else if (button.classList.contains('regenerate-btn')) {
                this.regenerateResponse(button.dataset.query);
            } else if (button.classList.contains('copy-code-btn')) {
                this.copyToClipboard(button.dataset.code);
            }
        });

        // External events
        this.addEventListener('streamingChunk', (event) => {
            this.handleStreamingChunk(event.detail);
        });

        this.addEventListener('streamingComplete', (event) => {
            this.handleStreamingComplete(event.detail);
        });

        this.addEventListener('emotionAnalyzed', (event) => {
            this.handleEmotionAnalyzed(event.detail);
        });

        this.addEventListener('voiceRecognitionUpdate', (event) => {
            this.handleVoiceUpdate(event.detail);
        });
    }

    addEventListener(eventType, handler) {
        if (!this.eventListeners.has(eventType)) {
            this.eventListeners.set(eventType, []);
        }
        this.eventListeners.get(eventType).push(handler);
        document.addEventListener(eventType, handler);
    }

    sendMessage() {
        const content = this.chatInput.value.trim();
        if (!content) return;

        // Create user message
        const userMessage = {
            id: this.generateMessageId(),
            type: 'user',
            sender: this.currentUser,
            content: content,
            timestamp: Date.now()
        };

        // Add user message to chat
        this.addMessage(userMessage);

        // Clear input
        this.chatInput.value = '';
        this.updateCharCount();
        this.autoResizeTextarea();

        // Dispatch search event
        document.dispatchEvent(new CustomEvent('chatMessageSent', {
            detail: { message: userMessage }
        }));

        // Show typing indicator
        this.showTypingIndicator();
    }

    addMessage(message, animate = true) {
        try {
            // Add to messages array
            this.messages.push(message);

            // Limit message history
            if (this.messages.length > this.options.maxMessages) {
                this.messages = this.messages.slice(-this.options.maxMessages);
                this.removeOldMessages();
            }

            // Render message
            const messageElement = this.renderMessage(message);
            
            // Add to DOM
            if (animate) {
                messageElement.style.opacity = '0';
                messageElement.style.transform = 'translateY(20px)';
                this.messagesContainer.appendChild(messageElement);
                
                // Animate in
                requestAnimationFrame(() => {
                    messageElement.style.transition = `opacity ${this.options.animationDuration}ms ease, transform ${this.options.animationDuration}ms ease`;
                    messageElement.style.opacity = '1';
                    messageElement.style.transform = 'translateY(0)';
                });
            } else {
                this.messagesContainer.appendChild(messageElement);
            }

            // Auto-scroll if enabled
            if (this.options.autoScroll) {
                this.scrollToBottom();
            }

            // Save to history
            this.saveChatHistory();

            return messageElement;

        } catch (error) {
            console.error('Failed to add message:', error);
        }
    }

    renderMessage(message) {
        const template = this.messageTemplates.get(message.type) || this.messageTemplates.get('system');
        const messageHtml = template(message);
        
        const messageElement = document.createElement('div');
        messageElement.innerHTML = messageHtml;
        
        return messageElement.firstElementChild;
    }

    renderMessageContent(content, type = 'text') {
        let rendered = content;
        
        // Apply custom renderers
        if (type === 'markdown' || this.options.enableMarkdown) {
            rendered = this.customRenderers.get('markdown')(rendered);
        }
        
        if (this.options.enableCodeHighlighting) {
            rendered = this.customRenderers.get('code')(rendered);
        }
        
        return rendered;
    }

    renderEmotionIndicator(emotion) {
        if (!this.options.enableEmotionIndicators || !emotion) return '';
        
        const emotionIcons = {
            joy: '😊', sadness: '😢', anger: '😠', fear: '😨',
            surprise: '😲', disgust: '🤢', neutral: '😐'
        };
        
        const icon = emotionIcons[emotion.primary] || '😐';
        const confidence = Math.round(emotion.confidence * 100);
        
        return `
            <div class="emotion-indicator" title="Emotion: ${emotion.primary} (${confidence}% confidence)">
                <span class="emotion-icon">${icon}</span>
                <span class="emotion-text">${emotion.primary}</span>
                <div class="emotion-confidence">
                    <div class="confidence-bar" style="width: ${confidence}%"></div>
                </div>
            </div>
        `;
    }

    renderMessageMetadata(metadata) {
        if (!metadata) return '';
        
        return `
            <div class="message-metadata">
                ${metadata.model ? `<span class="metadata-item">Model: ${metadata.model}</span>` : ''}
                ${metadata.responseTime ? `<span class="metadata-item">Response: ${metadata.responseTime}ms</span>` : ''}
                ${metadata.tokens ? `<span class="metadata-item">Tokens: ${metadata.tokens}</span>` : ''}
            </div>
        `;
    }

    showTypingIndicator() {
        this.isTyping = true;
        this.typingIndicator.style.display = 'block';
        this.scrollToBottom();
    }

    hideTypingIndicator() {
        this.isTyping = false;
        this.typingIndicator.style.display = 'none';
    }

    handleStreamingChunk(detail) {
        const { searchId, chunk } = detail;
        
        // Find or create streaming message
        let streamingMessage = this.messages.find(m => m.id === searchId && m.type === 'streaming');
        
        if (!streamingMessage) {
            streamingMessage = {
                id: searchId,
                type: 'streaming',
                sender: 'ai',
                content: '',
                timestamp: Date.now()
            };
            
            this.addMessage(streamingMessage, false);
            this.hideTypingIndicator();
        }
        
        // Update streaming content
        streamingMessage.content += chunk;
        
        // Update DOM
        const streamingElement = document.getElementById(`streaming-${searchId}`);
        if (streamingElement) {
            streamingElement.innerHTML = this.renderMessageContent(streamingMessage.content) + '<span class="streaming-cursor">|</span>';
            
            if (this.options.autoScroll) {
                this.scrollToBottom();
            }
        }
    }

    handleStreamingComplete(detail) {
        const { searchId, finalContent, metadata } = detail;
        
        // Find streaming message
        const messageIndex = this.messages.findIndex(m => m.id === searchId && m.type === 'streaming');
        
        if (messageIndex !== -1) {
            // Convert to regular AI message
            this.messages[messageIndex] = {
                ...this.messages[messageIndex],
                type: 'ai',
                content: finalContent,
                metadata: metadata
            };
            
            // Re-render the message
            const oldElement = document.querySelector(`[data-id="${searchId}"]`);
            if (oldElement) {
                const newElement = this.renderMessage(this.messages[messageIndex]);
                oldElement.replaceWith(newElement);
            }
        }
        
        this.saveChatHistory();
    }

    handleEmotionAnalyzed(detail) {
        const { type, emotion } = detail;
        
        // Update last message if it's from user
        const lastMessage = this.messages[this.messages.length - 1];
        if (lastMessage && lastMessage.sender === 'user') {
            lastMessage.emotion = emotion;
            
            // Re-render the message to show emotion
            const messageElement = document.querySelector(`[data-id="${lastMessage.id}"]`);
            if (messageElement) {
                const newElement = this.renderMessage(lastMessage);
                messageElement.replaceWith(newElement);
            }
        }
    }

    handleVoiceUpdate(detail) {
        const { interim, final } = detail;
        
        if (interim && this.voiceBtn.classList.contains('active')) {
            this.chatInput.value = interim;
            this.updateCharCount();
        }
    }

    toggleVoiceMode() {
        if (this.voiceBtn.classList.contains('active')) {
            this.stopVoiceRecognition();
        } else {
            this.startVoiceRecognition();
        }
    }

    startVoiceRecognition() {
        this.voiceBtn.classList.add('active');
        this.inputMode.textContent = 'Voice Mode';
        
        document.dispatchEvent(new CustomEvent('startVoiceRecognition'));
    }

    stopVoiceRecognition() {
        this.voiceBtn.classList.remove('active');
        this.inputMode.textContent = 'Text Mode';
        
        document.dispatchEvent(new CustomEvent('stopVoiceRecognition'));
    }

    autoResizeTextarea() {
        this.chatInput.style.height = 'auto';
        const maxHeight = 120; // 5 lines approximately
        const newHeight = Math.min(this.chatInput.scrollHeight, maxHeight);
        this.chatInput.style.height = newHeight + 'px';
    }

    updateCharCount() {
        const current = this.chatInput.value.length;
        const max = parseInt(this.chatInput.maxLength);
        this.charCount.textContent = `${current}/${max}`;
        
        if (current > max * 0.9) {
            this.charCount.classList.add('warning');
        } else {
            this.charCount.classList.remove('warning');
        }
    }

    scrollToBottom() {
        requestAnimationFrame(() => {
            this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
        });
    }

    clearChat() {
        if (confirm('Are you sure you want to clear all messages?')) {
            this.messages = [];
            this.messagesContainer.innerHTML = '<div class="welcome-message">Chat cleared. Start a new conversation!</div>';
            localStorage.removeItem('chat_history');
        }
    }

    exportChat() {
        const exportData = {
            timestamp: new Date().toISOString(),
            messages: this.messages,
            participants: Array.from(this.participants.entries())
        };
        
        const dataStr = JSON.stringify(exportData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        
        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = `chat-export-${new Date().toISOString().split('T')[0]}.json`;
        link.click();
    }

    openFileDialog() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.txt,.json,.md,.pdf,.doc,.docx';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
                this.handleFileUpload(file);
            }
        };
        input.click();
    }

    handleFileUpload(file) {
        // Placeholder for file upload functionality
        const message = {
            id: this.generateMessageId(),
            type: 'system',
            content: `File uploaded: ${file.name} (${this.formatFileSize(file.size)})`,
            icon: '📎',
            timestamp: Date.now()
        };
        
        this.addMessage(message);
    }

    openSettings() {
        document.dispatchEvent(new CustomEvent('openChatSettings'));
    }

    copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(() => {
            this.showToast('Copied to clipboard!');
        }).catch(err => {
            console.error('Failed to copy:', err);
            this.showToast('Failed to copy text', 'error');
        });
    }

    playMessageWithVoice(text) {
        document.dispatchEvent(new CustomEvent('playTextWithVoice', {
            detail: { text }
        }));
    }

    regenerateResponse(query) {
        if (query) {
            document.dispatchEvent(new CustomEvent('regenerateResponse', {
                detail: { query }
            }));
        }
    }

    showToast(message, type = 'info') {
        // Create toast notification
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;
        
        document.body.appendChild(toast);
        
        // Animate in
        requestAnimationFrame(() => {
            toast.classList.add('show');
        });
        
        // Remove after delay
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => {
                document.body.removeChild(toast);
            }, 300);
        }, 3000);
    }

    removeOldMessages() {
        const messageElements = this.messagesContainer.querySelectorAll('.message');
        const toRemove = messageElements.length - this.options.maxMessages;
        
        for (let i = 0; i < toRemove; i++) {
            if (messageElements[i]) {
                messageElements[i].remove();
            }
        }
    }

    loadChatHistory() {
        try {
            const saved = localStorage.getItem('chat_history');
            if (saved) {
                const history = JSON.parse(saved);
                this.messages = history.messages || [];
                
                // Re-render messages
                this.messages.forEach(message => {
                    this.addMessage(message, false);
                });
            }
        } catch (error) {
            console.warn('Failed to load chat history:', error);
        }
    }

    saveChatHistory() {
        try {
            const historyData = {
                timestamp: Date.now(),
                messages: this.messages.slice(-50) // Keep only last 50 messages
            };
            
            localStorage.setItem('chat_history', JSON.stringify(historyData));
        } catch (error) {
            console.warn('Failed to save chat history:', error);
        }
    }

    updateConnectionStatus(status, text) {
        this.connectionStatus.className = `status-indicator ${status}`;
        this.statusText.textContent = text;
    }

    // Utility functions
    generateMessageId() {
        return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    formatTime(timestamp) {
        return new Date(timestamp).toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    getMessages() {
        return this.messages;
    }

    getStatus() {
        return {
            messageCount: this.messages.length,
            isTyping: this.isTyping,
            currentUser: this.currentUser,
            autoScroll: this.options.autoScroll
        };
    }

    // Cleanup method
    destroy() {
        // Remove event listeners
        this.eventListeners.forEach((handlers, eventType) => {
            handlers.forEach(handler => {
                document.removeEventListener(eventType, handler);
            });
        });
        
        // Clear container
        this.container.innerHTML = '';
    }
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ChatInterface;
}

// Global access
window.ChatInterface = ChatInterface;