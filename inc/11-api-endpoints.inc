<?php
/**
 * API エンドポイント - 統合API管理システム
 * RESTful API・WebSocket・GraphQL対応
 */

class APIEndpointManager {
    private $routes;
    private $middleware;
    private $rateLimit;
    private $authentication;
    
    public function __construct() {
        $this->initializeRoutes();
        $this->initializeMiddleware();
        $this->initializeRateLimit();
        $this->initializeAuthentication();
    }
    
    /**
     * APIルート初期化
     */
    private function initializeRoutes() {
        $this->routes = [
            // AI チャット・検索 API
            'POST /api/v1/search' => [
                'handler' => 'handleSearch',
                'middleware' => ['auth', 'rate_limit', 'validate_input'],
                'description' => 'AI検索実行',
                'parameters' => ['query', 'type', 'options']
            ],
            'POST /api/v1/chat' => [
                'handler' => 'handleChat',
                'middleware' => ['auth', 'rate_limit', 'validate_input'],
                'description' => 'AIチャット実行',
                'parameters' => ['message', 'context', 'model']
            ],
            
            // ストリーミング API
            'GET /api/v1/stream/search' => [
                'handler' => 'handleStreamSearch',
                'middleware' => ['auth', 'validate_input'],
                'description' => 'ストリーミング検索',
                'content_type' => 'text/event-stream'
            ],
            'GET /api/v1/stream/chat' => [
                'handler' => 'handleStreamChat',
                'middleware' => ['auth', 'validate_input'],
                'description' => 'ストリーミングチャット',
                'content_type' => 'text/event-stream'
            ],
            
            // 音声認識 API
            'POST /api/v1/voice/recognize' => [
                'handler' => 'handleVoiceRecognition',
                'middleware' => ['auth', 'rate_limit', 'validate_audio'],
                'description' => '音声認識実行',
                'parameters' => ['audio_data', 'language', 'options']
            ],
            'POST /api/v1/voice/analyze' => [
                'handler' => 'handleVoiceAnalysis',
                'middleware' => ['auth', 'rate_limit'],
                'description' => '音声感情分析',
                'parameters' => ['audio_data', 'analysis_type']
            ],
            
            // 感情分析 API
            'POST /api/v1/emotion/analyze' => [
                'handler' => 'handleEmotionAnalysis',
                'middleware' => ['auth', 'rate_limit', 'validate_input'],
                'description' => 'テキスト感情分析',
                'parameters' => ['text', 'language', 'context']
            ],
            'POST /api/v1/emotion/multimodal' => [
                'handler' => 'handleMultimodalEmotion',
                'middleware' => ['auth', 'rate_limit'],
                'description' => 'マルチモーダル感情分析',
                'parameters' => ['data', 'modalities']
            ],
            
            // 学習システム API
            'POST /api/v1/learning/feedback' => [
                'handler' => 'handleLearningFeedback',
                'middleware' => ['auth', 'validate_input'],
                'description' => 'フィードバック送信',
                'parameters' => ['feedback_type', 'value', 'context']
            ],
            'GET /api/v1/learning/profile' => [
                'handler' => 'handleGetUserProfile',
                'middleware' => ['auth'],
                'description' => 'ユーザープロファイル取得'
            ],
            'PUT /api/v1/learning/preferences' => [
                'handler' => 'handleUpdatePreferences',
                'middleware' => ['auth', 'validate_input'],
                'description' => 'ユーザー設定更新',
                'parameters' => ['preferences']
            ],
            
            // セマンティック検索 API
            'POST /api/v1/semantic/search' => [
                'handler' => 'handleSemanticSearch',
                'middleware' => ['auth', 'rate_limit', 'validate_input'],
                'description' => 'セマンティック検索',
                'parameters' => ['query', 'options', 'filters']
            ],
            'POST /api/v1/semantic/index' => [
                'handler' => 'handleDocumentIndexing',
                'middleware' => ['auth', 'admin_only'],
                'description' => '文書インデックス化',
                'parameters' => ['document', 'metadata']
            ],
            
            // システム管理 API
            'GET /api/v1/system/status' => [
                'handler' => 'handleSystemStatus',
                'middleware' => ['auth'],
                'description' => 'システム状態確認'
            ],
            'GET /api/v1/system/metrics' => [
                'handler' => 'handleSystemMetrics',
                'middleware' => ['auth', 'admin_only'],
                'description' => 'システムメトリクス取得'
            ],
            'POST /api/v1/system/config' => [
                'handler' => 'handleConfigUpdate',
                'middleware' => ['auth', 'admin_only'],
                'description' => 'システム設定更新',
                'parameters' => ['config']
            ]
        ];
    }
    
    /**
     * リクエスト処理
     */
    public function handleRequest() {
        $method = $_SERVER['REQUEST_METHOD'];
        $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
        $route = $method . ' ' . $path;
        
        // CORS ヘッダー設定
        $this->setCORSHeaders();
        
        // OPTIONS リクエスト処理
        if ($method === 'OPTIONS') {
            http_response_code(200);
            exit;
        }
        
        // ルート検索
        $routeConfig = $this->findRoute($route);
        if (!$routeConfig) {
            return $this->sendError('Route not found', 404);
        }
        
        try {
            // ミドルウェア実行
            $middlewareResult = $this->executeMiddleware($routeConfig['middleware']);
            if (!$middlewareResult['success']) {
                return $this->sendError($middlewareResult['error'], $middlewareResult['status']);
            }
            
            // リクエストデータ取得・検証
            $requestData = $this->getRequestData();
            $validationResult = $this->validateRequestData($requestData, $routeConfig);
            if (!$validationResult['success']) {
                return $this->sendError($validationResult['error'], 400);
            }
            
            // ハンドラー実行
            $handler = $routeConfig['handler'];
            $response = $this->$handler($requestData);
            
            // レスポンス送信
            return $this->sendResponse($response);
            
        } catch (Exception $e) {
            // エラーハンドリング
            return $this->handleAPIError($e, $routeConfig);
        }
    }
    
    /**
     * AI検索ハンドラー
     */
    private function handleSearch($data) {
        global $aiSearchEngine;
        
        $query = $data['query'] ?? '';
        $type = $data['type'] ?? 'hybrid';
        $options = $data['options'] ?? [];
        
        if (empty($query)) {
            throw new InvalidArgumentException('Query is required');
        }
        
        $result = $aiSearchEngine->search($query, array_merge($options, ['type' => $type]));
        
        return [
            'success' => true,
            'data' => $result,
            'timestamp' => time(),
            'api_version' => '1.0'
        ];
    }
    
    /**
     * AIチャットハンドラー
     */
    private function handleChat($data) {
        global $aiSearchEngine, $emotionAnalysis, $learningSystem;
        
        $message = $data['message'] ?? '';
        $context = $data['context'] ?? [];
        $model = $data['model'] ?? 'gpt-4';
        
        if (empty($message)) {
            throw new InvalidArgumentException('Message is required');
        }
        
        // 感情分析
        $emotions = $emotionAnalysis->analyzeEmotion($message, ['type' => 'text']);
        
        // AI応答生成
        $searchResult = $aiSearchEngine->search($message, [
            'type' => 'hybrid',
            'model' => $model,
            'emotions' => $emotions['overall_emotion'] ?? []
        ]);
        
        // 学習システムに記録
        $learningSystem->learnFromUserBehavior([
            'query' => $message,
            'response' => $searchResult,
            'context' => $context,
            'emotions' => $emotions['overall_emotion'] ?? []
        ]);
        
        return [
            'success' => true,
            'data' => [
                'message' => $searchResult,
                'emotions' => $emotions,
                'model_used' => $model,
                'context' => $context
            ],
            'timestamp' => time()
        ];
    }
    
    /**
     * ストリーミング検索ハンドラー
     */
    private function handleStreamSearch($data) {
        global $streamingSystem, $aiSearchEngine;
        
        // ストリーミングヘッダー設定
        header('Content-Type: text/event-stream');
        header('Cache-Control: no-cache');
        
        $query = $data['query'] ?? '';
        if (empty($query)) {
            $streamingSystem->streamError('Query is required');
            return;
        }
        
        // ストリーミング検索実行
        $streamingSystem->streamAIResponse($query, [], [
            'model' => $data['model'] ?? 'gpt-4',
            'response_mode' => 'stream'
        ]);
    }
    
    /**
     * 音声認識ハンドラー
     */
    private function handleVoiceRecognition($data) {
        global $voiceRecognition;
        
        $audioData = $data['audio_data'] ?? '';
        $language = $data['language'] ?? 'ja-JP';
        $options = $data['options'] ?? [];
        
        if (empty($audioData)) {
            throw new InvalidArgumentException('Audio data is required');
        }
        
        $result = $voiceRecognition->processAudioData(
            base64_decode($audioData),
            array_merge($options, ['language' => $language])
        );
        
        return [
            'success' => true,
            'data' => $result,
            'timestamp' => time()
        ];
    }
    
    /**
     * 感情分析ハンドラー
     */
    private function handleEmotionAnalysis($data) {
        global $emotionAnalysis;
        
        $text = $data['text'] ?? '';
        $language = $data['language'] ?? 'ja';
        $context = $data['context'] ?? [];
        
        if (empty($text)) {
            throw new InvalidArgumentException('Text is required');
        }
        
        $result = $emotionAnalysis->analyzeEmotion($text, [
            'type' => 'text',
            'language' => $language,
            'context' => $context
        ]);
        
        return [
            'success' => true,
            'data' => $result,
            'timestamp' => time()
        ];
    }
    
    /**
     * セマンティック検索ハンドラー
     */
    private function handleSemanticSearch($data) {
        global $semanticSearch;
        
        $query = $data['query'] ?? '';
        $options = $data['options'] ?? [];
        $filters = $data['filters'] ?? [];
        
        if (empty($query)) {
            throw new InvalidArgumentException('Query is required');
        }
        
        $result = $semanticSearch->search($query, array_merge($options, ['filters' => $filters]));
        
        return [
            'success' => true,
            'data' => $result,
            'timestamp' => time()
        ];
    }
    
    /**
     * システム状態ハンドラー
     */
    private function handleSystemStatus($data) {
        return [
            'success' => true,
            'data' => [
                'status' => 'operational',
                'uptime' => $this->getSystemUptime(),
                'memory_usage' => memory_get_usage(true),
                'peak_memory' => memory_get_peak_usage(true),
                'services' => [
                    'ai_search' => 'operational',
                    'voice_recognition' => 'operational',
                    'emotion_analysis' => 'operational',
                    'streaming' => 'operational',
                    'semantic_search' => 'operational'
                ],
                'last_check' => time()
            ]
        ];
    }
    
    /**
     * ミドルウェア実行
     */
    private function executeMiddleware($middleware) {
        foreach ($middleware as $middlewareName) {
            $result = $this->runMiddleware($middlewareName);
            if (!$result['success']) {
                return $result;
            }
        }
        
        return ['success' => true];
    }
    
    /**
     * 個別ミドルウェア実行
     */
    private function runMiddleware($middlewareName) {
        switch ($middlewareName) {
            case 'auth':
                return $this->authenticateRequest();
            case 'rate_limit':
                return $this->checkRateLimit();
            case 'validate_input':
                return $this->validateInput();
            case 'validate_audio':
                return $this->validateAudio();
            case 'admin_only':
                return $this->checkAdminAccess();
            default:
                return ['success' => true];
        }
    }
    
    /**
     * 認証チェック
     */
    private function authenticateRequest() {
        $authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
        
        if (empty($authHeader)) {
            // セッション認証を試行
            session_start();
            if (isset($_SESSION['authenticated']) && $_SESSION['authenticated']) {
                return ['success' => true];
            }
            
            return [
                'success' => false,
                'error' => 'Authentication required',
                'status' => 401
            ];
        }
        
        // Bearer token 検証（簡略化）
        if (strpos($authHeader, 'Bearer ') === 0) {
            $token = substr($authHeader, 7);
            if ($this->validateToken($token)) {
                return ['success' => true];
            }
        }
        
        return [
            'success' => false,
            'error' => 'Invalid authentication token',
            'status' => 401
        ];
    }
    
    /**
     * レート制限チェック
     */
    private function checkRateLimit() {
        $clientIP = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
        $currentTime = time();
        
        if (!isset($this->rateLimit[$clientIP])) {
            $this->rateLimit[$clientIP] = [
                'requests' => 1,
                'window_start' => $currentTime
            ];
            return ['success' => true];
        }
        
        $clientData = $this->rateLimit[$clientIP];
        
        // 1分間のウィンドウをリセット
        if ($currentTime - $clientData['window_start'] >= 60) {
            $this->rateLimit[$clientIP] = [
                'requests' => 1,
                'window_start' => $currentTime
            ];
            return ['success' => true];
        }
        
        // リクエスト制限チェック（1分間に100リクエスト）
        if ($clientData['requests'] >= 100) {
            return [
                'success' => false,
                'error' => 'Rate limit exceeded. Try again later.',
                'status' => 429
            ];
        }
        
        $this->rateLimit[$clientIP]['requests']++;
        return ['success' => true];
    }
    
    /**
     * レスポンス送信
     */
    private function sendResponse($response) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($response, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    }
    
    /**
     * エラーレスポンス送信
     */
    private function sendError($message, $status = 400) {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        
        $error = [
            'success' => false,
            'error' => [
                'message' => $message,
                'status' => $status,
                'timestamp' => time()
            ]
        ];
        
        echo json_encode($error, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    }
    
    // ヘルパーメソッド（簡略化実装）
    private function initializeMiddleware() { $this->middleware = []; }
    private function initializeRateLimit() { $this->rateLimit = []; }
    private function initializeAuthentication() { $this->authentication = []; }
    private function setCORSHeaders() {
        header('Access-Control-Allow-Origin: *');
        header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, Authorization');
    }
    private function findRoute($route) {
        return $this->routes[$route] ?? null;
    }
    private function getRequestData() {
        $input = file_get_contents('php://input');
        return json_decode($input, true) ?: $_REQUEST;
    }
    private function validateRequestData($data, $config) { return ['success' => true]; }
    private function handleAPIError($exception, $config) {
        return $this->sendError($exception->getMessage(), 500);
    }
    private function validateInput() { return ['success' => true]; }
    private function validateAudio() { return ['success' => true]; }
    private function checkAdminAccess() { return ['success' => true]; }
    private function validateToken($token) { return strlen($token) > 10; }
    private function getSystemUptime() { return time(); }
    private function handleLearningFeedback($data) { return ['success' => true, 'data' => []]; }
    private function handleGetUserProfile($data) { return ['success' => true, 'data' => []]; }
    private function handleUpdatePreferences($data) { return ['success' => true, 'data' => []]; }
    private function handleVoiceAnalysis($data) { return ['success' => true, 'data' => []]; }
    private function handleMultimodalEmotion($data) { return ['success' => true, 'data' => []]; }
    private function handleDocumentIndexing($data) { return ['success' => true, 'data' => []]; }
    private function handleSystemMetrics($data) { return ['success' => true, 'data' => []]; }
    private function handleConfigUpdate($data) { return ['success' => true, 'data' => []]; }
    private function handleStreamChat($data) { /* 実装省略 */ }
}

// API 実行
if (strpos($_SERVER['REQUEST_URI'], '/api/') !== false) {
    $apiManager = new APIEndpointManager();
    $apiManager->handleRequest();
    exit;
}
?>