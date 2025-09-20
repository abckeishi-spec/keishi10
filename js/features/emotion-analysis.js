/**
 * Emotion Analysis Module
 * Advanced emotion detection from text, voice, and multimodal inputs with real-time processing
 */

class EmotionAnalysisEngine {
    constructor(config) {
        this.config = config;
        this.textAnalyzer = null;
        this.voiceAnalyzer = null;
        this.multimodalAnalyzer = null;
        this.emotionHistory = [];
        this.realTimeEnabled = false;
        this.analysisCache = new Map();
        
        // Emotion categories and mapping
        this.emotionCategories = {
            primary: ['joy', 'sadness', 'anger', 'fear', 'surprise', 'disgust'],
            secondary: ['excitement', 'contentment', 'melancholy', 'grief', 'rage', 'annoyance', 'terror', 'anxiety', 'amazement', 'confusion', 'revulsion', 'contempt'],
            sentiments: ['positive', 'negative', 'neutral'],
            intensity: ['very_low', 'low', 'moderate', 'high', 'very_high']
        };

        // Emotion detection models and thresholds
        this.models = {
            text: {
                enabled: true,
                confidence_threshold: 0.6,
                model_type: 'transformer',
                language_support: ['en', 'ja', 'zh', 'ko', 'es', 'fr', 'de']
            },
            voice: {
                enabled: true,
                confidence_threshold: 0.5,
                sample_rate: 16000,
                chunk_duration: 3000, // ms
                features: ['prosody', 'spectral', 'temporal']
            },
            multimodal: {
                enabled: true,
                fusion_method: 'weighted_average',
                weights: { text: 0.4, voice: 0.6 },
                temporal_alignment: true
            }
        };

        // Real-time processing settings
        this.realtimeSettings = {
            processing_interval: 500, // ms
            buffer_size: 10,
            smoothing_factor: 0.3,
            change_threshold: 0.2
        };

        this.init();
    }

    async init() {
        try {
            console.log('Initializing Emotion Analysis Engine...');
            
            // Initialize text emotion analyzer
            await this.initTextAnalyzer();
            
            // Initialize voice emotion analyzer
            await this.initVoiceAnalyzer();
            
            // Initialize multimodal analyzer
            await this.initMultimodalAnalyzer();
            
            // Setup event listeners
            this.setupEventListeners();
            
            // Load emotion history
            this.loadEmotionHistory();
            
            console.log('Emotion Analysis Engine initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize Emotion Analysis Engine:', error);
            throw error;
        }
    }

    async initTextAnalyzer() {
        this.textAnalyzer = {
            analyzeText: async (text, options = {}) => {
                try {
                    // Check cache first
                    const cacheKey = this.generateCacheKey('text', text, options);
                    if (this.analysisCache.has(cacheKey)) {
                        return this.analysisCache.get(cacheKey);
                    }

                    const response = await fetch('/api/analyze-text-emotion', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'X-Requested-With': 'XMLHttpRequest'
                        },
                        body: JSON.stringify({
                            text,
                            language: options.language || 'en',
                            include_intensity: options.includeIntensity !== false,
                            include_categories: options.includeCategories !== false,
                            model_type: options.modelType || this.models.text.model_type
                        })
                    });

                    if (!response.ok) {
                        throw new Error(`Text emotion analysis failed: ${response.status}`);
                    }

                    const result = await response.json();
                    const emotion = this.processTextEmotionResult(result);
                    
                    // Cache the result
                    this.analysisCache.set(cacheKey, emotion);
                    
                    return emotion;

                } catch (error) {
                    console.error('Text emotion analysis failed:', error);
                    return this.getDefaultEmotion('text');
                }
            },

            detectEmotionKeywords: (text) => {
                const keywords = {
                    joy: ['happy', 'excited', 'delighted', 'cheerful', 'elated', '嬉しい', '楽しい'],
                    sadness: ['sad', 'disappointed', 'melancholy', 'depressed', '悲しい', '残念'],
                    anger: ['angry', 'frustrated', 'irritated', 'furious', '怒っている', 'イライラ'],
                    fear: ['afraid', 'worried', 'anxious', 'scared', '怖い', '不安'],
                    surprise: ['surprised', 'amazed', 'shocked', 'astonished', '驚いた'],
                    disgust: ['disgusted', 'revolted', 'repulsed', '嫌悪感']
                };

                const detected = {};
                const normalizedText = text.toLowerCase();

                for (const [emotion, words] of Object.entries(keywords)) {
                    const matches = words.filter(word => normalizedText.includes(word.toLowerCase()));
                    if (matches.length > 0) {
                        detected[emotion] = matches;
                    }
                }

                return detected;
            },

            analyzeSentiment: (text) => {
                // Simple sentiment analysis based on keyword presence
                const positiveWords = ['good', 'great', 'excellent', 'amazing', 'wonderful', 'love', 'like'];
                const negativeWords = ['bad', 'terrible', 'awful', 'hate', 'dislike', 'horrible'];
                
                const normalizedText = text.toLowerCase();
                let score = 0;
                
                positiveWords.forEach(word => {
                    if (normalizedText.includes(word)) score += 1;
                });
                
                negativeWords.forEach(word => {
                    if (normalizedText.includes(word)) score -= 1;
                });
                
                if (score > 0) return 'positive';
                if (score < 0) return 'negative';
                return 'neutral';
            }
        };
    }

    async initVoiceAnalyzer() {
        this.voiceAnalyzer = {
            analyzeAudio: async (audioData, options = {}) => {
                try {
                    const formData = new FormData();
                    formData.append('audio', audioData);
                    formData.append('sample_rate', options.sampleRate || this.models.voice.sample_rate);
                    formData.append('features', JSON.stringify(options.features || this.models.voice.features));
                    formData.append('language', options.language || 'en');

                    const response = await fetch('/api/analyze-voice-emotion', {
                        method: 'POST',
                        headers: {
                            'X-Requested-With': 'XMLHttpRequest'
                        },
                        body: formData
                    });

                    if (!response.ok) {
                        throw new Error(`Voice emotion analysis failed: ${response.status}`);
                    }

                    const result = await response.json();
                    return this.processVoiceEmotionResult(result);

                } catch (error) {
                    console.error('Voice emotion analysis failed:', error);
                    return this.getDefaultEmotion('voice');
                }
            },

            extractAudioFeatures: async (audioBuffer) => {
                try {
                    // Extract basic audio features for emotion analysis
                    const features = {
                        pitch: this.extractPitch(audioBuffer),
                        energy: this.extractEnergy(audioBuffer),
                        spectralCentroid: this.extractSpectralCentroid(audioBuffer),
                        mfcc: this.extractMFCC(audioBuffer),
                        zeroCrossingRate: this.extractZeroCrossingRate(audioBuffer)
                    };

                    return features;

                } catch (error) {
                    console.error('Audio feature extraction failed:', error);
                    return null;
                }
            },

            analyzeRealtime: async (audioChunk) => {
                // Real-time voice emotion analysis for streaming audio
                try {
                    if (audioChunk.length < this.models.voice.chunk_duration) {
                        return null; // Not enough data
                    }

                    const emotion = await this.analyzeAudio(audioChunk, { realtime: true });
                    
                    // Apply smoothing to real-time results
                    return this.smoothEmotionResult(emotion);

                } catch (error) {
                    console.error('Real-time voice analysis failed:', error);
                    return null;
                }
            }
        };
    }

    async initMultimodalAnalyzer() {
        this.multimodalAnalyzer = {
            fuseEmotions: (textEmotion, voiceEmotion, options = {}) => {
                try {
                    const weights = options.weights || this.models.multimodal.weights;
                    const method = options.fusionMethod || this.models.multimodal.fusion_method;

                    let fusedEmotion;

                    switch (method) {
                        case 'weighted_average':
                            fusedEmotion = this.weightedAverageEmotions(textEmotion, voiceEmotion, weights);
                            break;
                        case 'max_confidence':
                            fusedEmotion = this.maxConfidenceEmotion(textEmotion, voiceEmotion);
                            break;
                        case 'ensemble_voting':
                            fusedEmotion = this.ensembleVotingEmotion(textEmotion, voiceEmotion);
                            break;
                        default:
                            fusedEmotion = this.weightedAverageEmotions(textEmotion, voiceEmotion, weights);
                    }

                    // Add fusion metadata
                    fusedEmotion.fusion = {
                        method,
                        weights,
                        sources: ['text', 'voice'],
                        timestamp: Date.now()
                    };

                    return fusedEmotion;

                } catch (error) {
                    console.error('Emotion fusion failed:', error);
                    return textEmotion || voiceEmotion || this.getDefaultEmotion('multimodal');
                }
            },

            analyzeMultimodal: async (text, audioData, options = {}) => {
                try {
                    // Analyze text and voice in parallel
                    const [textEmotion, voiceEmotion] = await Promise.all([
                        this.textAnalyzer.analyzeText(text, options),
                        this.voiceAnalyzer.analyzeAudio(audioData, options)
                    ]);

                    // Fuse the results
                    const fusedEmotion = this.multimodalAnalyzer.fuseEmotions(textEmotion, voiceEmotion, options);

                    return fusedEmotion;

                } catch (error) {
                    console.error('Multimodal emotion analysis failed:', error);
                    return this.getDefaultEmotion('multimodal');
                }
            }
        };
    }

    setupEventListeners() {
        // Listen for text input changes for real-time analysis
        document.addEventListener('textInputChanged', async (event) => {
            if (this.realTimeEnabled) {
                const emotion = await this.analyzeText(event.detail.text);
                this.dispatchEmotionUpdate('text', emotion);
            }
        });

        // Listen for voice input for real-time analysis
        document.addEventListener('voiceInputReceived', async (event) => {
            if (this.realTimeEnabled) {
                const emotion = await this.analyzeVoice(event.detail.audioData);
                this.dispatchEmotionUpdate('voice', emotion);
            }
        });
    }

    async analyzeText(text, options = {}) {
        const startTime = Date.now();
        
        try {
            const emotion = await this.textAnalyzer.analyzeText(text, options);
            
            // Add analysis metadata
            emotion.analysis = {
                type: 'text',
                processingTime: Date.now() - startTime,
                textLength: text.length,
                confidence: emotion.confidence || 0.5
            };

            // Add to history
            this.addToEmotionHistory(emotion);

            return emotion;

        } catch (error) {
            console.error('Text emotion analysis failed:', error);
            throw error;
        }
    }

    async analyzeVoice(audioData, options = {}) {
        const startTime = Date.now();
        
        try {
            const emotion = await this.voiceAnalyzer.analyzeAudio(audioData, options);
            
            // Add analysis metadata
            emotion.analysis = {
                type: 'voice',
                processingTime: Date.now() - startTime,
                audioLength: audioData.size || audioData.length,
                confidence: emotion.confidence || 0.5
            };

            // Add to history
            this.addToEmotionHistory(emotion);

            return emotion;

        } catch (error) {
            console.error('Voice emotion analysis failed:', error);
            throw error;
        }
    }

    async analyzeMultimodal(text, audioData, options = {}) {
        const startTime = Date.now();
        
        try {
            const emotion = await this.multimodalAnalyzer.analyzeMultimodal(text, audioData, options);
            
            // Add analysis metadata
            emotion.analysis = {
                type: 'multimodal',
                processingTime: Date.now() - startTime,
                textLength: text.length,
                audioLength: audioData.size || audioData.length,
                confidence: emotion.confidence || 0.5
            };

            // Add to history
            this.addToEmotionHistory(emotion);

            return emotion;

        } catch (error) {
            console.error('Multimodal emotion analysis failed:', error);
            throw error;
        }
    }

    processTextEmotionResult(result) {
        return {
            primary: result.primary || 'neutral',
            secondary: result.secondary || [],
            sentiment: result.sentiment || 'neutral',
            intensity: result.intensity || 'moderate',
            confidence: result.confidence || 0.5,
            keywords: result.keywords || [],
            categories: result.categories || {},
            timestamp: Date.now(),
            source: 'text'
        };
    }

    processVoiceEmotionResult(result) {
        return {
            primary: result.primary || 'neutral',
            secondary: result.secondary || [],
            sentiment: result.sentiment || 'neutral',
            intensity: result.intensity || 'moderate',
            confidence: result.confidence || 0.5,
            features: result.features || {},
            prosody: result.prosody || {},
            timestamp: Date.now(),
            source: 'voice'
        };
    }

    weightedAverageEmotions(textEmotion, voiceEmotion, weights) {
        const textWeight = weights.text || 0.5;
        const voiceWeight = weights.voice || 0.5;
        
        // Calculate weighted confidence
        const confidence = (textEmotion.confidence * textWeight) + (voiceEmotion.confidence * voiceWeight);
        
        // Determine primary emotion based on highest weighted confidence
        const textScore = this.getEmotionScore(textEmotion.primary) * textWeight;
        const voiceScore = this.getEmotionScore(voiceEmotion.primary) * voiceWeight;
        
        const primary = textScore >= voiceScore ? textEmotion.primary : voiceEmotion.primary;
        
        return {
            primary,
            confidence,
            sentiment: this.fuseSentiments(textEmotion.sentiment, voiceEmotion.sentiment, weights),
            intensity: this.fuseIntensity(textEmotion.intensity, voiceEmotion.intensity, weights),
            sources: { text: textEmotion, voice: voiceEmotion },
            timestamp: Date.now(),
            source: 'multimodal'
        };
    }

    maxConfidenceEmotion(textEmotion, voiceEmotion) {
        return textEmotion.confidence >= voiceEmotion.confidence ? textEmotion : voiceEmotion;
    }

    ensembleVotingEmotion(textEmotion, voiceEmotion) {
        // Simple voting mechanism - if both agree, high confidence, otherwise lower confidence
        const agreement = textEmotion.primary === voiceEmotion.primary;
        
        return {
            primary: agreement ? textEmotion.primary : 'neutral',
            confidence: agreement ? Math.max(textEmotion.confidence, voiceEmotion.confidence) : 0.5,
            sentiment: agreement ? textEmotion.sentiment : 'neutral',
            intensity: agreement ? Math.max(textEmotion.intensity, voiceEmotion.intensity) : 'moderate',
            agreement,
            sources: { text: textEmotion, voice: voiceEmotion },
            timestamp: Date.now(),
            source: 'multimodal'
        };
    }

    fuseSentiments(textSentiment, voiceSentiment, weights) {
        if (textSentiment === voiceSentiment) return textSentiment;
        
        const textWeight = weights.text || 0.5;
        const voiceWeight = weights.voice || 0.5;
        
        return textWeight >= voiceWeight ? textSentiment : voiceSentiment;
    }

    fuseIntensity(textIntensity, voiceIntensity, weights) {
        const intensityLevels = { very_low: 1, low: 2, moderate: 3, high: 4, very_high: 5 };
        const reverseIntensity = { 1: 'very_low', 2: 'low', 3: 'moderate', 4: 'high', 5: 'very_high' };
        
        const textLevel = intensityLevels[textIntensity] || 3;
        const voiceLevel = intensityLevels[voiceIntensity] || 3;
        
        const textWeight = weights.text || 0.5;
        const voiceWeight = weights.voice || 0.5;
        
        const fusedLevel = Math.round((textLevel * textWeight) + (voiceLevel * voiceWeight));
        return reverseIntensity[Math.max(1, Math.min(5, fusedLevel))];
    }

    getEmotionScore(emotion) {
        const emotionScores = {
            joy: 5, excitement: 4, contentment: 3,
            sadness: 2, melancholy: 2, grief: 1,
            anger: 4, rage: 5, annoyance: 3,
            fear: 3, terror: 5, anxiety: 4,
            surprise: 4, amazement: 5, confusion: 2,
            disgust: 3, revulsion: 4, contempt: 3,
            neutral: 2.5
        };
        
        return emotionScores[emotion] || 2.5;
    }

    smoothEmotionResult(newEmotion) {
        if (this.emotionHistory.length === 0) {
            return newEmotion;
        }

        const recentEmotions = this.emotionHistory.slice(-3); // Last 3 emotions
        const smoothingFactor = this.realtimeSettings.smoothing_factor;
        
        // Apply exponential smoothing to confidence
        let smoothedConfidence = newEmotion.confidence;
        recentEmotions.forEach(emotion => {
            smoothedConfidence = (smoothingFactor * emotion.confidence) + ((1 - smoothingFactor) * smoothedConfidence);
        });

        return {
            ...newEmotion,
            confidence: smoothedConfidence,
            smoothed: true
        };
    }

    addToEmotionHistory(emotion) {
        this.emotionHistory.push(emotion);
        
        // Keep only recent history
        if (this.emotionHistory.length > 100) {
            this.emotionHistory = this.emotionHistory.slice(-50);
        }

        // Save to localStorage
        this.saveEmotionHistory();
    }

    dispatchEmotionUpdate(type, emotion) {
        document.dispatchEvent(new CustomEvent('emotionAnalyzed', {
            detail: { type, emotion }
        }));
    }

    getDefaultEmotion(source) {
        return {
            primary: 'neutral',
            sentiment: 'neutral',
            intensity: 'moderate',
            confidence: 0.5,
            timestamp: Date.now(),
            source
        };
    }

    generateCacheKey(type, input, options) {
        const key = `${type}_${typeof input === 'string' ? input : 'audio'}_${JSON.stringify(options)}`;
        return btoa(key).replace(/[^a-zA-Z0-9]/g, '');
    }

    // Audio feature extraction methods (simplified versions)
    extractPitch(audioBuffer) {
        // Simplified pitch extraction - would need more sophisticated algorithm
        return { mean: 150, std: 20, range: [100, 200] };
    }

    extractEnergy(audioBuffer) {
        // Simplified energy extraction
        return { mean: 0.5, std: 0.1, max: 0.8 };
    }

    extractSpectralCentroid(audioBuffer) {
        // Simplified spectral centroid
        return { mean: 2000, std: 500 };
    }

    extractMFCC(audioBuffer) {
        // Simplified MFCC extraction
        return new Array(13).fill(0).map(() => Math.random() * 0.1);
    }

    extractZeroCrossingRate(audioBuffer) {
        // Simplified zero crossing rate
        return { mean: 0.05, std: 0.02 };
    }

    enableRealTimeAnalysis() {
        this.realTimeEnabled = true;
    }

    disableRealTimeAnalysis() {
        this.realTimeEnabled = false;
    }

    getEmotionHistory(limit = 20) {
        return this.emotionHistory.slice(-limit);
    }

    clearEmotionHistory() {
        this.emotionHistory = [];
        localStorage.removeItem('emotion_history');
    }

    loadEmotionHistory() {
        try {
            const saved = localStorage.getItem('emotion_history');
            if (saved) {
                this.emotionHistory = JSON.parse(saved);
            }
        } catch (error) {
            console.warn('Failed to load emotion history:', error);
        }
    }

    saveEmotionHistory() {
        try {
            localStorage.setItem('emotion_history', JSON.stringify(this.emotionHistory.slice(-50)));
        } catch (error) {
            console.warn('Failed to save emotion history:', error);
        }
    }

    getStatus() {
        return {
            textAnalyzer: !!this.textAnalyzer,
            voiceAnalyzer: !!this.voiceAnalyzer,
            multimodalAnalyzer: !!this.multimodalAnalyzer,
            realTimeEnabled: this.realTimeEnabled,
            historyLength: this.emotionHistory.length,
            cacheSize: this.analysisCache.size
        };
    }
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EmotionAnalysisEngine;
}

// Global access
window.EmotionAnalysisEngine = EmotionAnalysisEngine;