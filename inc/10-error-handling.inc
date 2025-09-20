<?php
/**
 * エラーハンドリングシステム - 強化されたエラー処理・ログ管理
 * グレースフルエラー処理・リカバリー機能・詳細ログ
 */

class ErrorHandlingSystem {
    private $errorLevels;
    private $loggers;
    private $recoveryStrategies;
    private $errorMetrics;
    
    public function __construct() {
        $this->initializeErrorLevels();
        $this->initializeLoggers();
        $this->initializeRecoveryStrategies();
        $this->initializeErrorMetrics();
        
        // PHPエラーハンドラー設定
        set_error_handler([$this, 'handlePHPError']);
        set_exception_handler([$this, 'handleUncaughtException']);
        register_shutdown_function([$this, 'handleFatalError']);
    }
    
    /**
     * エラーレベル初期化
     */
    private function initializeErrorLevels() {
        $this->errorLevels = [
            'CRITICAL' => [
                'level' => 1,
                'description' => 'システムが動作不能',
                'requires_immediate_attention' => true,
                'auto_recovery' => false,
                'notification_required' => true
            ],
            'HIGH' => [
                'level' => 2,
                'description' => '主要機能に影響',
                'requires_immediate_attention' => true,
                'auto_recovery' => true,
                'notification_required' => true
            ],
            'MEDIUM' => [
                'level' => 3,
                'description' => '一部機能に影響',
                'requires_immediate_attention' => false,
                'auto_recovery' => true,
                'notification_required' => false
            ],
            'LOW' => [
                'level' => 4,
                'description' => '軽微な問題',
                'requires_immediate_attention' => false,
                'auto_recovery' => true,
                'notification_required' => false
            ],
            'INFO' => [
                'level' => 5,
                'description' => '情報ログ',
                'requires_immediate_attention' => false,
                'auto_recovery' => false,
                'notification_required' => false
            ]
        ];
    }
    
    /**
     * ログシステム初期化
     */
    private function initializeLoggers() {
        $this->loggers = [
            'file' => new FileLogger(),
            'database' => new DatabaseLogger(),
            'remote' => new RemoteLogger(),
            'console' => new ConsoleLogger()
        ];
    }
    
    /**
     * リカバリー戦略初期化
     */
    private function initializeRecoveryStrategies() {
        $this->recoveryStrategies = [
            'ai_api_failure' => [
                'strategy' => 'fallback_model',
                'fallback_models' => ['gpt-3.5-turbo', 'claude-instant'],
                'retry_attempts' => 3,
                'retry_delay' => 1000 // ms
            ],
            'database_connection' => [
                'strategy' => 'connection_pool',
                'max_retries' => 5,
                'retry_delay' => 2000,
                'fallback' => 'file_storage'
            ],
            'voice_recognition_failure' => [
                'strategy' => 'alternative_provider',
                'alternatives' => ['google_speech', 'azure_speech', 'aws_transcribe'],
                'timeout_increase' => 1.5
            ],
            'streaming_interruption' => [
                'strategy' => 'buffer_and_resume',
                'buffer_size' => 8192,
                'resume_timeout' => 5000
            ]
        ];
    }
    
    /**
     * エラーメトリクス初期化
     */
    private function initializeErrorMetrics() {
        $this->errorMetrics = [
            'total_errors' => 0,
            'errors_by_level' => array_fill_keys(array_keys($this->errorLevels), 0),
            'errors_by_category' => [],
            'resolution_times' => [],
            'recovery_success_rate' => 0.0,
            'last_critical_error' => null,
            'error_trends' => []
        ];
        
        $this->loadErrorMetrics();
    }
    
    /**
     * メインエラーハンドリング
     */
    public function handleError($error, $context = []) {
        $errorData = $this->processError($error, $context);
        
        // エラーログ記録
        $this->logError($errorData);
        
        // エラーメトリクス更新
        $this->updateErrorMetrics($errorData);
        
        // リカバリー試行
        $recoveryResult = $this->attemptRecovery($errorData);
        
        // 通知処理
        $this->handleNotifications($errorData, $recoveryResult);
        
        // ユーザー向けレスポンス生成
        $userResponse = $this->generateUserResponse($errorData, $recoveryResult);
        
        return [
            'error_data' => $errorData,
            'recovery_result' => $recoveryResult,
            'user_response' => $userResponse,
            'handled_at' => microtime(true)
        ];
    }
    
    /**
     * エラー処理・分析
     */
    private function processError($error, $context) {
        $errorData = [
            'id' => uniqid('error_', true),
            'timestamp' => microtime(true),
            'level' => $this->determineErrorLevel($error, $context),
            'category' => $this->categorizeError($error, $context),
            'message' => $this->extractErrorMessage($error),
            'stack_trace' => $this->getStackTrace($error),
            'context' => $context,
            'system_state' => $this->captureSystemState(),
            'user_agent' => $_SERVER['HTTP_USER_AGENT'] ?? 'unknown',
            'ip_address' => $this->getUserIP(),
            'session_id' => session_id(),
            'request_data' => $this->sanitizeRequestData($_REQUEST ?? [])
        ];
        
        // エラー分析
        $errorData['analysis'] = $this->analyzeError($errorData);
        
        // 影響度評価
        $errorData['impact_assessment'] = $this->assessErrorImpact($errorData);
        
        return $errorData;
    }
    
    /**
     * エラーレベル判定
     */
    private function determineErrorLevel($error, $context) {
        // AI APIエラー
        if (strpos($error, 'AI_API') !== false) {
            return $context['retry_count'] > 2 ? 'HIGH' : 'MEDIUM';
        }
        
        // データベースエラー
        if (strpos($error, 'Database') !== false || strpos($error, 'SQL') !== false) {
            return 'HIGH';
        }
        
        // 音声認識エラー
        if (strpos($error, 'VoiceRecognition') !== false) {
            return 'MEDIUM';
        }
        
        // ストリーミングエラー
        if (strpos($error, 'Streaming') !== false) {
            return 'MEDIUM';
        }
        
        // システムエラー
        if (strpos($error, 'Fatal') !== false || strpos($error, 'Parse') !== false) {
            return 'CRITICAL';
        }
        
        // ネットワークエラー
        if (strpos($error, 'Network') !== false || strpos($error, 'Timeout') !== false) {
            return 'MEDIUM';
        }
        
        return 'LOW';
    }
    
    /**
     * リカバリー実行
     */
    private function attemptRecovery($errorData) {
        $category = $errorData['category'];
        $level = $errorData['level'];
        
        // CRITICALレベルは自動リカバリーしない
        if ($level === 'CRITICAL') {
            return [
                'attempted' => false,
                'reason' => 'Critical errors require manual intervention',
                'success' => false
            ];
        }
        
        // カテゴリ別リカバリー戦略
        if (isset($this->recoveryStrategies[$category])) {
            return $this->executeRecoveryStrategy($category, $errorData);
        }
        
        // 汎用リカバリー
        return $this->executeGenericRecovery($errorData);
    }
    
    /**
     * リカバリー戦略実行
     */
    private function executeRecoveryStrategy($category, $errorData) {
        $strategy = $this->recoveryStrategies[$category];
        $startTime = microtime(true);
        
        $recoveryResult = [
            'attempted' => true,
            'strategy' => $strategy['strategy'],
            'start_time' => $startTime,
            'attempts' => [],
            'success' => false,
            'recovery_time' => 0
        ];
        
        switch ($strategy['strategy']) {
            case 'fallback_model':
                $recoveryResult = $this->tryFallbackModel($strategy, $errorData, $recoveryResult);
                break;
                
            case 'connection_pool':
                $recoveryResult = $this->tryConnectionPool($strategy, $errorData, $recoveryResult);
                break;
                
            case 'alternative_provider':
                $recoveryResult = $this->tryAlternativeProvider($strategy, $errorData, $recoveryResult);
                break;
                
            case 'buffer_and_resume':
                $recoveryResult = $this->tryBufferAndResume($strategy, $errorData, $recoveryResult);
                break;
        }
        
        $recoveryResult['recovery_time'] = round((microtime(true) - $startTime) * 1000, 2);
        
        return $recoveryResult;
    }
    
    /**
     * フォールバックモデル試行
     */
    private function tryFallbackModel($strategy, $errorData, $recoveryResult) {
        foreach ($strategy['fallback_models'] as $model) {
            $attempt = [
                'model' => $model,
                'timestamp' => microtime(true),
                'success' => false
            ];
            
            try {
                // 模擬フォールバックAPI呼び出し
                $response = $this->simulateAPICall($model, $errorData['context']);
                
                if ($response['success']) {
                    $attempt['success'] = true;
                    $recoveryResult['success'] = true;
                    $recoveryResult['recovered_with'] = $model;
                    break;
                }
            } catch (Exception $e) {
                $attempt['error'] = $e->getMessage();
            }
            
            $recoveryResult['attempts'][] = $attempt;
            
            // リトライ遅延
            if (isset($strategy['retry_delay'])) {
                usleep($strategy['retry_delay'] * 1000);
            }
        }
        
        return $recoveryResult;
    }
    
    /**
     * ユーザー向けレスポンス生成
     */
    private function generateUserResponse($errorData, $recoveryResult) {
        $level = $errorData['level'];
        $category = $errorData['category'];
        
        // リカバリー成功時
        if ($recoveryResult['success']) {
            return [
                'type' => 'recovery_success',
                'message' => 'システムが自動的に問題を解決しました。処理を続行します。',
                'details' => '代替システムを使用して処理を継続しています。',
                'action_required' => false,
                'estimated_impact' => 'minimal'
            ];
        }
        
        // レベル別メッセージ
        switch ($level) {
            case 'CRITICAL':
                return [
                    'type' => 'critical_error',
                    'message' => 'システムに重大な問題が発生しました。管理者にお問い合わせください。',
                    'details' => '一時的にサービスがご利用いただけません。',
                    'action_required' => true,
                    'estimated_recovery' => 'manual_intervention_required',
                    'contact_support' => true
                ];
                
            case 'HIGH':
                return [
                    'type' => 'service_degraded',
                    'message' => '一部機能に問題が発生していますが、基本機能は利用可能です。',
                    'details' => '自動復旧を試行中です。しばらくお待ちください。',
                    'action_required' => false,
                    'estimated_recovery' => '5-10分'
                ];
                
            case 'MEDIUM':
                return [
                    'type' => 'temporary_issue',
                    'message' => '一時的な問題が発生しましたが、すぐに解決される予定です。',
                    'details' => '少々お待ちいただくか、再試行してください。',
                    'action_required' => false,
                    'estimated_recovery' => '1-2分'
                ];
                
            default:
                return [
                    'type' => 'minor_issue',
                    'message' => '軽微な問題が発生しましたが、影響は最小限です。',
                    'details' => '処理は正常に続行されます。',
                    'action_required' => false,
                    'estimated_recovery' => 'immediate'
                ];
        }
    }
    
    /**
     * PHPエラーハンドラー
     */
    public function handlePHPError($severity, $message, $file, $line, $context = []) {
        $error = "PHP Error: {$message} in {$file} on line {$line}";
        
        $errorContext = [
            'type' => 'php_error',
            'severity' => $severity,
            'file' => $file,
            'line' => $line,
            'context' => $context
        ];
        
        $this->handleError($error, $errorContext);
        
        // エラー継続処理（重大でない場合）
        if ($severity < E_ERROR) {
            return true;
        }
        
        return false;
    }
    
    /**
     * 未捕捉例外ハンドラー
     */
    public function handleUncaughtException($exception) {
        $error = "Uncaught Exception: " . $exception->getMessage();
        
        $errorContext = [
            'type' => 'uncaught_exception',
            'exception_class' => get_class($exception),
            'file' => $exception->getFile(),
            'line' => $exception->getLine(),
            'trace' => $exception->getTraceAsString()
        ];
        
        $this->handleError($error, $errorContext);
    }
    
    /**
     * 致命的エラーハンドラー
     */
    public function handleFatalError() {
        $error = error_get_last();
        
        if ($error && in_array($error['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR])) {
            $errorMessage = "Fatal Error: {$error['message']} in {$error['file']} on line {$error['line']}";
            
            $errorContext = [
                'type' => 'fatal_error',
                'error_type' => $error['type'],
                'file' => $error['file'],
                'line' => $error['line']
            ];
            
            $this->handleError($errorMessage, $errorContext);
        }
    }
    
    /**
     * エラーログ記録
     */
    private function logError($errorData) {
        foreach ($this->loggers as $loggerName => $logger) {
            try {
                $logger->log($errorData);
            } catch (Exception $e) {
                // ログ記録失敗時の処理
                error_log("Logger {$loggerName} failed: " . $e->getMessage());
            }
        }
    }
    
    /**
     * メトリクス保存・読み込み
     */
    private function updateErrorMetrics($errorData) {
        $this->errorMetrics['total_errors']++;
        $this->errorMetrics['errors_by_level'][$errorData['level']]++;
        
        $category = $errorData['category'];
        if (!isset($this->errorMetrics['errors_by_category'][$category])) {
            $this->errorMetrics['errors_by_category'][$category] = 0;
        }
        $this->errorMetrics['errors_by_category'][$category]++;
        
        $this->saveErrorMetrics();
    }
    
    private function saveErrorMetrics() {
        if (!is_dir('data/error_metrics')) {
            mkdir('data/error_metrics', 0755, true);
        }
        file_put_contents('data/error_metrics/metrics.json', json_encode($this->errorMetrics, JSON_PRETTY_PRINT));
    }
    
    private function loadErrorMetrics() {
        $metricsPath = 'data/error_metrics/metrics.json';
        if (file_exists($metricsPath)) {
            $stored = json_decode(file_get_contents($metricsPath), true);
            if ($stored) {
                $this->errorMetrics = array_merge($this->errorMetrics, $stored);
            }
        }
    }
    
    // ヘルパーメソッド（簡略化実装）
    private function categorizeError($error, $context) { return $context['type'] ?? 'general'; }
    private function extractErrorMessage($error) { return is_string($error) ? $error : (string)$error; }
    private function getStackTrace($error) { return debug_backtrace(); }
    private function captureSystemState() { return ['memory_usage' => memory_get_usage(), 'peak_memory' => memory_get_peak_usage()]; }
    private function getUserIP() { return $_SERVER['REMOTE_ADDR'] ?? 'unknown'; }
    private function sanitizeRequestData($data) { return array_map('htmlspecialchars', $data); }
    private function analyzeError($errorData) { return ['pattern' => 'unknown', 'frequency' => 1]; }
    private function assessErrorImpact($errorData) { return ['users_affected' => 1, 'services_impacted' => []]; }
    private function executeGenericRecovery($errorData) { return ['attempted' => true, 'success' => false]; }
    private function tryConnectionPool($strategy, $errorData, $result) { return $result; }
    private function tryAlternativeProvider($strategy, $errorData, $result) { return $result; }
    private function tryBufferAndResume($strategy, $errorData, $result) { return $result; }
    private function simulateAPICall($model, $context) { return ['success' => rand(0, 1)]; }
    private function handleNotifications($errorData, $recoveryResult) { /* 実装省略 */ }
}

/**
 * ログ出力クラス（簡略化実装）
 */
class FileLogger {
    public function log($errorData) {
        if (!is_dir('logs')) mkdir('logs', 0755, true);
        file_put_contents('logs/error_' . date('Y-m-d') . '.log', json_encode($errorData) . "\n", FILE_APPEND);
    }
}

class DatabaseLogger {
    public function log($errorData) { /* DB実装省略 */ }
}

class RemoteLogger {
    public function log($errorData) { /* リモートログ実装省略 */ }
}

class ConsoleLogger {
    public function log($errorData) {
        if (php_sapi_name() === 'cli') {
            echo "ERROR: " . $errorData['message'] . "\n";
        }
    }
}

// インスタンス生成
$errorHandler = new ErrorHandlingSystem();
?>