<?php
/**
 * ストリーミングシステム - リアルタイム応答実装
 * Server-Sent Events + WebSocket対応
 */

class StreamingSystem {
    private $connections = [];
    private $bufferSize = 8192;
    private $flushInterval = 50; // ms
    private $maxConnections = 100;
    
    public function __construct() {
        // ストリーミング用ヘッダー設定
        $this->initializeHeaders();
    }
    
    /**
     * ヘッダー初期化
     */
    private function initializeHeaders() {
        if (!headers_sent()) {
            header('Content-Type: text/event-stream');
            header('Cache-Control: no-cache');
            header('Connection: keep-alive');
            header('Access-Control-Allow-Origin: *');
            header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
            header('Access-Control-Allow-Headers: Content-Type, Authorization');
            header('X-Accel-Buffering: no'); // Nginx用
        }
    }
    
    /**
     * ストリーミング開始
     */
    public function startStream($streamId = null) {
        $streamId = $streamId ?: uniqid('stream_', true);
        
        $this->sendEvent('stream_start', [
            'stream_id' => $streamId,
            'timestamp' => microtime(true),
            'server_time' => date('c'),
            'capabilities' => [
                'real_time' => true,
                'chunk_size' => $this->bufferSize,
                'max_connections' => $this->maxConnections,
                'heartbeat_interval' => 30000 // 30秒
            ]
        ]);
        
        return $streamId;
    }
    
    /**
     * イベント送信
     */
    public function sendEvent($type, $data, $id = null, $retry = null) {
        $event = '';
        
        if ($id) {
            $event .= "id: {$id}\n";
        }
        
        if ($retry) {
            $event .= "retry: {$retry}\n";
        }
        
        $event .= "event: {$type}\n";
        $event .= "data: " . json_encode($data, JSON_UNESCAPED_UNICODE) . "\n\n";
        
        echo $event;
        $this->flush();
        
        return true;
    }
    
    /**
     * チャンクデータ送信
     */
    public function sendChunk($content, $metadata = []) {
        $chunk = [
            'content' => $content,
            'timestamp' => microtime(true),
            'size' => strlen($content),
            'metadata' => $metadata
        ];
        
        $this->sendEvent('chunk', $chunk);
    }
    
    /**
     * AI応答ストリーミング
     */
    public function streamAIResponse($query, $context, $options = []) {
        $streamId = $this->startStream();
        
        // 処理開始通知
        $this->sendEvent('processing_start', [
            'query' => $query,
            'model' => $options['model'] ?? 'gpt-4',
            'stream_id' => $streamId
        ]);
        
        // 思考過程のストリーミング
        $this->streamThinkingProcess($query, $context);
        
        // レスポンス生成とストリーミング
        $response = $this->generateStreamingResponse($query, $context, $options);
        
        // 完了通知
        $this->sendEvent('processing_complete', [
            'stream_id' => $streamId,
            'total_chunks' => $response['chunk_count'],
            'total_time' => $response['processing_time'],
            'final_response' => $response['full_text']
        ]);
        
        return $response;
    }
    
    /**
     * 思考過程ストリーミング
     */
    private function streamThinkingProcess($query, $context) {
        $thinkingSteps = [
            'クエリを分析しています...',
            'コンテキストを評価しています...',
            '関連情報を検索しています...',
            '応答を生成しています...'
        ];
        
        foreach ($thinkingSteps as $i => $step) {
            $this->sendEvent('thinking', [
                'step' => $i + 1,
                'total_steps' => count($thinkingSteps),
                'message' => $step,
                'progress' => ($i + 1) / count($thinkingSteps)
            ]);
            
            usleep(300000); // 0.3秒待機
        }
    }
    
    /**
     * レスポンス生成（ストリーミング）
     */
    private function generateStreamingResponse($query, $context, $options) {
        $startTime = microtime(true);
        $chunkCount = 0;
        $fullResponse = '';
        
        // 模擬AI応答（実際の実装では各AIプロバイダのAPIを使用）
        $sampleResponse = $this->generateSampleResponse($query);
        $words = explode(' ', $sampleResponse);
        
        foreach ($words as $i => $word) {
            $chunkCount++;
            $fullResponse .= $word . ' ';
            
            $this->sendChunk($word . ' ', [
                'word_index' => $i,
                'total_words' => count($words),
                'confidence' => 0.85 + (rand(-10, 10) / 100),
                'processing_time' => round((microtime(true) - $startTime) * 1000, 2)
            ]);
            
            // 自然な間隔でストリーミング
            usleep(rand(50000, 200000)); // 0.05-0.2秒
        }
        
        return [
            'chunk_count' => $chunkCount,
            'processing_time' => round((microtime(true) - $startTime) * 1000, 2),
            'full_text' => trim($fullResponse)
        ];
    }
    
    /**
     * サンプル応答生成
     */
    private function generateSampleResponse($query) {
        $responses = [
            'ご質問ありがとうございます。お答えします。',
            '詳細な情報をお調べしましたので、ご説明いたします。',
            'この件について、以下の通り回答いたします。',
            '検索結果をもとに、詳しく解説いたします。'
        ];
        
        $baseResponse = $responses[array_rand($responses)];
        
        // クエリに基づく追加情報
        $additional = match(true) {
            str_contains($query, '天気') => '今日の天気は晴れで、気温は25度です。外出には適した天候ですね。',
            str_contains($query, 'AI') => 'AIは人工知能の略で、機械学習や深層学習の技術を使って、人間のような知的な処理を行います。',
            str_contains($query, 'プログラミング') => 'プログラミングは、コンピュータに実行させたい処理を、プログラミング言語を使って記述する作業です。',
            default => 'さらに詳しい情報が必要でしたら、お知らせください。お手伝いいたします。'
        };
        
        return $baseResponse . ' ' . $additional;
    }
    
    /**
     * ハートビート送信
     */
    public function sendHeartbeat($streamId = null) {
        $this->sendEvent('heartbeat', [
            'stream_id' => $streamId,
            'timestamp' => microtime(true),
            'server_status' => 'active',
            'memory_usage' => memory_get_usage(true),
            'connection_count' => count($this->connections)
        ]);
    }
    
    /**
     * エラーストリーミング
     */
    public function streamError($error, $details = []) {
        $this->sendEvent('error', [
            'error' => $error,
            'details' => $details,
            'timestamp' => microtime(true),
            'recovery_suggestions' => $this->getRecoverySuggestions($error)
        ]);
    }
    
    /**
     * 復旧提案生成
     */
    private function getRecoverySuggestions($error) {
        $suggestions = [
            'network_error' => [
                'インターネット接続を確認してください',
                'ページを再読み込みしてください',
                '少し時間をおいて再試行してください'
            ],
            'ai_error' => [
                'AI サービスが一時的に利用できません',
                '別のAIモデルを試してください',
                'クエリを簡潔にして再試行してください'
            ],
            'rate_limit' => [
                'リクエスト制限に達しました',
                '少し時間をおいてから再試行してください',
                'プレミアムプランにアップグレードしてください'
            ],
            'default' => [
                'システム管理者にお問い合わせください',
                '後ほど再試行してください'
            ]
        ];
        
        return $suggestions[$error] ?? $suggestions['default'];
    }
    
    /**
     * プログレス更新
     */
    public function updateProgress($current, $total, $message = '') {
        $progress = $total > 0 ? ($current / $total) : 0;
        
        $this->sendEvent('progress', [
            'current' => $current,
            'total' => $total,
            'progress' => $progress,
            'percentage' => round($progress * 100, 1),
            'message' => $message,
            'timestamp' => microtime(true)
        ]);
    }
    
    /**
     * ストリーミング終了
     */
    public function endStream($streamId, $summary = []) {
        $this->sendEvent('stream_end', [
            'stream_id' => $streamId,
            'timestamp' => microtime(true),
            'summary' => $summary
        ]);
        
        // 最終フラッシュ
        $this->flush();
    }
    
    /**
     * バッファフラッシュ
     */
    private function flush() {
        if (ob_get_level()) {
            ob_flush();
        }
        flush();
    }
    
    /**
     * WebSocket接続処理（基本実装）
     */
    public function handleWebSocket($request) {
        // WebSocket handshake
        $key = $request['headers']['Sec-WebSocket-Key'] ?? '';
        $acceptKey = base64_encode(sha1($key . '258EAFA5-E914-47DA-95CA-C5AB0DC85B11', true));
        
        $headers = [
            'HTTP/1.1 101 Switching Protocols',
            'Upgrade: websocket',
            'Connection: Upgrade',
            'Sec-WebSocket-Accept: ' . $acceptKey
        ];
        
        return implode("\r\n", $headers) . "\r\n\r\n";
    }
    
    /**
     * リアルタイムデータ処理
     */
    public function processRealtimeData($data) {
        $processedData = [
            'original' => $data,
            'processed_at' => microtime(true),
            'analysis' => $this->analyzeData($data),
            'metadata' => [
                'size' => strlen(json_encode($data)),
                'type' => gettype($data),
                'timestamp' => time()
            ]
        ];
        
        $this->sendEvent('realtime_data', $processedData);
        
        return $processedData;
    }
    
    /**
     * データ分析
     */
    private function analyzeData($data) {
        return [
            'complexity' => strlen(json_encode($data)),
            'structure' => gettype($data),
            'estimated_processing_time' => rand(10, 100), // ms
            'priority' => rand(1, 5)
        ];
    }
}

// インスタンス生成
$streamingSystem = new StreamingSystem();
?>