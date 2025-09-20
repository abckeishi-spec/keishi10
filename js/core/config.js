/**
 * アプリケーション設定 - 統一設定管理
 * 環境変数・API設定・機能フラグ・UI設定
 */

export const AppConfig = {
    // アプリケーション基本情報
    app: {
        name: 'AI検索・チャットシステム',
        version: '2.0.0',
        build: 'production',
        debug: false
    },

    // API設定
    api: {
        baseURL: '/api/v1',
        timeout: 30000,
        retries: 3,
        retryDelay: 1000,
        endpoints: {
            search: '/search',
            chat: '/chat',
            voice: '/voice/recognize',
            emotion: '/emotion/analyze',
            feedback: '/learning/feedback',
            analytics: '/analytics',
            stream: '/stream/chat'
        }
    },

    // WebSocket設定
    websocket: {
        url: `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws`,
        autoReconnect: true,
        reconnectInterval: 5000,
        maxReconnectAttempts: 10,
        heartbeatInterval: 30000
    },

    // キャッシュ設定
    cache: {
        maxSize: 100 * 1024 * 1024, // 100MB
        defaultTTL: 3600000, // 1時間
        strategy: 'lru', // least recently used
        storageType: 'indexedDB' // localStorage, sessionStorage, indexedDB
    },

    // 機能設定
    features: {
        aiSearch: {
            enabled: true,
            defaultModel: 'gpt-4',
            supportedModels: ['gpt-4', 'gpt-3.5-turbo', 'claude-3', 'gemini-pro'],
            maxTokens: 4096,
            temperature: 0.7,
            streaming: true
        },
        
        voiceRecognition: {
            enabled: true,
            defaultLanguage: 'ja-JP',
            supportedLanguages: ['ja-JP', 'en-US', 'zh-CN', 'ko-KR'],
            continuous: true,
            interimResults: true,
            maxAlternatives: 3,
            noiseReduction: true,
            echoCancellation: true,
            autoGainControl: true
        },

        streaming: {
            enabled: true,
            chunkSize: 1024,
            bufferSize: 4096,
            timeout: 5000,
            compression: true
        },

        emotionAnalysis: {
            enabled: true,
            models: ['text-sentiment', 'voice-emotion', 'multimodal'],
            languages: ['ja', 'en'],
            realtime: true,
            confidence_threshold: 0.7
        },

        learningSystem: {
            enabled: true,
            autoLearn: true,
            feedbackCollection: true,
            personalization: true,
            adaptiveResponses: true,
            privacyMode: false
        },

        semanticSearch: {
            enabled: true,
            embeddingModel: 'text-embedding-ada-002',
            similarityThreshold: 0.75,
            maxResults: 10,
            rerank: true,
            contextWindow: 5
        }
    },

    // UI設定
    ui: {
        theme: {
            default: 'light',
            auto: false, // システム設定に従う
            persistence: true // ローカルストレージに保存
        },
        
        animations: {
            enabled: true,
            duration: 300,
            easing: 'ease-in-out',
            reducedMotion: false // アクセシビリティ対応
        },
        
        responsive: {
            breakpoints: {
                xs: 575,
                sm: 767,
                md: 991,
                lg: 1199,
                xl: 1200
            }
        },

        notifications: {
            position: 'top-right',
            duration: 5000,
            maxNotifications: 5,
            sound: false
        },

        search: {
            placeholder: 'AIに質問やお話ししたいことを入力してください。音声入力も利用できます。',
            minLength: 1,
            maxLength: 2000,
            debounceDelay: 300,
            autoSubmit: false,
            saveHistory: true,
            maxHistory: 50
        }
    },

    // パフォーマンス設定
    performance: {
        preload: {
            critical: true,
            images: false,
            fonts: true
        },
        
        lazy: {
            images: true,
            components: true,
            threshold: 0.1
        },
        
        debounce: {
            search: 300,
            resize: 250,
            scroll: 16
        },

        compression: {
            enabled: true,
            threshold: 1024 // bytes
        }
    },

    // セキュリティ設定
    security: {
        csp: {
            enabled: true,
            reportOnly: false
        },
        
        sanitization: {
            input: true,
            output: true
        },
        
        rateLimiting: {
            requests: 100,
            window: 60000, // 1分
            punishment: 300000 // 5分
        }
    },

    // 分析・モニタリング
    analytics: {
        enabled: true,
        trackingId: 'AI-SEARCH-001',
        events: {
            pageView: true,
            userInteraction: true,
            errors: true,
            performance: true
        },
        
        privacy: {
            anonymizeIP: true,
            respectDoNotTrack: true,
            cookieConsent: true
        }
    },

    // 開発・デバッグ
    development: {
        logging: {
            level: 'info', // error, warn, info, debug
            console: true,
            remote: false
        },
        
        debugging: {
            enabled: false,
            verbose: false,
            showFPS: false,
            showMemory: false
        },

        testing: {
            mockAPI: false,
            mockDelay: 1000,
            errorSimulation: false
        }
    }
};

/**
 * 環境別設定
 */
export const EnvironmentConfig = {
    development: {
        api: {
            baseURL: 'http://localhost:8000/api/v1'
        },
        websocket: {
            url: 'ws://localhost:8000/ws'
        },
        development: {
            logging: {
                level: 'debug',
                console: true
            },
            debugging: {
                enabled: true,
                verbose: true
            }
        }
    },

    staging: {
        api: {
            baseURL: 'https://staging-api.example.com/v1'
        },
        websocket: {
            url: 'wss://staging-api.example.com/ws'
        }
    },

    production: {
        development: {
            logging: {
                level: 'error',
                console: false,
                remote: true
            },
            debugging: {
                enabled: false
            }
        }
    }
};

/**
 * 設定マージ関数
 */
function mergeConfig(base, override) {
    const result = { ...base };
    
    for (const key in override) {
        if (typeof override[key] === 'object' && override[key] !== null && !Array.isArray(override[key])) {
            result[key] = mergeConfig(result[key] || {}, override[key]);
        } else {
            result[key] = override[key];
        }
    }
    
    return result;
}

/**
 * 環境設定適用
 */
function applyEnvironmentConfig() {
    const environment = process.env.NODE_ENV || 'production';
    const envConfig = EnvironmentConfig[environment];
    
    if (envConfig) {
        return mergeConfig(AppConfig, envConfig);
    }
    
    return AppConfig;
}

// 最終設定をエクスポート
export const Config = applyEnvironmentConfig();

/**
 * 動的設定更新
 */
export class ConfigManager {
    constructor() {
        this.config = { ...Config };
        this.listeners = new Map();
    }

    /**
     * 設定値取得
     */
    get(path, defaultValue = null) {
        const keys = path.split('.');
        let value = this.config;
        
        for (const key of keys) {
            if (value && typeof value === 'object' && key in value) {
                value = value[key];
            } else {
                return defaultValue;
            }
        }
        
        return value;
    }

    /**
     * 設定値更新
     */
    set(path, value) {
        const keys = path.split('.');
        let current = this.config;
        
        for (let i = 0; i < keys.length - 1; i++) {
            const key = keys[i];
            if (!(key in current) || typeof current[key] !== 'object') {
                current[key] = {};
            }
            current = current[key];
        }
        
        const lastKey = keys[keys.length - 1];
        const oldValue = current[lastKey];
        current[lastKey] = value;
        
        // 変更通知
        this.notifyChange(path, value, oldValue);
        
        return true;
    }

    /**
     * 設定変更監視
     */
    watch(path, callback) {
        if (!this.listeners.has(path)) {
            this.listeners.set(path, []);
        }
        this.listeners.get(path).push(callback);
        
        // アンサブスクライブ関数を返す
        return () => {
            const callbacks = this.listeners.get(path);
            if (callbacks) {
                const index = callbacks.indexOf(callback);
                if (index > -1) {
                    callbacks.splice(index, 1);
                }
            }
        };
    }

    /**
     * 変更通知
     */
    notifyChange(path, newValue, oldValue) {
        // 正確なパスマッチ
        if (this.listeners.has(path)) {
            this.listeners.get(path).forEach(callback => {
                callback(newValue, oldValue, path);
            });
        }
        
        // 親パスマッチ
        const pathParts = path.split('.');
        for (let i = pathParts.length - 1; i > 0; i--) {
            const parentPath = pathParts.slice(0, i).join('.');
            if (this.listeners.has(parentPath)) {
                this.listeners.get(parentPath).forEach(callback => {
                    callback(this.get(parentPath), oldValue, parentPath);
                });
            }
        }
    }

    /**
     * 設定リセット
     */
    reset(path = null) {
        if (path) {
            const defaultValue = this.getDefault(path);
            this.set(path, defaultValue);
        } else {
            this.config = { ...Config };
            this.notifyChange('', this.config, {});
        }
    }

    /**
     * デフォルト値取得
     */
    getDefault(path) {
        const keys = path.split('.');
        let value = Config;
        
        for (const key of keys) {
            if (value && typeof value === 'object' && key in value) {
                value = value[key];
            } else {
                return null;
            }
        }
        
        return value;
    }

    /**
     * 設定永続化
     */
    save() {
        try {
            localStorage.setItem('ai_search_config', JSON.stringify(this.config));
            return true;
        } catch (error) {
            console.error('設定保存エラー:', error);
            return false;
        }
    }

    /**
     * 設定読み込み
     */
    load() {
        try {
            const saved = localStorage.getItem('ai_search_config');
            if (saved) {
                const savedConfig = JSON.parse(saved);
                this.config = mergeConfig(Config, savedConfig);
                return true;
            }
        } catch (error) {
            console.error('設定読み込みエラー:', error);
        }
        return false;
    }

    /**
     * 設定検証
     */
    validate(path, value) {
        // 基本的な型チェック
        const currentValue = this.get(path);
        if (currentValue !== null && typeof value !== typeof currentValue) {
            return false;
        }
        
        // 特定の検証ルール
        switch (path) {
            case 'api.timeout':
                return typeof value === 'number' && value > 0 && value <= 300000;
            case 'ui.theme.default':
                return ['light', 'dark', 'auto'].includes(value);
            case 'features.voiceRecognition.defaultLanguage':
                return this.get('features.voiceRecognition.supportedLanguages', []).includes(value);
        }
        
        return true;
    }
}

// グローバル設定マネージャー
export const configManager = new ConfigManager();

// 初期設定読み込み
configManager.load();

export default Config;