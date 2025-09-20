/**
 * AI Search Engine Module
 * Advanced AI-powered search with multiple model support, semantic search, and streaming responses
 */

class AISearchEngine {
    constructor(config) {
        this.config = config;
        this.currentModel = 'gpt-4';
        this.searchHistory = [];
        this.learningData = new Map();
        this.emotionAnalyzer = null;
        this.semanticEngine = null;
        this.streamingActive = false;
        this.searchCache = new Map();
        
        this.init();
    }

    async init() {
        try {
            console.log('Initializing AI Search Engine...');
            
            // Initialize emotion analyzer
            await this.initEmotionAnalyzer();
            
            // Initialize semantic search engine
            await this.initSemanticEngine();
            
            // Load user preferences
            await this.loadUserPreferences();
            
            // Setup event listeners
            this.setupEventListeners();
            
            console.log('AI Search Engine initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize AI Search Engine:', error);
            throw error;
        }
    }

    async initEmotionAnalyzer() {
        this.emotionAnalyzer = {
            analyzeText: async (text) => {
                try {
                    const response = await fetch('/api/analyze-emotion', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'X-Requested-With': 'XMLHttpRequest'
                        },
                        body: JSON.stringify({
                            text: text,
                            type: 'text'
                        })
                    });
                    
                    const result = await response.json();
                    return result.emotion || { sentiment: 'neutral', confidence: 0.5 };
                    
                } catch (error) {
                    console.warn('Text emotion analysis failed:', error);
                    return { sentiment: 'neutral', confidence: 0.5 };
                }
            },
            
            analyzeVoice: async (audioData) => {
                try {
                    const formData = new FormData();
                    formData.append('audio', audioData);
                    formData.append('type', 'voice');
                    
                    const response = await fetch('/api/analyze-emotion', {
                        method: 'POST',
                        headers: {
                            'X-Requested-With': 'XMLHttpRequest'
                        },
                        body: formData
                    });
                    
                    const result = await response.json();
                    return result.emotion || { sentiment: 'neutral', confidence: 0.5 };
                    
                } catch (error) {
                    console.warn('Voice emotion analysis failed:', error);
                    return { sentiment: 'neutral', confidence: 0.5 };
                }
            }
        };
    }

    async initSemanticEngine() {
        this.semanticEngine = {
            generateEmbedding: async (text) => {
                try {
                    const response = await fetch('/api/generate-embedding', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'X-Requested-With': 'XMLHttpRequest'
                        },
                        body: JSON.stringify({ text })
                    });
                    
                    const result = await response.json();
                    return result.embedding || [];
                    
                } catch (error) {
                    console.warn('Embedding generation failed:', error);
                    return [];
                }
            },
            
            semanticSearch: async (query, limit = 10) => {
                try {
                    const response = await fetch('/api/semantic-search', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'X-Requested-With': 'XMLHttpRequest'
                        },
                        body: JSON.stringify({ query, limit })
                    });
                    
                    const result = await response.json();
                    return result.results || [];
                    
                } catch (error) {
                    console.warn('Semantic search failed:', error);
                    return [];
                }
            }
        };
    }

    setupEventListeners() {
        // Model selection change
        document.addEventListener('modelChanged', (event) => {
            this.currentModel = event.detail.model;
            this.saveUserPreference('selectedModel', this.currentModel);
        });

        // Search type change
        document.addEventListener('searchTypeChanged', (event) => {
            this.saveUserPreference('searchType', event.detail.type);
        });

        // Theme change
        document.addEventListener('themeChanged', (event) => {
            this.saveUserPreference('theme', event.detail.theme);
        });
    }

    async search(query, options = {}) {
        try {
            const searchId = this.generateSearchId();
            const startTime = Date.now();
            
            console.log(`Starting AI search [${searchId}]:`, query);

            // Validate input
            if (!query || typeof query !== 'string' || query.trim().length === 0) {
                throw new Error('Invalid search query');
            }

            // Check cache first
            const cacheKey = this.generateCacheKey(query, options);
            if (this.searchCache.has(cacheKey) && !options.forceRefresh) {
                console.log('Returning cached result');
                return this.searchCache.get(cacheKey);
            }

            // Prepare search parameters
            const searchParams = {
                query: query.trim(),
                model: options.model || this.currentModel,
                searchType: options.searchType || 'hybrid',
                includeEmotion: options.includeEmotion !== false,
                streaming: options.streaming !== false,
                maxResults: options.maxResults || 10,
                searchId: searchId
            };

            // Analyze query emotion
            let queryEmotion = null;
            if (searchParams.includeEmotion) {
                queryEmotion = await this.emotionAnalyzer.analyzeText(query);
            }

            // Perform search based on type
            let results;
            switch (searchParams.searchType) {
                case 'semantic':
                    results = await this.performSemanticSearch(searchParams);
                    break;
                case 'voice':
                    results = await this.performVoiceSearch(searchParams);
                    break;
                case 'hybrid':
                default:
                    results = await this.performHybridSearch(searchParams);
                    break;
            }

            // Add metadata
            results.searchMetadata = {
                searchId,
                query,
                model: searchParams.model,
                searchType: searchParams.searchType,
                emotion: queryEmotion,
                timestamp: new Date().toISOString(),
                responseTime: Date.now() - startTime
            };

            // Cache results
            this.searchCache.set(cacheKey, results);
            
            // Record learning data
            this.recordLearningData(searchParams, results);
            
            // Add to search history
            this.addToSearchHistory(results.searchMetadata);

            console.log(`AI search completed [${searchId}]:`, results.searchMetadata.responseTime + 'ms');
            return results;

        } catch (error) {
            console.error('AI search failed:', error);
            throw error;
        }
    }

    async performSemanticSearch(params) {
        try {
            // Generate embedding for query
            const queryEmbedding = await this.semanticEngine.generateEmbedding(params.query);
            
            // Perform semantic search
            const semanticResults = await this.semanticEngine.semanticSearch(params.query, params.maxResults);
            
            // Format results
            return {
                type: 'semantic',
                results: semanticResults,
                embedding: queryEmbedding
            };
            
        } catch (error) {
            console.error('Semantic search failed:', error);
            throw error;
        }
    }

    async performVoiceSearch(params) {
        try {
            const response = await fetch('/api/voice-search', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: JSON.stringify(params)
            });

            if (!response.ok) {
                throw new Error(`Voice search failed: ${response.status}`);
            }

            return await response.json();
            
        } catch (error) {
            console.error('Voice search failed:', error);
            throw error;
        }
    }

    async performHybridSearch(params) {
        try {
            if (params.streaming) {
                return await this.performStreamingSearch(params);
            } else {
                return await this.performBatchSearch(params);
            }
            
        } catch (error) {
            console.error('Hybrid search failed:', error);
            throw error;
        }
    }

    async performStreamingSearch(params) {
        return new Promise((resolve, reject) => {
            try {
                const eventSource = new EventSource(`/api/streaming-search?${new URLSearchParams(params)}`);
                let results = { chunks: [], complete: false };
                
                this.streamingActive = true;

                eventSource.onmessage = (event) => {
                    try {
                        const data = JSON.parse(event.data);
                        
                        if (data.type === 'chunk') {
                            results.chunks.push(data.content);
                            
                            // Dispatch streaming update event
                            document.dispatchEvent(new CustomEvent('streamingUpdate', {
                                detail: {
                                    searchId: params.searchId,
                                    chunk: data.content,
                                    total: results.chunks.length
                                }
                            }));
                            
                        } else if (data.type === 'complete') {
                            results.complete = true;
                            results.fullResponse = results.chunks.join('');
                            results.metadata = data.metadata;
                            
                            eventSource.close();
                            this.streamingActive = false;
                            resolve(results);
                            
                        } else if (data.type === 'error') {
                            eventSource.close();
                            this.streamingActive = false;
                            reject(new Error(data.message || 'Streaming search failed'));
                        }
                        
                    } catch (parseError) {
                        console.warn('Failed to parse streaming data:', parseError);
                    }
                };

                eventSource.onerror = (error) => {
                    console.error('EventSource error:', error);
                    eventSource.close();
                    this.streamingActive = false;
                    reject(new Error('Streaming connection failed'));
                };

                // Set timeout for streaming
                setTimeout(() => {
                    if (this.streamingActive) {
                        eventSource.close();
                        this.streamingActive = false;
                        reject(new Error('Streaming search timeout'));
                    }
                }, 30000); // 30 second timeout

            } catch (error) {
                reject(error);
            }
        });
    }

    async performBatchSearch(params) {
        try {
            const response = await fetch('/api/batch-search', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: JSON.stringify(params)
            });

            if (!response.ok) {
                throw new Error(`Batch search failed: ${response.status}`);
            }

            return await response.json();
            
        } catch (error) {
            console.error('Batch search failed:', error);
            throw error;
        }
    }

    stopStreaming() {
        this.streamingActive = false;
        // Additional cleanup if needed
    }

    recordLearningData(params, results) {
        try {
            const learningEntry = {
                timestamp: Date.now(),
                query: params.query,
                model: params.model,
                searchType: params.searchType,
                responseTime: results.searchMetadata?.responseTime || 0,
                successful: results.complete !== false
            };

            const key = `${params.model}_${params.searchType}`;
            if (!this.learningData.has(key)) {
                this.learningData.set(key, []);
            }
            
            this.learningData.get(key).push(learningEntry);

            // Keep only last 1000 entries per key
            const entries = this.learningData.get(key);
            if (entries.length > 1000) {
                entries.splice(0, entries.length - 1000);
            }

            // Save to localStorage periodically
            this.saveLearningData();
            
        } catch (error) {
            console.warn('Failed to record learning data:', error);
        }
    }

    addToSearchHistory(metadata) {
        try {
            this.searchHistory.unshift(metadata);
            
            // Keep only last 100 searches
            if (this.searchHistory.length > 100) {
                this.searchHistory = this.searchHistory.slice(0, 100);
            }

            // Save to localStorage
            localStorage.setItem('ai_search_history', JSON.stringify(this.searchHistory));
            
            // Dispatch history update event
            document.dispatchEvent(new CustomEvent('searchHistoryUpdated', {
                detail: { history: this.searchHistory }
            }));
            
        } catch (error) {
            console.warn('Failed to add to search history:', error);
        }
    }

    getSearchHistory(limit = 20) {
        return this.searchHistory.slice(0, limit);
    }

    clearSearchHistory() {
        this.searchHistory = [];
        localStorage.removeItem('ai_search_history');
        
        document.dispatchEvent(new CustomEvent('searchHistoryUpdated', {
            detail: { history: [] }
        }));
    }

    getLearningInsights() {
        try {
            const insights = {};
            
            for (const [key, entries] of this.learningData.entries()) {
                const [model, searchType] = key.split('_');
                
                if (entries.length > 0) {
                    const successful = entries.filter(e => e.successful).length;
                    const avgResponseTime = entries.reduce((sum, e) => sum + e.responseTime, 0) / entries.length;
                    
                    insights[key] = {
                        model,
                        searchType,
                        totalSearches: entries.length,
                        successRate: (successful / entries.length) * 100,
                        averageResponseTime: Math.round(avgResponseTime),
                        recentSearches: entries.slice(-10)
                    };
                }
            }
            
            return insights;
            
        } catch (error) {
            console.warn('Failed to generate learning insights:', error);
            return {};
        }
    }

    async loadUserPreferences() {
        try {
            const preferences = localStorage.getItem('ai_search_preferences');
            if (preferences) {
                const parsed = JSON.parse(preferences);
                this.currentModel = parsed.selectedModel || 'gpt-4';
            }

            const history = localStorage.getItem('ai_search_history');
            if (history) {
                this.searchHistory = JSON.parse(history);
            }

            await this.loadLearningData();
            
        } catch (error) {
            console.warn('Failed to load user preferences:', error);
        }
    }

    saveUserPreference(key, value) {
        try {
            const preferences = JSON.parse(localStorage.getItem('ai_search_preferences') || '{}');
            preferences[key] = value;
            localStorage.setItem('ai_search_preferences', JSON.stringify(preferences));
            
        } catch (error) {
            console.warn('Failed to save user preference:', error);
        }
    }

    async loadLearningData() {
        try {
            const data = localStorage.getItem('ai_learning_data');
            if (data) {
                const parsed = JSON.parse(data);
                this.learningData = new Map(Object.entries(parsed));
            }
        } catch (error) {
            console.warn('Failed to load learning data:', error);
        }
    }

    saveLearningData() {
        try {
            const data = Object.fromEntries(this.learningData);
            localStorage.setItem('ai_learning_data', JSON.stringify(data));
        } catch (error) {
            console.warn('Failed to save learning data:', error);
        }
    }

    generateSearchId() {
        return `search_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    generateCacheKey(query, options) {
        const key = `${query}_${options.model || this.currentModel}_${options.searchType || 'hybrid'}`;
        return btoa(key).replace(/[^a-zA-Z0-9]/g, '');
    }

    clearCache() {
        this.searchCache.clear();
    }

    getStatus() {
        return {
            initialized: !!this.emotionAnalyzer && !!this.semanticEngine,
            currentModel: this.currentModel,
            streamingActive: this.streamingActive,
            cacheSize: this.searchCache.size,
            historyLength: this.searchHistory.length,
            learningDataSize: this.learningData.size
        };
    }
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AISearchEngine;
}

// Global access
window.AISearchEngine = AISearchEngine;