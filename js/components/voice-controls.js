/**
 * Voice Controls Component
 * Advanced voice control interface with visual feedback and real-time status
 */

class VoiceControls {
    constructor(container, options = {}) {
        this.container = container;
        this.options = {
            showWaveform: true,
            showLanguageSelector: true,
            showVolumeLevel: true,
            enableVisualFeedback: true,
            autoHideControls: false,
            animationDuration: 300,
            waveformColor: '#4F46E5',
            recordingColor: '#EF4444',
            ...options
        };
        
        this.isListening = false;
        this.isPaused = false;
        this.currentLanguage = 'en-US';
        this.volumeLevel = 0;
        this.audioContext = null;
        this.analyser = null;
        this.waveformCanvas = null;
        this.waveformContext = null;
        this.animationFrame = null;
        this.recordingStartTime = null;
        this.recordingDuration = 0;
        
        // Visual elements
        this.elements = {};
        
        // Available languages (matching VoiceRecognitionEngine)
        this.supportedLanguages = [
            { code: 'en-US', name: 'English (US)', flag: '🇺🇸' },
            { code: 'en-GB', name: 'English (UK)', flag: '🇬🇧' },
            { code: 'ja-JP', name: '日本語', flag: '🇯🇵' },
            { code: 'zh-CN', name: '中文 (简体)', flag: '🇨🇳' },
            { code: 'zh-TW', name: '中文 (繁體)', flag: '🇹🇼' },
            { code: 'ko-KR', name: '한국어', flag: '🇰🇷' },
            { code: 'es-ES', name: 'Español', flag: '🇪🇸' },
            { code: 'fr-FR', name: 'Français', flag: '🇫🇷' },
            { code: 'de-DE', name: 'Deutsch', flag: '🇩🇪' },
            { code: 'it-IT', name: 'Italiano', flag: '🇮🇹' },
            { code: 'pt-BR', name: 'Português', flag: '🇧🇷' },
            { code: 'ru-RU', name: 'Русский', flag: '🇷🇺' },
            { code: 'ar-SA', name: 'العربية', flag: '🇸🇦' },
            { code: 'hi-IN', name: 'हिन्दी', flag: '🇮🇳' }
        ];

        this.init();
    }

    init() {
        try {
            console.log('Initializing Voice Controls...');
            
            // Create voice controls structure
            this.createControlsStructure();
            
            // Setup audio context for visualization
            this.setupAudioVisualization();
            
            // Setup event listeners
            this.setupEventListeners();
            
            // Load saved preferences
            this.loadPreferences();
            
            console.log('Voice Controls initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize Voice Controls:', error);
            throw error;
        }
    }

    createControlsStructure() {
        this.container.innerHTML = `
            <div class="voice-controls">
                <!-- Main Voice Button -->
                <div class="voice-main-control">
                    <button class="voice-main-btn" id="voiceMainBtn" title="Click to start voice input">
                        <div class="voice-btn-inner">
                            <div class="voice-icon" id="voiceIcon">
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3zM19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8"/>
                                </svg>
                            </div>
                            <div class="voice-pulse" id="voicePulse"></div>
                        </div>
                    </button>
                    
                    <!-- Recording Status -->
                    <div class="recording-status" id="recordingStatus" style="display: none;">
                        <div class="recording-indicator">
                            <span class="recording-dot"></span>
                            <span class="recording-text">Listening...</span>
                        </div>
                        <div class="recording-timer" id="recordingTimer">00:00</div>
                    </div>
                </div>

                <!-- Voice Controls Panel -->
                <div class="voice-controls-panel" id="voiceControlsPanel" style="display: none;">
                    <!-- Language Selector -->
                    ${this.options.showLanguageSelector ? `
                        <div class="voice-control-group">
                            <label class="control-label">Language</label>
                            <div class="language-selector">
                                <button class="language-btn" id="languageBtn">
                                    <span class="language-flag" id="languageFlag">🇺🇸</span>
                                    <span class="language-name" id="languageName">English (US)</span>
                                    <svg class="dropdown-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <polyline points="6,9 12,15 18,9"/>
                                    </svg>
                                </button>
                                <div class="language-dropdown" id="languageDropdown" style="display: none;">
                                    ${this.renderLanguageOptions()}
                                </div>
                            </div>
                        </div>
                    ` : ''}

                    <!-- Volume Level -->
                    ${this.options.showVolumeLevel ? `
                        <div class="voice-control-group">
                            <label class="control-label">Input Level</label>
                            <div class="volume-meter">
                                <div class="volume-bar" id="volumeBar">
                                    <div class="volume-fill" id="volumeFill"></div>
                                </div>
                                <span class="volume-percentage" id="volumePercentage">0%</span>
                            </div>
                        </div>
                    ` : ''}

                    <!-- Waveform Visualization -->
                    ${this.options.showWaveform ? `
                        <div class="voice-control-group">
                            <label class="control-label">Audio Waveform</label>
                            <div class="waveform-container">
                                <canvas class="waveform-canvas" id="waveformCanvas" width="300" height="60"></canvas>
                                <div class="waveform-overlay">
                                    <span class="waveform-status" id="waveformStatus">Ready</span>
                                </div>
                            </div>
                        </div>
                    ` : ''}

                    <!-- Control Buttons -->
                    <div class="voice-control-buttons">
                        <button class="btn btn-secondary" id="pauseBtn" style="display: none;">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <rect x="6" y="4" width="4" height="16"/>
                                <rect x="14" y="4" width="4" height="16"/>
                            </svg>
                            Pause
                        </button>
                        <button class="btn btn-secondary" id="resumeBtn" style="display: none;">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polygon points="5,3 19,12 5,21"/>
                            </svg>
                            Resume
                        </button>
                        <button class="btn btn-danger" id="stopBtn" style="display: none;">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                            </svg>
                            Stop
                        </button>
                        <button class="btn btn-outline" id="settingsBtn">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <circle cx="12" cy="12" r="3"/>
                                <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/>
                            </svg>
                            Settings
                        </button>
                    </div>
                </div>

                <!-- Transcription Display -->
                <div class="transcription-display" id="transcriptionDisplay" style="display: none;">
                    <div class="transcription-header">
                        <span class="transcription-label">Real-time Transcription</span>
                        <button class="btn btn-sm btn-outline" id="clearTranscriptionBtn">Clear</button>
                    </div>
                    <div class="transcription-content">
                        <div class="transcription-interim" id="transcriptionInterim"></div>
                        <div class="transcription-final" id="transcriptionFinal"></div>
                    </div>
                </div>

                <!-- Voice Commands Help -->
                <div class="voice-commands-help" id="voiceCommandsHelp" style="display: none;">
                    <div class="help-header">
                        <h4>Voice Commands</h4>
                        <button class="btn btn-sm btn-outline" id="closeHelpBtn">×</button>
                    </div>
                    <div class="help-content">
                        <div class="command-category">
                            <h5>Search Commands</h5>
                            <ul>
                                <li><code>"Search for..."</code> - Perform a search</li>
                                <li><code>"Find..."</code> - Alternative search command</li>
                                <li><code>"Look for..."</code> - Another search variant</li>
                            </ul>
                        </div>
                        <div class="command-category">
                            <h5>Control Commands</h5>
                            <ul>
                                <li><code>"Stop"</code> - Stop voice recognition</li>
                                <li><code>"Pause"</code> - Pause listening</li>
                                <li><code>"Resume"</code> - Resume listening</li>
                                <li><code>"Clear all"</code> - Clear chat history</li>
                            </ul>
                        </div>
                        <div class="command-category">
                            <h5>Settings Commands</h5>
                            <ul>
                                <li><code>"Change language to..."</code> - Switch language</li>
                                <li><code>"Open settings"</code> - Open settings panel</li>
                                <li><code>"Help"</code> - Show this help</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Cache DOM elements
        this.elements = {
            mainBtn: this.container.querySelector('#voiceMainBtn'),
            voiceIcon: this.container.querySelector('#voiceIcon'),
            voicePulse: this.container.querySelector('#voicePulse'),
            recordingStatus: this.container.querySelector('#recordingStatus'),
            recordingTimer: this.container.querySelector('#recordingTimer'),
            controlsPanel: this.container.querySelector('#voiceControlsPanel'),
            languageBtn: this.container.querySelector('#languageBtn'),
            languageFlag: this.container.querySelector('#languageFlag'),
            languageName: this.container.querySelector('#languageName'),
            languageDropdown: this.container.querySelector('#languageDropdown'),
            volumeBar: this.container.querySelector('#volumeBar'),
            volumeFill: this.container.querySelector('#volumeFill'),
            volumePercentage: this.container.querySelector('#volumePercentage'),
            waveformCanvas: this.container.querySelector('#waveformCanvas'),
            waveformStatus: this.container.querySelector('#waveformStatus'),
            pauseBtn: this.container.querySelector('#pauseBtn'),
            resumeBtn: this.container.querySelector('#resumeBtn'),
            stopBtn: this.container.querySelector('#stopBtn'),
            settingsBtn: this.container.querySelector('#settingsBtn'),
            transcriptionDisplay: this.container.querySelector('#transcriptionDisplay'),
            transcriptionInterim: this.container.querySelector('#transcriptionInterim'),
            transcriptionFinal: this.container.querySelector('#transcriptionFinal'),
            clearTranscriptionBtn: this.container.querySelector('#clearTranscriptionBtn'),
            voiceCommandsHelp: this.container.querySelector('#voiceCommandsHelp'),
            closeHelpBtn: this.container.querySelector('#closeHelpBtn')
        };

        // Setup canvas context
        if (this.elements.waveformCanvas) {
            this.waveformCanvas = this.elements.waveformCanvas;
            this.waveformContext = this.waveformCanvas.getContext('2d');
        }
    }

    renderLanguageOptions() {
        return this.supportedLanguages.map(lang => `
            <button class="language-option" data-code="${lang.code}">
                <span class="language-flag">${lang.flag}</span>
                <span class="language-name">${lang.name}</span>
            </button>
        `).join('');
    }

    setupAudioVisualization() {
        if (!this.options.showWaveform) return;

        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                this.audioContext = new AudioContext();
            }
        } catch (error) {
            console.warn('Failed to setup audio visualization:', error);
        }
    }

    setupEventListeners() {
        // Main voice button
        this.elements.mainBtn.addEventListener('click', () => {
            this.toggleVoiceRecognition();
        });

        // Language selector
        if (this.elements.languageBtn) {
            this.elements.languageBtn.addEventListener('click', () => {
                this.toggleLanguageDropdown();
            });
        }

        // Language options
        if (this.elements.languageDropdown) {
            this.elements.languageDropdown.addEventListener('click', (e) => {
                const option = e.target.closest('.language-option');
                if (option) {
                    this.selectLanguage(option.dataset.code);
                }
            });
        }

        // Control buttons
        if (this.elements.pauseBtn) {
            this.elements.pauseBtn.addEventListener('click', () => {
                this.pauseVoiceRecognition();
            });
        }

        if (this.elements.resumeBtn) {
            this.elements.resumeBtn.addEventListener('click', () => {
                this.resumeVoiceRecognition();
            });
        }

        if (this.elements.stopBtn) {
            this.elements.stopBtn.addEventListener('click', () => {
                this.stopVoiceRecognition();
            });
        }

        if (this.elements.settingsBtn) {
            this.elements.settingsBtn.addEventListener('click', () => {
                this.openVoiceSettings();
            });
        }

        // Transcription controls
        if (this.elements.clearTranscriptionBtn) {
            this.elements.clearTranscriptionBtn.addEventListener('click', () => {
                this.clearTranscription();
            });
        }

        // Help controls
        if (this.elements.closeHelpBtn) {
            this.elements.closeHelpBtn.addEventListener('click', () => {
                this.hideVoiceHelp();
            });
        }

        // External events
        document.addEventListener('voiceRecognitionStarted', (e) => {
            this.handleVoiceRecognitionStarted(e.detail);
        });

        document.addEventListener('voiceRecognitionEnded', (e) => {
            this.handleVoiceRecognitionEnded(e.detail);
        });

        document.addEventListener('voiceRecognitionPaused', () => {
            this.handleVoiceRecognitionPaused();
        });

        document.addEventListener('voiceRecognitionResumed', () => {
            this.handleVoiceRecognitionResumed();
        });

        document.addEventListener('voiceTranscriptionUpdate', (e) => {
            this.handleTranscriptionUpdate(e.detail);
        });

        document.addEventListener('voiceRecognitionError', (e) => {
            this.handleVoiceRecognitionError(e.detail);
        });

        document.addEventListener('voiceLanguageChanged', (e) => {
            this.handleLanguageChanged(e.detail);
        });

        document.addEventListener('voiceHelpRequested', () => {
            this.showVoiceHelp();
        });

        // Click outside to close dropdowns
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.language-selector')) {
                this.hideLanguageDropdown();
            }
        });
    }

    toggleVoiceRecognition() {
        if (this.isListening) {
            this.stopVoiceRecognition();
        } else {
            this.startVoiceRecognition();
        }
    }

    startVoiceRecognition() {
        document.dispatchEvent(new CustomEvent('startVoiceRecognition'));
        this.showControlsPanel();
        this.showTranscriptionDisplay();
    }

    stopVoiceRecognition() {
        document.dispatchEvent(new CustomEvent('stopVoiceRecognition'));
    }

    pauseVoiceRecognition() {
        document.dispatchEvent(new CustomEvent('pauseVoiceRecognition'));
    }

    resumeVoiceRecognition() {
        document.dispatchEvent(new CustomEvent('resumeVoiceRecognition'));
    }

    handleVoiceRecognitionStarted(detail) {
        this.isListening = true;
        this.isPaused = false;
        this.recordingStartTime = Date.now();
        
        // Update UI
        this.elements.mainBtn.classList.add('listening');
        this.elements.voicePulse.classList.add('active');
        this.elements.recordingStatus.style.display = 'block';
        
        // Show control buttons
        this.elements.pauseBtn.style.display = 'inline-flex';
        this.elements.stopBtn.style.display = 'inline-flex';
        this.elements.resumeBtn.style.display = 'none';
        
        // Start recording timer
        this.startRecordingTimer();
        
        // Start waveform animation
        this.startWaveformAnimation();
        
        // Update status
        if (this.elements.waveformStatus) {
            this.elements.waveformStatus.textContent = 'Listening...';
        }
    }

    handleVoiceRecognitionEnded(detail) {
        this.isListening = false;
        this.isPaused = false;
        
        // Update UI
        this.elements.mainBtn.classList.remove('listening', 'paused');
        this.elements.voicePulse.classList.remove('active');
        this.elements.recordingStatus.style.display = 'none';
        
        // Hide control buttons
        this.elements.pauseBtn.style.display = 'none';
        this.elements.stopBtn.style.display = 'none';
        this.elements.resumeBtn.style.display = 'none';
        
        // Stop recording timer
        this.stopRecordingTimer();
        
        // Stop waveform animation
        this.stopWaveformAnimation();
        
        // Update status
        if (this.elements.waveformStatus) {
            this.elements.waveformStatus.textContent = 'Ready';
        }
        
        // Auto-hide controls if enabled
        if (this.options.autoHideControls) {
            setTimeout(() => {
                this.hideControlsPanel();
                this.hideTranscriptionDisplay();
            }, 2000);
        }
    }

    handleVoiceRecognitionPaused() {
        this.isPaused = true;
        
        // Update UI
        this.elements.mainBtn.classList.add('paused');
        this.elements.voicePulse.classList.remove('active');
        
        // Show resume button
        this.elements.pauseBtn.style.display = 'none';
        this.elements.resumeBtn.style.display = 'inline-flex';
        
        // Update status
        if (this.elements.waveformStatus) {
            this.elements.waveformStatus.textContent = 'Paused';
        }
    }

    handleVoiceRecognitionResumed() {
        this.isPaused = false;
        
        // Update UI
        this.elements.mainBtn.classList.remove('paused');
        this.elements.voicePulse.classList.add('active');
        
        // Show pause button
        this.elements.pauseBtn.style.display = 'inline-flex';
        this.elements.resumeBtn.style.display = 'none';
        
        // Update status
        if (this.elements.waveformStatus) {
            this.elements.waveformStatus.textContent = 'Listening...';
        }
    }

    handleTranscriptionUpdate(detail) {
        const { interim, final } = detail;
        
        if (this.elements.transcriptionInterim) {
            this.elements.transcriptionInterim.textContent = interim || '';
        }
        
        if (final && this.elements.transcriptionFinal) {
            const finalText = this.elements.transcriptionFinal.textContent + final;
            this.elements.transcriptionFinal.textContent = finalText;
            
            // Auto-scroll to bottom
            this.elements.transcriptionDisplay.scrollTop = this.elements.transcriptionDisplay.scrollHeight;
        }
    }

    handleVoiceRecognitionError(detail) {
        const { error, message } = detail;
        
        // Reset UI state
        this.handleVoiceRecognitionEnded();
        
        // Show error message
        this.showErrorMessage(message || 'Voice recognition error occurred');
        
        // Update status
        if (this.elements.waveformStatus) {
            this.elements.waveformStatus.textContent = 'Error';
        }
    }

    handleLanguageChanged(detail) {
        this.currentLanguage = detail.language;
        this.updateLanguageDisplay();
        this.savePreferences();
    }

    toggleLanguageDropdown() {
        const dropdown = this.elements.languageDropdown;
        const isVisible = dropdown.style.display !== 'none';
        
        if (isVisible) {
            this.hideLanguageDropdown();
        } else {
            dropdown.style.display = 'block';
        }
    }

    hideLanguageDropdown() {
        if (this.elements.languageDropdown) {
            this.elements.languageDropdown.style.display = 'none';
        }
    }

    selectLanguage(languageCode) {
        if (this.currentLanguage === languageCode) return;
        
        this.currentLanguage = languageCode;
        this.updateLanguageDisplay();
        this.hideLanguageDropdown();
        
        // Dispatch language change event
        document.dispatchEvent(new CustomEvent('languageChanged', {
            detail: { language: languageCode }
        }));
    }

    updateLanguageDisplay() {
        const language = this.supportedLanguages.find(lang => lang.code === this.currentLanguage);
        
        if (language && this.elements.languageFlag && this.elements.languageName) {
            this.elements.languageFlag.textContent = language.flag;
            this.elements.languageName.textContent = language.name;
        }
    }

    showControlsPanel() {
        if (this.elements.controlsPanel) {
            this.elements.controlsPanel.style.display = 'block';
            
            if (this.options.enableVisualFeedback) {
                this.elements.controlsPanel.style.opacity = '0';
                this.elements.controlsPanel.style.transform = 'translateY(10px)';
                
                requestAnimationFrame(() => {
                    this.elements.controlsPanel.style.transition = `opacity ${this.options.animationDuration}ms ease, transform ${this.options.animationDuration}ms ease`;
                    this.elements.controlsPanel.style.opacity = '1';
                    this.elements.controlsPanel.style.transform = 'translateY(0)';
                });
            }
        }
    }

    hideControlsPanel() {
        if (this.elements.controlsPanel) {
            if (this.options.enableVisualFeedback) {
                this.elements.controlsPanel.style.opacity = '0';
                this.elements.controlsPanel.style.transform = 'translateY(10px)';
                
                setTimeout(() => {
                    this.elements.controlsPanel.style.display = 'none';
                }, this.options.animationDuration);
            } else {
                this.elements.controlsPanel.style.display = 'none';
            }
        }
    }

    showTranscriptionDisplay() {
        if (this.elements.transcriptionDisplay) {
            this.elements.transcriptionDisplay.style.display = 'block';
        }
    }

    hideTranscriptionDisplay() {
        if (this.elements.transcriptionDisplay) {
            this.elements.transcriptionDisplay.style.display = 'none';
        }
    }

    clearTranscription() {
        if (this.elements.transcriptionInterim) {
            this.elements.transcriptionInterim.textContent = '';
        }
        
        if (this.elements.transcriptionFinal) {
            this.elements.transcriptionFinal.textContent = '';
        }
    }

    showVoiceHelp() {
        if (this.elements.voiceCommandsHelp) {
            this.elements.voiceCommandsHelp.style.display = 'block';
        }
    }

    hideVoiceHelp() {
        if (this.elements.voiceCommandsHelp) {
            this.elements.voiceCommandsHelp.style.display = 'none';
        }
    }

    openVoiceSettings() {
        document.dispatchEvent(new CustomEvent('openVoiceSettings'));
    }

    startRecordingTimer() {
        this.recordingTimer = setInterval(() => {
            if (this.recordingStartTime) {
                this.recordingDuration = Date.now() - this.recordingStartTime;
                this.updateTimerDisplay();
            }
        }, 1000);
    }

    stopRecordingTimer() {
        if (this.recordingTimer) {
            clearInterval(this.recordingTimer);
            this.recordingTimer = null;
        }
        
        this.recordingStartTime = null;
        this.recordingDuration = 0;
        
        if (this.elements.recordingTimer) {
            this.elements.recordingTimer.textContent = '00:00';
        }
    }

    updateTimerDisplay() {
        const minutes = Math.floor(this.recordingDuration / 60000);
        const seconds = Math.floor((this.recordingDuration % 60000) / 1000);
        
        const display = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        if (this.elements.recordingTimer) {
            this.elements.recordingTimer.textContent = display;
        }
    }

    startWaveformAnimation() {
        if (!this.waveformCanvas || !this.waveformContext) return;
        
        const animate = () => {
            if (this.isListening && !this.isPaused) {
                this.drawWaveform();
                this.animationFrame = requestAnimationFrame(animate);
            }
        };
        
        animate();
    }

    stopWaveformAnimation() {
        if (this.animationFrame) {
            cancelAnimationFrame(this.animationFrame);
            this.animationFrame = null;
        }
        
        // Clear canvas
        if (this.waveformContext) {
            this.waveformContext.clearRect(0, 0, this.waveformCanvas.width, this.waveformCanvas.height);
        }
    }

    drawWaveform() {
        if (!this.waveformContext) return;
        
        const canvas = this.waveformCanvas;
        const ctx = this.waveformContext;
        const width = canvas.width;
        const height = canvas.height;
        
        // Clear canvas
        ctx.clearRect(0, 0, width, height);
        
        // Set style
        ctx.strokeStyle = this.isListening ? this.options.recordingColor : this.options.waveformColor;
        ctx.lineWidth = 2;
        
        // Generate waveform data (simulated for now)
        const amplitude = this.volumeLevel * height * 0.4;
        const frequency = 0.02;
        const time = Date.now() * 0.001;
        
        ctx.beginPath();
        
        for (let x = 0; x < width; x++) {
            const y = height / 2 + Math.sin((x * frequency) + time) * amplitude;
            
            if (x === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        
        ctx.stroke();
        
        // Update volume level (simulated)
        this.volumeLevel = Math.random() * 0.8 + 0.1;
        this.updateVolumeDisplay();
    }

    updateVolumeDisplay() {
        const percentage = Math.round(this.volumeLevel * 100);
        
        if (this.elements.volumeFill) {
            this.elements.volumeFill.style.width = `${percentage}%`;
        }
        
        if (this.elements.volumePercentage) {
            this.elements.volumePercentage.textContent = `${percentage}%`;
        }
    }

    showErrorMessage(message) {
        // Create toast notification
        const toast = document.createElement('div');
        toast.className = 'toast toast-error';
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
                if (document.body.contains(toast)) {
                    document.body.removeChild(toast);
                }
            }, 300);
        }, 4000);
    }

    loadPreferences() {
        try {
            const saved = localStorage.getItem('voice_controls_preferences');
            if (saved) {
                const preferences = JSON.parse(saved);
                this.currentLanguage = preferences.language || 'en-US';
                this.updateLanguageDisplay();
            }
        } catch (error) {
            console.warn('Failed to load voice controls preferences:', error);
        }
    }

    savePreferences() {
        try {
            const preferences = {
                language: this.currentLanguage,
                timestamp: Date.now()
            };
            
            localStorage.setItem('voice_controls_preferences', JSON.stringify(preferences));
        } catch (error) {
            console.warn('Failed to save voice controls preferences:', error);
        }
    }

    getSupportedLanguages() {
        return this.supportedLanguages;
    }

    getCurrentLanguage() {
        return this.supportedLanguages.find(lang => lang.code === this.currentLanguage);
    }

    getStatus() {
        return {
            isListening: this.isListening,
            isPaused: this.isPaused,
            currentLanguage: this.currentLanguage,
            recordingDuration: this.recordingDuration,
            volumeLevel: this.volumeLevel
        };
    }

    // Cleanup method
    destroy() {
        // Stop timers and animations
        this.stopRecordingTimer();
        this.stopWaveformAnimation();
        
        // Close audio context
        if (this.audioContext && this.audioContext.state !== 'closed') {
            this.audioContext.close();
        }
        
        // Clear container
        this.container.innerHTML = '';
    }
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = VoiceControls;
}

// Global access
window.VoiceControls = VoiceControls;