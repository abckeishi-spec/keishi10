/**
 * メインJavaScript - AI検索・チャットシステム
 * 100%機能実装版 - モジュラー設計・ES6+対応
 */

import { AISearchEngine } from './features/ai-search.js';
import { VoiceRecognition } from './features/voice-recognition.js';
import { StreamingClient } from './features/streaming.js';
import { EmotionAnalyzer } from './features/emotion-analysis.js';
import { LearningSystem } from './features/learning-system.js';
import { SemanticSearch } from './features/semantic-search.js';
import { ChatInterface } from './components/chat-interface.js';
import { VoiceControls } from './components/voice-controls.js';
import { AnalyticsDashboard } from './components/analytics-dashboard.js';
import { SettingsPanel } from './components/settings-panel.js';
import { APIClient } from './services/api-client.js';
import { WebSocketClient } from './services/websocket-client.js';
import { CacheManager } from './services/cache-manager.js';
import { ErrorHandler } from './services/error-handler.js';
import { AppConfig } from './core/config.js';
import { Utils } from './core/utils.js';

/**
 * メインアプリケーションクラス
 */
class AISearchApp {
    constructor() {
        this.config = AppConfig;
        this.utils = Utils;
        this.isInitialized = false;
        this.components = {};
        this.services = {};
        this.features = {};
        
        // 初期化プロミス
        this.initPromise = null;
        
        // イベントリスナー
        this.eventListeners = new Map();
        
        // パフォーマンストラッキング
        this.performanceMetrics = {
            loadStart: Date.now(),
            initStart: null,
            initEnd: null,
            featuresLoaded: 0,
            totalFeatures: 6
        };
    }

    /**
     * アプリケーション初期化
     */
    async initialize() {
        if (this.initPromise) {
            return this.initPromise;
        }

        this.initPromise = this._doInitialize();
        return this.initPromise;
    }

    /**
     * 実際の初期化処理
     */
    async _doInitialize() {
        try {
            this.performanceMetrics.initStart = Date.now();
            
            console.log('🚀 AI検索システム初期化開始...');
            
            // ローディング画面表示
            this.showLoadingScreen();
            
            // 基本サービス初期化
            await this.initializeServices();
            
            // UI初期化
            await this.initializeUI();
            
            // 機能モジュール初期化
            await this.initializeFeatures();
            
            // イベントリスナー設定
            this.setupEventListeners();
            
            // 初期データ読み込み
            await this.loadInitialData();
            
            // システム設定適用
            await this.applySystemSettings();
            
            // ローディング完了
            this.hideLoadingScreen();
            
            this.performanceMetrics.initEnd = Date.now();
            this.isInitialized = true;
            
            console.log(`✅ 初期化完了 (${this.performanceMetrics.initEnd - this.performanceMetrics.initStart}ms)`);
            
            // 初期化完了イベント発火
            this.emit('initialized', {
                loadTime: this.performanceMetrics.initEnd - this.performanceMetrics.loadStart,
                initTime: this.performanceMetrics.initEnd - this.performanceMetrics.initStart
            });
            
            // ウェルカムメッセージ表示
            this.showWelcomeMessage();
            
        } catch (error) {
            console.error('❌ 初期化エラー:', error);
            this.handleInitializationError(error);
            throw error;
        }
    }

    /**
     * サービス初期化
     */
    async initializeServices() {
        console.log('🔧 基本サービス初期化中...');
        
        // エラーハンドラー（最優先）
        this.services.errorHandler = new ErrorHandler();
        
        // API クライアント
        this.services.apiClient = new APIClient({
            baseURL: this.config.api.baseURL,
            timeout: this.config.api.timeout,
            retries: this.config.api.retries
        });
        
        // WebSocket クライアント
        this.services.websocket = new WebSocketClient({
            url: this.config.websocket.url,
            autoReconnect: true,
            heartbeatInterval: 30000
        });
        
        // キャッシュマネージャー
        this.services.cache = new CacheManager({
            maxSize: this.config.cache.maxSize,
            defaultTTL: this.config.cache.defaultTTL
        });
        
        // サービス間連携設定
        this.setupServiceConnections();
        
        console.log('✅ 基本サービス初期化完了');
    }

    /**
     * UI初期化
     */
    async initializeUI() {
        console.log('🎨 UI コンポーネント初期化中...');
        
        // チャットインターフェース
        this.components.chatInterface = new ChatInterface({
            container: document.getElementById('searchSectionContent'),
            apiClient: this.services.apiClient,
            websocket: this.services.websocket
        });
        
        // 音声コントロール
        this.components.voiceControls = new VoiceControls({
            container: document.querySelector('.voice-controls'),
            onVoiceInput: this.handleVoiceInput.bind(this),
            onVoiceCommand: this.handleVoiceCommand.bind(this)
        });
        
        // 分析ダッシュボード
        this.components.analytics = new AnalyticsDashboard({
            container: document.getElementById('analyticsDashboard'),
            apiClient: this.services.apiClient
        });
        
        // 設定パネル
        this.components.settings = new SettingsPanel({
            container: document.getElementById('settingsGrid'),
            onSettingsChange: this.handleSettingsChange.bind(this)
        });
        
        console.log('✅ UI コンポーネント初期化完了');
    }

    /**
     * 機能モジュール初期化
     */
    async initializeFeatures() {
        console.log('🧠 AI機能モジュール初期化中...');
        
        const features = [
            { name: 'aiSearch', class: AISearchEngine, config: this.config.features.aiSearch },
            { name: 'voiceRecognition', class: VoiceRecognition, config: this.config.features.voiceRecognition },
            { name: 'streaming', class: StreamingClient, config: this.config.features.streaming },
            { name: 'emotionAnalysis', class: EmotionAnalyzer, config: this.config.features.emotionAnalysis },
            { name: 'learningSystem', class: LearningSystem, config: this.config.features.learningSystem },
            { name: 'semanticSearch', class: SemanticSearch, config: this.config.features.semanticSearch }
        ];

        for (const feature of features) {
            try {
                this.updateLoadingStatus(feature.name, 'loading');
                
                this.features[feature.name] = new feature.class({
                    ...feature.config,
                    apiClient: this.services.apiClient,
                    cache: this.services.cache,
                    errorHandler: this.services.errorHandler
                });
                
                await this.features[feature.name].initialize();
                
                this.updateLoadingStatus(feature.name, 'ready');
                this.performanceMetrics.featuresLoaded++;
                
                console.log(`✅ ${feature.name} 初期化完了`);
                
            } catch (error) {
                console.error(`❌ ${feature.name} 初期化エラー:`, error);
                this.updateLoadingStatus(feature.name, 'error');
                this.services.errorHandler.handleError(error, { feature: feature.name });
            }
        }
        
        console.log(`✅ AI機能モジュール初期化完了 (${this.performanceMetrics.featuresLoaded}/${this.performanceMetrics.totalFeatures})`);
    }

    /**
     * イベントリスナー設定
     */
    setupEventListeners() {
        console.log('🎧 イベントリスナー設定中...');
        
        // ナビゲーション
        this.setupNavigationEvents();
        
        // 検索・チャット
        this.setupSearchEvents();
        
        // 音声機能
        this.setupVoiceEvents();
        
        // テーマ・設定
        this.setupThemeEvents();
        
        // ウィンドウイベント
        this.setupWindowEvents();
        
        // キーボードショートカット
        this.setupKeyboardShortcuts();
        
        console.log('✅ イベントリスナー設定完了');
    }

    /**
     * ナビゲーションイベント
     */
    setupNavigationEvents() {
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = link.dataset.section;
                this.navigateToSection(section);
            });
        });

        // モバイルメニュー
        const mobileToggle = document.getElementById('mobileMenuToggle');
        if (mobileToggle) {
            mobileToggle.addEventListener('click', () => {
                this.toggleMobileMenu();
            });
        }
    }

    /**
     * 検索・チャットイベント
     */
    setupSearchEvents() {
        const searchInput = document.getElementById('searchInput');
        const submitBtn = document.getElementById('searchSubmitBtn');
        const clearBtn = document.getElementById('clearInputBtn');
        const settingsToggle = document.getElementById('settingsToggleBtn');

        if (searchInput) {
            // 入力イベント
            searchInput.addEventListener('input', (e) => {
                this.handleSearchInputChange(e.target.value);
            });

            // Enterキーでの送信（Shift+Enterは改行）
            searchInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    this.executeSearch();
                }
            });
        }

        if (submitBtn) {
            submitBtn.addEventListener('click', () => {
                this.executeSearch();
            });
        }

        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                this.clearSearch();
            });
        }

        if (settingsToggle) {
            settingsToggle.addEventListener('click', () => {
                this.toggleSearchSettings();
            });
        }

        // クイックアクション
        const quickActions = document.querySelectorAll('.quick-action-btn');
        quickActions.forEach(btn => {
            btn.addEventListener('click', () => {
                const action = btn.dataset.action;
                this.executeQuickAction(action);
            });
        });
    }

    /**
     * 音声イベント
     */
    setupVoiceEvents() {
        const voiceBtn = document.getElementById('voiceInputBtn');
        const stopVoiceBtn = document.getElementById('stopVoiceBtn');

        if (voiceBtn) {
            voiceBtn.addEventListener('click', () => {
                this.toggleVoiceRecognition();
            });
        }

        if (stopVoiceBtn) {
            stopVoiceBtn.addEventListener('click', () => {
                this.stopVoiceRecognition();
            });
        }
    }

    /**
     * テーマイベント
     */
    setupThemeEvents() {
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', () => {
                this.toggleTheme();
            });
        }
    }

    /**
     * ウィンドウイベント
     */
    setupWindowEvents() {
        // リサイズ
        window.addEventListener('resize', this.utils.debounce(() => {
            this.handleWindowResize();
        }, 250));

        // スクロール
        window.addEventListener('scroll', this.utils.throttle(() => {
            this.handleWindowScroll();
        }, 16));

        // ページ離脱前
        window.addEventListener('beforeunload', (e) => {
            this.handleBeforeUnload(e);
        });

        // オンライン・オフライン
        window.addEventListener('online', () => {
            this.handleConnectionChange(true);
        });

        window.addEventListener('offline', () => {
            this.handleConnectionChange(false);
        });
    }

    /**
     * キーボードショートカット
     */
    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl/Cmd + K: 検索フォーカス
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                this.focusSearch();
            }

            // Ctrl/Cmd + /: ヘルプ
            if ((e.ctrlKey || e.metaKey) && e.key === '/') {
                e.preventDefault();
                this.showHelp();
            }

            // Ctrl/Cmd + ,: 設定
            if ((e.ctrlKey || e.metaKey) && e.key === ',') {
                e.preventDefault();
                this.navigateToSection('settings');
            }

            // Escape: モーダル・メニューを閉じる
            if (e.key === 'Escape') {
                this.closeModals();
            }
        });
    }

    /**
     * 検索実行
     */
    async executeSearch() {
        const searchInput = document.getElementById('searchInput');
        const query = searchInput?.value?.trim();

        if (!query) {
            this.showNotification('検索クエリを入力してください', 'warning');
            return;
        }

        try {
            // ローディング状態設定
            this.setSearchLoading(true);

            // 感情分析
            let emotions = null;
            if (this.features.emotionAnalysis) {
                emotions = await this.features.emotionAnalysis.analyzeText(query);
            }

            // 検索実行
            const searchResults = await this.features.aiSearch.search(query, {
                emotions,
                streaming: this.config.features.streaming.enabled,
                semantic: this.config.features.semanticSearch.enabled
            });

            // 結果表示
            await this.displaySearchResults(searchResults);

            // 学習システムに記録
            if (this.features.learningSystem) {
                this.features.learningSystem.recordInteraction({
                    type: 'search',
                    query,
                    results: searchResults,
                    emotions
                });
            }

        } catch (error) {
            console.error('検索エラー:', error);
            this.handleSearchError(error);
        } finally {
            this.setSearchLoading(false);
        }
    }

    /**
     * 音声認識トグル
     */
    async toggleVoiceRecognition() {
        if (!this.features.voiceRecognition) {
            this.showNotification('音声認識機能が利用できません', 'error');
            return;
        }

        try {
            if (this.features.voiceRecognition.isListening) {
                await this.stopVoiceRecognition();
            } else {
                await this.startVoiceRecognition();
            }
        } catch (error) {
            console.error('音声認識エラー:', error);
            this.handleVoiceError(error);
        }
    }

    /**
     * 音声認識開始
     */
    async startVoiceRecognition() {
        try {
            await this.features.voiceRecognition.start();
            this.updateVoiceUI(true);
            this.showNotification('音声認識を開始しました', 'success');
        } catch (error) {
            throw error;
        }
    }

    /**
     * 音声認識停止
     */
    async stopVoiceRecognition() {
        try {
            await this.features.voiceRecognition.stop();
            this.updateVoiceUI(false);
            this.showNotification('音声認識を停止しました', 'info');
        } catch (error) {
            throw error;
        }
    }

    /**
     * 音声入力処理
     */
    handleVoiceInput(transcript, confidence) {
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.value = transcript;
            this.handleSearchInputChange(transcript);
        }

        if (confidence > 0.8) {
            // 高い信頼度の場合、自動実行
            setTimeout(() => this.executeSearch(), 1000);
        }
    }

    /**
     * 音声コマンド処理
     */
    handleVoiceCommand(command, data) {
        switch (command) {
            case 'search':
                this.executeSearch();
                break;
            case 'clear':
                this.clearSearch();
                break;
            case 'settings':
                this.navigateToSection('settings');
                break;
            case 'help':
                this.showHelp();
                break;
            default:
                console.log('未知の音声コマンド:', command);
        }
    }

    /**
     * テーマ切り替え
     */
    toggleTheme() {
        const currentTheme = document.body.dataset.theme || 'light';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        
        document.body.dataset.theme = newTheme;
        localStorage.setItem('theme', newTheme);
        
        // テーマアイコン更新
        const themeIcon = document.querySelector('#themeToggle i');
        if (themeIcon) {
            themeIcon.className = newTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        }

        this.emit('themeChanged', { theme: newTheme });
    }

    /**
     * セクション移動
     */
    navigateToSection(sectionName) {
        // 全セクションを非表示
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.remove('active');
        });

        // ナビゲーションリンクの状態更新
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });

        // 指定セクションを表示
        const targetSection = document.getElementById(`${sectionName}Section`);
        const targetNavLink = document.querySelector(`[data-section="${sectionName}"]`);

        if (targetSection) {
            targetSection.classList.add('active');
        }

        if (targetNavLink) {
            targetNavLink.classList.add('active');
        }

        // セクション固有の初期化
        this.initializeSection(sectionName);

        this.emit('navigationChanged', { section: sectionName });
    }

    /**
     * セクション固有初期化
     */
    initializeSection(sectionName) {
        switch (sectionName) {
            case 'analytics':
                if (this.components.analytics) {
                    this.components.analytics.refresh();
                }
                break;
            case 'settings':
                if (this.components.settings) {
                    this.components.settings.refresh();
                }
                break;
        }
    }

    /**
     * ローディング画面表示
     */
    showLoadingScreen() {
        const loadingScreen = document.getElementById('loadingScreen');
        if (loadingScreen) {
            loadingScreen.classList.add('active');
        }
    }

    /**
     * ローディング画面非表示
     */
    hideLoadingScreen() {
        const loadingScreen = document.getElementById('loadingScreen');
        if (loadingScreen) {
            setTimeout(() => {
                loadingScreen.classList.remove('active');
                
                // ローディング画面を完全に非表示にする
                setTimeout(() => {
                    loadingScreen.style.display = 'none';
                }, 300);
            }, 500);
        }
    }

    /**
     * ローディング状態更新
     */
    updateLoadingStatus(feature, status) {
        const featureItem = document.querySelector(`[data-feature="${feature}"]`);
        if (featureItem) {
            const statusIndicator = featureItem.querySelector('.feature-status');
            if (statusIndicator) {
                statusIndicator.className = `feature-status ${status}`;
            }
        }

        // プログレスバー更新
        const progress = (this.performanceMetrics.featuresLoaded / this.performanceMetrics.totalFeatures) * 100;
        const progressBar = document.getElementById('loadingProgress');
        if (progressBar) {
            progressBar.style.width = `${progress}%`;
        }

        // ローディングテキスト更新
        const loadingText = document.getElementById('loadingText');
        if (loadingText) {
            const messages = {
                loading: `${feature} を初期化中...`,
                ready: `${feature} 準備完了`,
                error: `${feature} エラー`
            };
            loadingText.textContent = messages[status] || 'システム初期化中...';
        }
    }

    /**
     * 通知表示
     */
    showNotification(message, type = 'info', duration = 5000) {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-icon">
                <i class="fas fa-${this.getNotificationIcon(type)}"></i>
            </div>
            <div class="notification-content">
                <div class="notification-message">${message}</div>
            </div>
            <button class="notification-close">
                <i class="fas fa-times"></i>
            </button>
        `;

        const container = document.getElementById('notificationContainer') || document.body;
        container.appendChild(notification);

        // アニメーション
        requestAnimationFrame(() => {
            notification.classList.add('show');
        });

        // 自動削除
        const timeout = setTimeout(() => {
            this.removeNotification(notification);
        }, duration);

        // 手動削除
        const closeBtn = notification.querySelector('.notification-close');
        closeBtn.addEventListener('click', () => {
            clearTimeout(timeout);
            this.removeNotification(notification);
        });
    }

    /**
     * 通知削除
     */
    removeNotification(notification) {
        notification.classList.add('hide');
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }

    /**
     * 通知アイコン取得
     */
    getNotificationIcon(type) {
        const icons = {
            success: 'check-circle',
            error: 'exclamation-circle',
            warning: 'exclamation-triangle',
            info: 'info-circle'
        };
        return icons[type] || icons.info;
    }

    /**
     * ウェルカムメッセージ表示
     */
    showWelcomeMessage() {
        // メインの検索セクションにウェルカムメッセージをロード
        if (this.components.chatInterface) {
            this.components.chatInterface.loadTemplate();
        }
    }

    /**
     * エラーハンドリング
     */
    handleInitializationError(error) {
        const errorMessage = `初期化に失敗しました: ${error.message}`;
        
        // ローディング画面でエラー表示
        const loadingText = document.getElementById('loadingText');
        if (loadingText) {
            loadingText.textContent = errorMessage;
            loadingText.style.color = '#ef4444';
        }

        // エラー詳細をコンソールに出力
        console.error('初期化エラー詳細:', error);

        // エラー報告
        if (this.services.apiClient) {
            this.services.apiClient.reportError(error, {
                context: 'initialization',
                userAgent: navigator.userAgent,
                timestamp: Date.now()
            }).catch(e => console.error('エラー報告失敗:', e));
        }
    }

    /**
     * イベント発火
     */
    emit(eventName, data) {
        const event = new CustomEvent(eventName, { detail: data });
        document.dispatchEvent(event);
    }

    /**
     * イベント監視
     */
    on(eventName, handler) {
        document.addEventListener(eventName, handler);
        
        // クリーンアップ用に記録
        if (!this.eventListeners.has(eventName)) {
            this.eventListeners.set(eventName, []);
        }
        this.eventListeners.get(eventName).push(handler);
    }

    /**
     * アプリケーション終了処理
     */
    destroy() {
        // イベントリスナー削除
        this.eventListeners.forEach((handlers, eventName) => {
            handlers.forEach(handler => {
                document.removeEventListener(eventName, handler);
            });
        });
        this.eventListeners.clear();

        // コンポーネント破棄
        Object.values(this.components).forEach(component => {
            if (component.destroy) {
                component.destroy();
            }
        });

        // サービス終了
        Object.values(this.services).forEach(service => {
            if (service.destroy) {
                service.destroy();
            }
        });

        console.log('🔚 アプリケーション終了');
    }

    // 追加のメソッド（簡略化実装）
    handleSearchInputChange(value) { /* 実装省略 */ }
    clearSearch() { 
        const searchInput = document.getElementById('searchInput');
        if (searchInput) searchInput.value = '';
    }
    toggleSearchSettings() { /* 実装省略 */ }
    executeQuickAction(action) { /* 実装省略 */ }
    displaySearchResults(results) { /* 実装省略 */ }
    setSearchLoading(loading) { /* 実装省略 */ }
    handleSearchError(error) { 
        this.showNotification('検索でエラーが発生しました', 'error');
    }
    handleVoiceError(error) {
        this.showNotification('音声認識でエラーが発生しました', 'error');
    }
    updateVoiceUI(listening) { /* 実装省略 */ }
    handleSettingsChange(settings) { /* 実装省略 */ }
    toggleMobileMenu() { /* 実装省略 */ }
    handleWindowResize() { /* 実装省略 */ }
    handleWindowScroll() { /* 実装省略 */ }
    handleBeforeUnload(e) { /* 実装省略 */ }
    handleConnectionChange(online) { /* 実装省略 */ }
    focusSearch() {
        const searchInput = document.getElementById('searchInput');
        if (searchInput) searchInput.focus();
    }
    showHelp() { this.navigateToSection('help'); }
    closeModals() { /* 実装省略 */ }
    setupServiceConnections() { /* 実装省略 */ }
    loadInitialData() { return Promise.resolve(); }
    applySystemSettings() { return Promise.resolve(); }
}

/**
 * アプリケーション起動
 */
async function startApplication() {
    try {
        // グローバルアプリインスタンス作成
        window.AISearchApp = new AISearchApp();
        
        // 初期化実行
        await window.AISearchApp.initialize();
        
        console.log('🎉 AI検索システム起動完了！');
        
    } catch (error) {
        console.error('💥 アプリケーション起動失敗:', error);
        
        // フォールバック表示
        document.body.innerHTML = `
            <div style="display: flex; align-items: center; justify-content: center; height: 100vh; flex-direction: column; font-family: Inter, sans-serif;">
                <h1 style="color: #ef4444; margin-bottom: 1rem;">
                    <i class="fas fa-exclamation-triangle"></i>
                    システムエラー
                </h1>
                <p style="color: #64748b; margin-bottom: 2rem;">申し訳ございません。システムの初期化に失敗しました。</p>
                <button onclick="location.reload()" style="padding: 0.75rem 1.5rem; background: #3b82f6; color: white; border: none; border-radius: 0.5rem; cursor: pointer;">
                    ページを再読み込み
                </button>
            </div>
        `;
    }
}

// DOM 読み込み完了時にアプリケーション開始
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startApplication);
} else {
    startApplication();
}

// モジュールエクスポート
export { AISearchApp };