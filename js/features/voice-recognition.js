/**
 * Voice Recognition Module
 * Advanced voice recognition with multi-language support, emotion analysis, and real-time processing
 */

class VoiceRecognitionEngine {
    constructor(config) {
        this.config = config;
        this.recognition = null;
        this.isListening = false;
        this.isPaused = false;
        this.isSupported = false;
        this.currentLanguage = 'en-US';
        this.audioContext = null;
        this.mediaRecorder = null;
        this.audioStream = null;
        this.audioChunks = [];
        this.emotionAnalyzer = null;
        this.commandProcessor = null;
        this.realtimeTranscription = '';
        this.finalTranscription = '';
        
        // Voice recognition settings
        this.settings = {
            continuous: true,
            interimResults: true,
            maxAlternatives: 3,
            grammars: null,
            noiseThreshold: 0.01,
            silenceTimeout: 3000,
            autoStop: true,
            enhanceAudio: true
        };

        // Supported languages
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

        // Voice commands
        this.voiceCommands = {
            'search': { pattern: /(?:search|find|look for)\s+(.+)/i, action: 'performSearch' },
            'clear': { pattern: /(?:clear|delete|remove)\s+(?:all|everything|history)/i, action: 'clearHistory' },
            'stop': { pattern: /(?:stop|halt|end|finish)/i, action: 'stopListening' },
            'pause': { pattern: /(?:pause|wait|hold)/i, action: 'pauseListening' },
            'resume': { pattern: /(?:resume|continue|start again)/i, action: 'resumeListening' },
            'change language': { pattern: /(?:change|switch)\s+(?:language|lang)\s+(?:to\s+)?(.+)/i, action: 'changeLanguage' },
            'settings': { pattern: /(?:open|show|display)\s+settings/i, action: 'openSettings' },
            'help': { pattern: /(?:help|what can you do|commands)/i, action: 'showHelp' }
        };

        this.init();
    }

    async init() {
        try {
            console.log('Initializing Voice Recognition Engine...');
            
            // Check browser support
            this.checkSupport();
            
            if (!this.isSupported) {
                throw new Error('Voice recognition not supported in this browser');
            }

            // Initialize Web Speech API
            await this.initSpeechRecognition();
            
            // Initialize audio context for advanced features
            await this.initAudioContext();
            
            // Initialize emotion analyzer
            await this.initEmotionAnalyzer();
            
            // Initialize command processor
            this.initCommandProcessor();
            
            // Load user preferences
            this.loadSettings();
            
            // Setup event listeners
            this.setupEventListeners();
            
            console.log('Voice Recognition Engine initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize Voice Recognition Engine:', error);
            throw error;
        }
    }

    checkSupport() {
        // Check for Web Speech API support
        this.isSupported = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
        
        if (this.isSupported) {
            console.log('Web Speech API supported');
        } else {
            console.warn('Web Speech API not supported');
        }

        // Check for additional audio features
        const hasMediaRecorder = !!window.MediaRecorder;
        const hasAudioContext = !!(window.AudioContext || window.webkitAudioContext);
        
        console.log('Audio features:', { 
            mediaRecorder: hasMediaRecorder, 
            audioContext: hasAudioContext 
        });
    }

    async initSpeechRecognition() {
        if (!this.isSupported) return;

        try {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            this.recognition = new SpeechRecognition();
            
            // Configure recognition
            this.recognition.continuous = this.settings.continuous;
            this.recognition.interimResults = this.settings.interimResults;
            this.recognition.maxAlternatives = this.settings.maxAlternatives;
            this.recognition.lang = this.currentLanguage;
            
            // Setup event handlers
            this.setupSpeechEventHandlers();
            
        } catch (error) {
            console.error('Failed to initialize speech recognition:', error);
            throw error;
        }
    }

    setupSpeechEventHandlers() {
        if (!this.recognition) return;

        this.recognition.onstart = () => {
            console.log('Voice recognition started');
            this.isListening = true;
            this.isPaused = false;
            
            document.dispatchEvent(new CustomEvent('voiceRecognitionStarted', {
                detail: { language: this.currentLanguage }
            }));
        };

        this.recognition.onend = () => {
            console.log('Voice recognition ended');
            this.isListening = false;
            
            document.dispatchEvent(new CustomEvent('voiceRecognitionEnded', {
                detail: { 
                    finalTranscription: this.finalTranscription,
                    duration: Date.now() - this.startTime 
                }
            }));
        };

        this.recognition.onresult = (event) => {
            this.processRecognitionResults(event);
        };

        this.recognition.onerror = (event) => {
            console.error('Voice recognition error:', event.error);
            this.handleRecognitionError(event);
        };

        this.recognition.onnomatch = () => {
            console.warn('No speech match found');
            
            document.dispatchEvent(new CustomEvent('voiceRecognitionNoMatch', {
                detail: { message: 'No speech was recognized' }
            }));
        };

        this.recognition.onaudiostart = () => {
            console.log('Audio capture started');
        };

        this.recognition.onaudioend = () => {
            console.log('Audio capture ended');
        };

        this.recognition.onsoundstart = () => {
            console.log('Sound detected');
        };

        this.recognition.onsoundend = () => {
            console.log('Sound ended');
        };

        this.recognition.onspeechstart = () => {
            console.log('Speech detected');
        };

        this.recognition.onspeechend = () => {
            console.log('Speech ended');
        };
    }

    async processRecognitionResults(event) {
        try {
            let interimTranscript = '';
            let finalTranscript = '';
            
            // Process all results
            for (let i = event.resultIndex; i < event.results.length; i++) {
                const result = event.results[i];
                const transcript = result[0].transcript;
                const confidence = result[0].confidence;
                
                if (result.isFinal) {
                    finalTranscript += transcript;
                    this.finalTranscription = finalTranscript;
                    
                    // Process voice commands
                    await this.processVoiceCommand(transcript);
                    
                    // Analyze emotion if enabled
                    if (this.emotionAnalyzer && this.settings.enhanceAudio) {
                        const emotion = await this.analyzeTranscriptEmotion(transcript);
                        
                        document.dispatchEvent(new CustomEvent('voiceEmotionAnalyzed', {
                            detail: { transcript, emotion, confidence }
                        }));
                    }
                    
                } else {
                    interimTranscript += transcript;
                    this.realtimeTranscription = interimTranscript;
                }
            }
            
            // Dispatch real-time transcription update
            document.dispatchEvent(new CustomEvent('voiceTranscriptionUpdate', {
                detail: {
                    interim: interimTranscript,
                    final: finalTranscript,
                    timestamp: Date.now()
                }
            }));
            
        } catch (error) {
            console.error('Failed to process recognition results:', error);
        }
    }

    async processVoiceCommand(transcript) {
        if (!this.commandProcessor) return;

        try {
            const command = this.identifyCommand(transcript);
            if (command) {
                console.log('Voice command detected:', command);
                await this.executeCommand(command, transcript);
            }
            
        } catch (error) {
            console.error('Failed to process voice command:', error);
        }
    }

    identifyCommand(transcript) {
        const normalizedText = transcript.toLowerCase().trim();
        
        for (const [commandName, commandConfig] of Object.entries(this.voiceCommands)) {
            const match = normalizedText.match(commandConfig.pattern);
            if (match) {
                return {
                    name: commandName,
                    action: commandConfig.action,
                    parameters: match.slice(1),
                    originalText: transcript
                };
            }
        }
        
        return null;
    }

    async executeCommand(command, transcript) {
        try {
            switch (command.action) {
                case 'performSearch':
                    await this.handleSearchCommand(command.parameters[0]);
                    break;
                    
                case 'clearHistory':
                    await this.handleClearHistoryCommand();
                    break;
                    
                case 'stopListening':
                    this.stopListening();
                    break;
                    
                case 'pauseListening':
                    this.pauseListening();
                    break;
                    
                case 'resumeListening':
                    this.resumeListening();
                    break;
                    
                case 'changeLanguage':
                    await this.handleChangeLanguageCommand(command.parameters[0]);
                    break;
                    
                case 'openSettings':
                    this.handleOpenSettingsCommand();
                    break;
                    
                case 'showHelp':
                    this.handleShowHelpCommand();
                    break;
                    
                default:
                    console.warn('Unknown voice command:', command.action);
            }
            
            // Dispatch command execution event
            document.dispatchEvent(new CustomEvent('voiceCommandExecuted', {
                detail: { command, transcript }
            }));
            
        } catch (error) {
            console.error('Failed to execute voice command:', error);
        }
    }

    async handleSearchCommand(query) {
        if (!query || query.trim().length === 0) return;
        
        document.dispatchEvent(new CustomEvent('voiceSearchRequested', {
            detail: { query: query.trim() }
        }));
    }

    async handleClearHistoryCommand() {
        document.dispatchEvent(new CustomEvent('clearHistoryRequested', {
            detail: { source: 'voice' }
        }));
    }

    async handleChangeLanguageCommand(language) {
        const langCode = this.findLanguageCode(language);
        if (langCode) {
            await this.setLanguage(langCode);
        }
    }

    handleOpenSettingsCommand() {
        document.dispatchEvent(new CustomEvent('openSettingsRequested', {
            detail: { source: 'voice' }
        }));
    }

    handleShowHelpCommand() {
        const commands = Object.keys(this.voiceCommands);
        document.dispatchEvent(new CustomEvent('voiceHelpRequested', {
            detail: { commands }
        }));
    }

    findLanguageCode(languageName) {
        const normalized = languageName.toLowerCase();
        
        for (const lang of this.supportedLanguages) {
            if (lang.name.toLowerCase().includes(normalized) || 
                lang.code.toLowerCase().includes(normalized)) {
                return lang.code;
            }
        }
        
        return null;
    }

    async initAudioContext() {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                this.audioContext = new AudioContext();
                console.log('Audio context initialized');
            }
        } catch (error) {
            console.warn('Failed to initialize audio context:', error);
        }
    }

    async initEmotionAnalyzer() {
        this.emotionAnalyzer = {
            analyzeTranscript: async (transcript) => {
                try {
                    const response = await fetch('/api/analyze-emotion', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'X-Requested-With': 'XMLHttpRequest'
                        },
                        body: JSON.stringify({
                            text: transcript,
                            type: 'voice_transcript'
                        })
                    });
                    
                    const result = await response.json();
                    return result.emotion || { sentiment: 'neutral', confidence: 0.5 };
                    
                } catch (error) {
                    console.warn('Transcript emotion analysis failed:', error);
                    return { sentiment: 'neutral', confidence: 0.5 };
                }
            }
        };
    }

    async analyzeTranscriptEmotion(transcript) {
        if (!this.emotionAnalyzer) return null;
        
        try {
            return await this.emotionAnalyzer.analyzeTranscript(transcript);
        } catch (error) {
            console.warn('Emotion analysis failed:', error);
            return null;
        }
    }

    initCommandProcessor() {
        this.commandProcessor = {
            enabled: true,
            confidenceThreshold: 0.7,
            customCommands: new Map()
        };
    }

    setupEventListeners() {
        // Language change event
        document.addEventListener('languageChanged', (event) => {
            this.setLanguage(event.detail.language);
        });

        // Settings update event
        document.addEventListener('voiceSettingsUpdated', (event) => {
            this.updateSettings(event.detail.settings);
        });
    }

    async startListening() {
        if (!this.isSupported || this.isListening) return false;

        try {
            // Request microphone permission if needed
            await this.requestMicrophonePermission();
            
            this.startTime = Date.now();
            this.realtimeTranscription = '';
            this.finalTranscription = '';
            
            this.recognition.start();
            return true;
            
        } catch (error) {
            console.error('Failed to start listening:', error);
            this.handleRecognitionError({ error: error.message });
            return false;
        }
    }

    stopListening() {
        if (!this.isListening) return;

        try {
            this.recognition.stop();
            this.isListening = false;
            this.isPaused = false;
            
        } catch (error) {
            console.error('Failed to stop listening:', error);
        }
    }

    pauseListening() {
        if (!this.isListening || this.isPaused) return;

        try {
            this.isPaused = true;
            // Note: Web Speech API doesn't have native pause, so we stop and will restart
            this.recognition.stop();
            
            document.dispatchEvent(new CustomEvent('voiceRecognitionPaused'));
            
        } catch (error) {
            console.error('Failed to pause listening:', error);
        }
    }

    resumeListening() {
        if (!this.isPaused) return;

        try {
            this.isPaused = false;
            this.recognition.start();
            
            document.dispatchEvent(new CustomEvent('voiceRecognitionResumed'));
            
        } catch (error) {
            console.error('Failed to resume listening:', error);
        }
    }

    async setLanguage(languageCode) {
        if (!this.supportedLanguages.find(lang => lang.code === languageCode)) {
            throw new Error(`Unsupported language: ${languageCode}`);
        }

        const wasListening = this.isListening;
        
        if (wasListening) {
            this.stopListening();
        }
        
        this.currentLanguage = languageCode;
        
        if (this.recognition) {
            this.recognition.lang = languageCode;
        }
        
        // Save preference
        localStorage.setItem('voice_recognition_language', languageCode);
        
        // Restart if was listening
        if (wasListening) {
            setTimeout(() => this.startListening(), 100);
        }
        
        document.dispatchEvent(new CustomEvent('voiceLanguageChanged', {
            detail: { language: languageCode }
        }));
    }

    updateSettings(newSettings) {
        this.settings = { ...this.settings, ...newSettings };
        
        if (this.recognition) {
            this.recognition.continuous = this.settings.continuous;
            this.recognition.interimResults = this.settings.interimResults;
            this.recognition.maxAlternatives = this.settings.maxAlternatives;
        }
        
        this.saveSettings();
    }

    async requestMicrophonePermission() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            stream.getTracks().forEach(track => track.stop()); // Stop immediately, just checking permission
            return true;
        } catch (error) {
            throw new Error('Microphone permission denied');
        }
    }

    handleRecognitionError(event) {
        const errorMessages = {
            'no-speech': 'No speech was detected',
            'aborted': 'Speech recognition was aborted',
            'audio-capture': 'Audio capture failed',
            'network': 'Network error occurred',
            'not-allowed': 'Microphone permission not granted',
            'service-not-allowed': 'Speech recognition service not allowed',
            'bad-grammar': 'Grammar error',
            'language-not-supported': 'Language not supported'
        };
        
        const message = errorMessages[event.error] || `Unknown error: ${event.error}`;
        
        document.dispatchEvent(new CustomEvent('voiceRecognitionError', {
            detail: { error: event.error, message }
        }));
    }

    getSupportedLanguages() {
        return this.supportedLanguages;
    }

    getCurrentLanguage() {
        return this.supportedLanguages.find(lang => lang.code === this.currentLanguage);
    }

    getVoiceCommands() {
        return Object.entries(this.voiceCommands).map(([name, config]) => ({
            name,
            pattern: config.pattern.source,
            action: config.action
        }));
    }

    addCustomCommand(name, pattern, action) {
        this.voiceCommands[name] = { pattern, action };
    }

    removeCustomCommand(name) {
        delete this.voiceCommands[name];
    }

    loadSettings() {
        try {
            const savedLanguage = localStorage.getItem('voice_recognition_language');
            if (savedLanguage && this.supportedLanguages.find(lang => lang.code === savedLanguage)) {
                this.currentLanguage = savedLanguage;
            }
            
            const savedSettings = localStorage.getItem('voice_recognition_settings');
            if (savedSettings) {
                this.settings = { ...this.settings, ...JSON.parse(savedSettings) };
            }
            
        } catch (error) {
            console.warn('Failed to load voice recognition settings:', error);
        }
    }

    saveSettings() {
        try {
            localStorage.setItem('voice_recognition_settings', JSON.stringify(this.settings));
        } catch (error) {
            console.warn('Failed to save voice recognition settings:', error);
        }
    }

    getStatus() {
        return {
            supported: this.isSupported,
            listening: this.isListening,
            paused: this.isPaused,
            language: this.currentLanguage,
            realtimeTranscription: this.realtimeTranscription,
            finalTranscription: this.finalTranscription,
            settings: this.settings
        };
    }
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = VoiceRecognitionEngine;
}

// Global access
window.VoiceRecognitionEngine = VoiceRecognitionEngine;