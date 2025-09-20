<?php
/**
 * パフォーマンス最適化システム - 高速化・キャッシュ・最適化
 * レスポンス時間最適化・メモリ効率化・キャッシュ戦略
 */

class PerformanceOptimizer {
    private $cache;
    private $metrics;
    private $optimizations;
    
    public function __construct() {
        $this->initializeCache();
        $this->initializeMetrics();
        $this->initializeOptimizations();
    }
    
    /**
     * キャッシュシステム初期化
     */
    private function initializeCache() {
        $this->cache = [
            'memory' => new MemoryCache(),
            'file' => new FileCache(),
            'redis' => new RedisCache(), // 利用可能な場合
            'opcache' => new OpcacheManager()
        ];
    }
    
    /**
     * パフォーマンスメトリクス初期化
     */
    private function initializeMetrics() {
        $this->metrics = [
            'response_time' => [],
            'memory_usage' => [],
            'cache_hit_rate' => 0.0,
            'query_execution_time' => [],
            'ai_api_response_time' => [],
            'compression_ratio' => 0.0,
            'concurrent_requests' => 0
        ];
        
        $this->loadMetrics();
    }
    
    /**
     * 最適化設定初期化
     */
    private function initializeOptimizations() {
        $this->optimizations = [
            'gzip_compression' => true,
            'browser_caching' => true,
            'image_optimization' => true,
            'css_minification' => true,
            'js_minification' => true,
            'lazy_loading' => true,
            'preloading' => true,
            'connection_pooling' => true,
            'query_optimization' => true,
            'content_delivery' => true
        ];
    }
    
    /**
     * レスポンス最適化
     */
    public function optimizeResponse($content, $options = []) {
        $startTime = microtime(true);
        
        // 圧縮最適化
        if ($this->optimizations['gzip_compression']) {
            $content = $this->compressContent($content);
        }
        
        // ブラウザキャッシュヘッダー
        if ($this->optimizations['browser_caching']) {
            $this->setBrowserCacheHeaders($options);
        }
        
        // コンテンツ最適化
        $content = $this->optimizeContent($content, $options);
        
        // メトリクス記録
        $processingTime = (microtime(true) - $startTime) * 1000;
        $this->recordMetric('response_time', $processingTime);
        
        return $content;
    }
    
    /**
     * コンテンツ圧縮
     */
    private function compressContent($content) {
        if (!headers_sent() && extension_loaded('zlib')) {
            if (strpos($_SERVER['HTTP_ACCEPT_ENCODING'] ?? '', 'gzip') !== false) {
                header('Content-Encoding: gzip');
                $compressed = gzencode($content, 9);
                
                // 圧縮率記録
                $originalSize = strlen($content);
                $compressedSize = strlen($compressed);
                $this->metrics['compression_ratio'] = 1 - ($compressedSize / $originalSize);
                
                return $compressed;
            }
        }
        
        return $content;
    }
    
    /**
     * ブラウザキャッシュヘッダー設定
     */
    private function setBrowserCacheHeaders($options = []) {
        if (headers_sent()) return;
        
        $maxAge = $options['cache_duration'] ?? 3600; // 1時間
        $etag = md5($options['content'] ?? '');
        
        header("Cache-Control: public, max-age={$maxAge}");
        header("ETag: \"{$etag}\"");
        header('Expires: ' . gmdate('D, d M Y H:i:s', time() + $maxAge) . ' GMT');
        
        // 条件付きリクエスト処理
        $clientEtag = $_SERVER['HTTP_IF_NONE_MATCH'] ?? '';
        if ($clientEtag === "\"{$etag}\"") {
            http_response_code(304);
            exit;
        }
    }
    
    /**
     * コンテンツ最適化
     */
    private function optimizeContent($content, $options = []) {
        // HTML最適化
        if ($options['type'] === 'html' || empty($options['type'])) {
            $content = $this->optimizeHTML($content);
        }
        
        // CSS最適化
        if ($options['type'] === 'css') {
            $content = $this->optimizeCSS($content);
        }
        
        // JavaScript最適化
        if ($options['type'] === 'js') {
            $content = $this->optimizeJS($content);
        }
        
        return $content;
    }
    
    /**
     * HTML最適化
     */
    private function optimizeHTML($html) {
        // 不要な空白・改行削除
        $html = preg_replace('/\s+/', ' ', $html);
        $html = preg_replace('/>\s+</', '><', $html);
        
        // コメント削除（条件付きコメント除く）
        $html = preg_replace('/<!--(?!\[if\s).*?-->/s', '', $html);
        
        // 画像の遅延読み込み属性追加
        if ($this->optimizations['lazy_loading']) {
            $html = $this->addLazyLoading($html);
        }
        
        // プリロードリンク追加
        if ($this->optimizations['preloading']) {
            $html = $this->addPreloadLinks($html);
        }
        
        return $html;
    }
    
    /**
     * CSS最適化
     */
    private function optimizeCSS($css) {
        if (!$this->optimizations['css_minification']) {
            return $css;
        }
        
        // コメント削除
        $css = preg_replace('/\/\*.*?\*\//s', '', $css);
        
        // 不要な空白削除
        $css = preg_replace('/\s+/', ' ', $css);
        $css = str_replace([' {', '{ ', ' }', '; ', ': ', ', '], ['{', '{', '}', ';', ':', ','], $css);
        
        // 色の最適化（#ffffff -> #fff）
        $css = preg_replace('/#([0-9a-f])\1([0-9a-f])\2([0-9a-f])\3/i', '#$1$2$3', $css);
        
        // 0の最適化
        $css = preg_replace('/(?<=[:\s])0+\.?0*(?=px|em|%|in|cm|mm|pt|pc|ex|rem|vw|vh|vmin|vmax)/', '0', $css);
        
        return trim($css);
    }
    
    /**
     * JavaScript最適化
     */
    private function optimizeJS($js) {
        if (!$this->optimizations['js_minification']) {
            return $js;
        }
        
        // 単純な最適化（本格的にはUglifyJS等を使用）
        
        // 単行コメント削除
        $js = preg_replace('/\/\/.*$/m', '', $js);
        
        // 複数行コメント削除
        $js = preg_replace('/\/\*.*?\*\//s', '', $js);
        
        // 不要な空白削除
        $js = preg_replace('/\s+/', ' ', $js);
        $js = str_replace([' {', '{ ', ' }', '; ', ', '], ['{', '{', '}', ';', ','], $js);
        
        return trim($js);
    }
    
    /**
     * 遅延読み込み属性追加
     */
    private function addLazyLoading($html) {
        // img タグに loading="lazy" 追加
        $html = preg_replace('/<img(?![^>]*loading=)([^>]*)>/i', '<img$1 loading="lazy">', $html);
        
        // iframe タグに loading="lazy" 追加
        $html = preg_replace('/<iframe(?![^>]*loading=)([^>]*)>/i', '<iframe$1 loading="lazy">', $html);
        
        return $html;
    }
    
    /**
     * プリロードリンク追加
     */
    private function addPreloadLinks($html) {
        $preloadLinks = '';
        
        // 重要なCSS
        preg_match_all('/<link[^>]*href=["\']([^"\']*\.css)["\'][^>]*>/i', $html, $matches);
        foreach (array_slice($matches[1], 0, 3) as $cssUrl) { // 最初の3つのCSSのみ
            $preloadLinks .= '<link rel="preload" href="' . htmlspecialchars($cssUrl) . '" as="style">';
        }
        
        // 重要なJS
        preg_match_all('/<script[^>]*src=["\']([^"\']*\.js)["\'][^>]*>/i', $html, $matches);
        foreach (array_slice($matches[1], 0, 2) as $jsUrl) { // 最初の2つのJSのみ
            $preloadLinks .= '<link rel="preload" href="' . htmlspecialchars($jsUrl) . '" as="script">';
        }
        
        // head タグ内に挿入
        $html = preg_replace('/<\/head>/i', $preloadLinks . '</head>', $html, 1);
        
        return $html;
    }
    
    /**
     * キャッシュ管理
     */
    public function getCachedContent($key, $callback = null, $ttl = 3600) {
        // メモリキャッシュチェック
        $content = $this->cache['memory']->get($key);
        if ($content !== false) {
            $this->recordCacheHit();
            return $content;
        }
        
        // ファイルキャッシュチェック
        $content = $this->cache['file']->get($key);
        if ($content !== false) {
            $this->cache['memory']->set($key, $content, $ttl);
            $this->recordCacheHit();
            return $content;
        }
        
        // キャッシュミス - 新しいコンテンツ生成
        if ($callback && is_callable($callback)) {
            $content = $callback();
            
            // 複数層にキャッシュ
            $this->cache['memory']->set($key, $content, $ttl);
            $this->cache['file']->set($key, $content, $ttl);
            
            $this->recordCacheMiss();
            return $content;
        }
        
        return false;
    }
    
    /**
     * データベースクエリ最適化
     */
    public function optimizeQuery($sql, $params = []) {
        if (!$this->optimizations['query_optimization']) {
            return ['sql' => $sql, 'params' => $params];
        }
        
        $startTime = microtime(true);
        
        // インデックス提案
        $indexSuggestions = $this->analyzeQueryForIndexes($sql);
        
        // クエリ最適化
        $optimizedSql = $this->optimizeSqlQuery($sql);
        
        $executionTime = (microtime(true) - $startTime) * 1000;
        $this->recordMetric('query_execution_time', $executionTime);
        
        return [
            'sql' => $optimizedSql,
            'params' => $params,
            'index_suggestions' => $indexSuggestions,
            'optimization_time' => $executionTime
        ];
    }
    
    /**
     * 画像最適化
     */
    public function optimizeImage($imagePath, $options = []) {
        if (!$this->optimizations['image_optimization']) {
            return $imagePath;
        }
        
        $quality = $options['quality'] ?? 85;
        $maxWidth = $options['maxWidth'] ?? 1920;
        $maxHeight = $options['maxHeight'] ?? 1080;
        
        // WebP形式での最適化（対応ブラウザの場合）
        if (extension_loaded('gd') || extension_loaded('imagick')) {
            $webpPath = $this->convertToWebP($imagePath, $quality);
            if ($webpPath && $this->browserSupportsWebP()) {
                return $webpPath;
            }
        }
        
        // JPEG/PNG最適化
        return $this->compressImage($imagePath, $quality, $maxWidth, $maxHeight);
    }
    
    /**
     * メトリクス記録
     */
    private function recordMetric($type, $value) {
        if (!isset($this->metrics[$type])) {
            $this->metrics[$type] = [];
        }
        
        $this->metrics[$type][] = [
            'value' => $value,
            'timestamp' => microtime(true)
        ];
        
        // 最新100件のみ保持
        if (count($this->metrics[$type]) > 100) {
            array_shift($this->metrics[$type]);
        }
        
        // メモリ使用量記録
        $this->recordMetric('memory_usage', memory_get_usage(true));
    }
    
    /**
     * キャッシュヒット記録
     */
    private function recordCacheHit() {
        $this->metrics['cache_hits'] = ($this->metrics['cache_hits'] ?? 0) + 1;
        $this->updateCacheHitRate();
    }
    
    /**
     * キャッシュミス記録
     */
    private function recordCacheMiss() {
        $this->metrics['cache_misses'] = ($this->metrics['cache_misses'] ?? 0) + 1;
        $this->updateCacheHitRate();
    }
    
    /**
     * キャッシュヒット率更新
     */
    private function updateCacheHitRate() {
        $hits = $this->metrics['cache_hits'] ?? 0;
        $misses = $this->metrics['cache_misses'] ?? 0;
        $total = $hits + $misses;
        
        $this->metrics['cache_hit_rate'] = $total > 0 ? ($hits / $total) : 0;
    }
    
    /**
     * パフォーマンスレポート生成
     */
    public function generatePerformanceReport() {
        return [
            'response_times' => [
                'average' => $this->calculateAverage($this->metrics['response_time']),
                'min' => $this->calculateMin($this->metrics['response_time']),
                'max' => $this->calculateMax($this->metrics['response_time']),
                'p95' => $this->calculatePercentile($this->metrics['response_time'], 95)
            ],
            'memory_usage' => [
                'current' => memory_get_usage(true),
                'peak' => memory_get_peak_usage(true),
                'average' => $this->calculateAverage($this->metrics['memory_usage'])
            ],
            'cache_performance' => [
                'hit_rate' => $this->metrics['cache_hit_rate'],
                'total_hits' => $this->metrics['cache_hits'] ?? 0,
                'total_misses' => $this->metrics['cache_misses'] ?? 0
            ],
            'optimizations_enabled' => $this->optimizations,
            'compression_ratio' => $this->metrics['compression_ratio'],
            'recommendations' => $this->generateOptimizationRecommendations()
        ];
    }
    
    /**
     * 最適化推奨事項生成
     */
    private function generateOptimizationRecommendations() {
        $recommendations = [];
        
        // レスポンス時間チェック
        $avgResponseTime = $this->calculateAverage($this->metrics['response_time']);
        if ($avgResponseTime > 1000) { // 1秒以上
            $recommendations[] = [
                'type' => 'response_time',
                'priority' => 'high',
                'message' => '平均レスポンス時間が1秒を超えています。キャッシュ戦略の見直しを推奨します。'
            ];
        }
        
        // キャッシュヒット率チェック
        if ($this->metrics['cache_hit_rate'] < 0.8) {
            $recommendations[] = [
                'type' => 'cache_hit_rate',
                'priority' => 'medium',
                'message' => 'キャッシュヒット率が80%を下回っています。キャッシュ戦略の改善が必要です。'
            ];
        }
        
        // メモリ使用量チェック
        $memoryUsage = memory_get_usage(true);
        $memoryLimit = $this->parseSize(ini_get('memory_limit'));
        if ($memoryUsage / $memoryLimit > 0.8) {
            $recommendations[] = [
                'type' => 'memory_usage',
                'priority' => 'high',
                'message' => 'メモリ使用量が制限の80%を超えています。メモリ効率の改善が必要です。'
            ];
        }
        
        return $recommendations;
    }
    
    // ヘルパーメソッド（簡略化実装）
    private function analyzeQueryForIndexes($sql) { return []; }
    private function optimizeSqlQuery($sql) { return $sql; }
    private function convertToWebP($path, $quality) { return false; }
    private function browserSupportsWebP() { return strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'image/webp') !== false; }
    private function compressImage($path, $quality, $maxWidth, $maxHeight) { return $path; }
    private function loadMetrics() { /* ファイルから読み込み */ }
    private function saveMetrics() { /* ファイルに保存 */ }
    private function calculateAverage($data) { 
        $values = array_column($data, 'value');
        return count($values) > 0 ? array_sum($values) / count($values) : 0;
    }
    private function calculateMin($data) {
        $values = array_column($data, 'value');
        return count($values) > 0 ? min($values) : 0;
    }
    private function calculateMax($data) {
        $values = array_column($data, 'value');
        return count($values) > 0 ? max($values) : 0;
    }
    private function calculatePercentile($data, $percentile) {
        $values = array_column($data, 'value');
        if (empty($values)) return 0;
        sort($values);
        $index = ceil((count($values) * $percentile / 100)) - 1;
        return $values[$index] ?? 0;
    }
    private function parseSize($size) {
        $unit = preg_replace('/[^bkmgtpezy]/i', '', $size);
        $size = preg_replace('/[^0-9\.]/', '', $size);
        if ($unit) {
            return round($size * pow(1024, stripos('bkmgtpezy', $unit[0])));
        }
        return round($size);
    }
}

/**
 * シンプルなキャッシュクラス群
 */
class MemoryCache {
    private $data = [];
    
    public function get($key) {
        if (isset($this->data[$key]) && $this->data[$key]['expires'] > time()) {
            return $this->data[$key]['value'];
        }
        unset($this->data[$key]);
        return false;
    }
    
    public function set($key, $value, $ttl = 3600) {
        $this->data[$key] = [
            'value' => $value,
            'expires' => time() + $ttl
        ];
    }
    
    public function delete($key) {
        unset($this->data[$key]);
    }
}

class FileCache {
    private $cacheDir = 'cache/';
    
    public function __construct() {
        if (!is_dir($this->cacheDir)) {
            mkdir($this->cacheDir, 0755, true);
        }
    }
    
    public function get($key) {
        $file = $this->cacheDir . md5($key);
        if (file_exists($file)) {
            $data = unserialize(file_get_contents($file));
            if ($data['expires'] > time()) {
                return $data['value'];
            }
            unlink($file);
        }
        return false;
    }
    
    public function set($key, $value, $ttl = 3600) {
        $file = $this->cacheDir . md5($key);
        $data = [
            'value' => $value,
            'expires' => time() + $ttl
        ];
        file_put_contents($file, serialize($data), LOCK_EX);
    }
    
    public function delete($key) {
        $file = $this->cacheDir . md5($key);
        if (file_exists($file)) {
            unlink($file);
        }
    }
}

class RedisCache {
    public function get($key) { return false; } // Redis未実装時
    public function set($key, $value, $ttl = 3600) { return false; }
    public function delete($key) { return false; }
}

class OpcacheManager {
    public function isEnabled() {
        return function_exists('opcache_get_status') && opcache_get_status() !== false;
    }
    
    public function getStatus() {
        return $this->isEnabled() ? opcache_get_status() : [];
    }
    
    public function reset() {
        if ($this->isEnabled()) {
            return opcache_reset();
        }
        return false;
    }
}

// グローバルインスタンス
$performanceOptimizer = new PerformanceOptimizer();
?>