<?php
/**
 * モニタリング・分析システム - 包括的監視・分析
 * リアルタイムモニタリング・ユーザー行動分析・システムメトリクス
 */

class MonitoringAnalytics {
    private $metrics;
    private $analytics;
    private $alerts;
    private $dashboards;
    
    public function __construct() {
        $this->initializeMetrics();
        $this->initializeAnalytics();
        $this->initializeAlerts();
        $this->initializeDashboards();
        $this->startRealTimeMonitoring();
    }
    
    /**
     * メトリクス初期化
     */
    private function initializeMetrics() {
        $this->metrics = [
            'system' => [
                'cpu_usage' => [],
                'memory_usage' => [],
                'disk_usage' => [],
                'network_io' => [],
                'response_times' => [],
                'error_rates' => [],
                'uptime' => time()
            ],
            'application' => [
                'active_users' => 0,
                'total_requests' => 0,
                'api_calls' => [],
                'feature_usage' => [],
                'user_interactions' => [],
                'search_queries' => [],
                'ai_model_usage' => []
            ],
            'business' => [
                'user_satisfaction' => [],
                'conversion_rates' => [],
                'engagement_metrics' => [],
                'retention_rates' => [],
                'revenue_metrics' => []
            ]
        ];
        
        $this->loadHistoricalMetrics();
    }
    
    /**
     * 分析エンジン初期化
     */
    private function initializeAnalytics() {
        $this->analytics = [
            'user_behavior' => new UserBehaviorAnalyzer(),
            'performance' => new PerformanceAnalyzer(),
            'ai_interaction' => new AIInteractionAnalyzer(),
            'security' => new SecurityAnalyzer(),
            'business_intelligence' => new BusinessIntelligenceAnalyzer()
        ];
    }
    
    /**
     * アラートシステム初期化
     */
    private function initializeAlerts() {
        $this->alerts = [
            'thresholds' => [
                'cpu_usage' => 80,
                'memory_usage' => 85,
                'error_rate' => 5,
                'response_time' => 2000,
                'failed_logins' => 10,
                'ai_api_failures' => 3
            ],
            'notifications' => [
                'email' => true,
                'slack' => false,
                'webhook' => true
            ],
            'active_alerts' => []
        ];
    }
    
    /**
     * ダッシュボード初期化
     */
    private function initializeDashboards() {
        $this->dashboards = [
            'overview' => new OverviewDashboard(),
            'system_health' => new SystemHealthDashboard(),
            'user_analytics' => new UserAnalyticsDashboard(),
            'ai_performance' => new AIPerformanceDashboard(),
            'security_monitoring' => new SecurityMonitoringDashboard()
        ];
    }
    
    /**
     * リアルタイム監視開始
     */
    private function startRealTimeMonitoring() {
        // システムメトリクス収集
        $this->collectSystemMetrics();
        
        // アプリケーションメトリクス収集
        $this->collectApplicationMetrics();
        
        // アラート評価
        $this->evaluateAlerts();
    }
    
    /**
     * システムメトリクス収集
     */
    private function collectSystemMetrics() {
        // CPU使用率
        $cpuUsage = $this->getCPUUsage();
        $this->recordMetric('system', 'cpu_usage', $cpuUsage);
        
        // メモリ使用率
        $memoryUsage = [
            'used' => memory_get_usage(true),
            'peak' => memory_get_peak_usage(true),
            'limit' => $this->parseSize(ini_get('memory_limit')),
            'percentage' => (memory_get_usage(true) / $this->parseSize(ini_get('memory_limit'))) * 100
        ];
        $this->recordMetric('system', 'memory_usage', $memoryUsage);
        
        // ディスク使用率
        $diskUsage = $this->getDiskUsage();
        $this->recordMetric('system', 'disk_usage', $diskUsage);
        
        // レスポンス時間
        if (defined('REQUEST_START_TIME')) {
            $responseTime = (microtime(true) - REQUEST_START_TIME) * 1000;
            $this->recordMetric('system', 'response_times', $responseTime);
        }
    }
    
    /**
     * アプリケーションメトリクス収集
     */
    private function collectApplicationMetrics() {
        // アクティブユーザー数
        $this->metrics['application']['active_users'] = $this->getActiveUsers();
        
        // 総リクエスト数
        $this->metrics['application']['total_requests']++;
        
        // 機能使用状況
        $this->trackFeatureUsage();
    }
    
    /**
     * ユーザー行動追跡
     */
    public function trackUserBehavior($event, $data = []) {
        $behaviorData = [
            'timestamp' => microtime(true),
            'session_id' => session_id(),
            'user_agent' => $_SERVER['HTTP_USER_AGENT'] ?? 'unknown',
            'ip_address' => $this->getRealIPAddress(),
            'event' => $event,
            'data' => $data,
            'page_url' => $_SERVER['REQUEST_URI'] ?? '',
            'referrer' => $_SERVER['HTTP_REFERER'] ?? ''
        ];
        
        // イベント別処理
        switch ($event) {
            case 'search_query':
                $this->trackSearchQuery($data);
                break;
            case 'ai_interaction':
                $this->trackAIInteraction($data);
                break;
            case 'voice_input':
                $this->trackVoiceInput($data);
                break;
            case 'feedback_submission':
                $this->trackFeedback($data);
                break;
            case 'feature_usage':
                $this->trackFeatureUsage($data);
                break;
            case 'error_occurred':
                $this->trackError($data);
                break;
        }
        
        // ユーザー行動データ保存
        $this->saveUserBehavior($behaviorData);
        
        // リアルタイム分析
        $this->analyzeRealTimeBehavior($behaviorData);
    }
    
    /**
     * 検索クエリ追跡
     */
    private function trackSearchQuery($data) {
        $queryData = [
            'query' => $data['query'] ?? '',
            'search_type' => $data['type'] ?? 'unknown',
            'results_count' => $data['results_count'] ?? 0,
            'response_time' => $data['response_time'] ?? 0,
            'user_satisfaction' => $data['satisfaction'] ?? null,
            'timestamp' => time()
        ];
        
        $this->metrics['application']['search_queries'][] = $queryData;
        
        // 検索パターン分析
        $this->analyzeSearchPatterns($queryData);
    }
    
    /**
     * AI対話追跡
     */
    private function trackAIInteraction($data) {
        $interactionData = [
            'model_used' => $data['model'] ?? 'unknown',
            'query_type' => $data['query_type'] ?? 'text',
            'response_time' => $data['response_time'] ?? 0,
            'tokens_used' => $data['tokens_used'] ?? 0,
            'success' => $data['success'] ?? true,
            'error_code' => $data['error_code'] ?? null,
            'user_rating' => $data['rating'] ?? null,
            'timestamp' => time()
        ];
        
        $this->metrics['application']['ai_model_usage'][] = $interactionData;
        
        // AI使用パターン分析
        $this->analyzeAIUsage($interactionData);
    }
    
    /**
     * パフォーマンス分析
     */
    public function analyzePerformance() {
        $analysis = [
            'response_time_analysis' => $this->analyzeResponseTimes(),
            'throughput_analysis' => $this->analyzeThroughput(),
            'error_rate_analysis' => $this->analyzeErrorRates(),
            'resource_usage_analysis' => $this->analyzeResourceUsage(),
            'bottleneck_detection' => $this->detectBottlenecks()
        ];
        
        return $analysis;
    }
    
    /**
     * レスポンス時間分析
     */
    private function analyzeResponseTimes() {
        $responseTimes = $this->metrics['system']['response_times'];
        
        if (empty($responseTimes)) {
            return ['status' => 'no_data'];
        }
        
        return [
            'average' => array_sum($responseTimes) / count($responseTimes),
            'median' => $this->calculateMedian($responseTimes),
            'p95' => $this->calculatePercentile($responseTimes, 95),
            'p99' => $this->calculatePercentile($responseTimes, 99),
            'min' => min($responseTimes),
            'max' => max($responseTimes),
            'trend' => $this->calculateTrend($responseTimes),
            'recommendation' => $this->getPerformanceRecommendation($responseTimes)
        ];
    }
    
    /**
     * ユーザーエンゲージメント分析
     */
    public function analyzeUserEngagement() {
        return [
            'session_duration' => $this->analyzeSessionDuration(),
            'page_views' => $this->analyzePageViews(),
            'feature_adoption' => $this->analyzeFeatureAdoption(),
            'user_retention' => $this->analyzeUserRetention(),
            'satisfaction_scores' => $this->analyzeSatisfactionScores()
        ];
    }
    
    /**
     * AI性能分析
     */
    public function analyzeAIPerformance() {
        return [
            'model_performance' => $this->analyzeModelPerformance(),
            'response_quality' => $this->analyzeResponseQuality(),
            'user_satisfaction' => $this->analyzeAIUserSatisfaction(),
            'cost_analysis' => $this->analyzeAICosts(),
            'optimization_opportunities' => $this->identifyOptimizationOpportunities()
        ];
    }
    
    /**
     * アラート評価
     */
    private function evaluateAlerts() {
        foreach ($this->alerts['thresholds'] as $metric => $threshold) {
            $currentValue = $this->getCurrentMetricValue($metric);
            
            if ($currentValue > $threshold) {
                $this->triggerAlert($metric, $currentValue, $threshold);
            }
        }
    }
    
    /**
     * アラート発火
     */
    private function triggerAlert($metric, $currentValue, $threshold) {
        $alertId = uniqid('alert_', true);
        
        $alert = [
            'id' => $alertId,
            'metric' => $metric,
            'current_value' => $currentValue,
            'threshold' => $threshold,
            'severity' => $this->calculateSeverity($currentValue, $threshold),
            'message' => $this->generateAlertMessage($metric, $currentValue, $threshold),
            'timestamp' => time(),
            'status' => 'active'
        ];
        
        $this->alerts['active_alerts'][$alertId] = $alert;
        
        // 通知送信
        $this->sendAlertNotifications($alert);
        
        // アラートログ
        $this->logAlert($alert);
    }
    
    /**
     * ダッシュボードデータ生成
     */
    public function generateDashboardData($dashboardType = 'overview') {
        switch ($dashboardType) {
            case 'overview':
                return $this->generateOverviewDashboard();
            case 'system_health':
                return $this->generateSystemHealthDashboard();
            case 'user_analytics':
                return $this->generateUserAnalyticsDashboard();
            case 'ai_performance':
                return $this->generateAIPerformanceDashboard();
            case 'security_monitoring':
                return $this->generateSecurityMonitoringDashboard();
            default:
                return $this->generateOverviewDashboard();
        }
    }
    
    /**
     * 概要ダッシュボード
     */
    private function generateOverviewDashboard() {
        return [
            'summary_stats' => [
                'active_users' => $this->metrics['application']['active_users'],
                'total_requests_today' => $this->getTotalRequestsToday(),
                'average_response_time' => $this->getAverageResponseTime(),
                'system_health_score' => $this->calculateSystemHealthScore(),
                'user_satisfaction' => $this->getAverageUserSatisfaction()
            ],
            'charts' => [
                'requests_over_time' => $this->getRequestsOverTimeData(),
                'response_time_trend' => $this->getResponseTimeTrendData(),
                'user_activity' => $this->getUserActivityData(),
                'error_rates' => $this->getErrorRatesData()
            ],
            'alerts' => array_values($this->alerts['active_alerts']),
            'top_features' => $this->getTopUsedFeatures(),
            'recent_activities' => $this->getRecentActivities()
        ];
    }
    
    /**
     * レポート生成
     */
    public function generateReport($type, $period = '24h', $options = []) {
        $reportData = [
            'type' => $type,
            'period' => $period,
            'generated_at' => time(),
            'data' => []
        ];
        
        switch ($type) {
            case 'performance':
                $reportData['data'] = $this->generatePerformanceReport($period);
                break;
            case 'user_behavior':
                $reportData['data'] = $this->generateUserBehaviorReport($period);
                break;
            case 'ai_usage':
                $reportData['data'] = $this->generateAIUsageReport($period);
                break;
            case 'security':
                $reportData['data'] = $this->generateSecurityReport($period);
                break;
            case 'comprehensive':
                $reportData['data'] = $this->generateComprehensiveReport($period);
                break;
        }
        
        // レポート保存
        $this->saveReport($reportData);
        
        return $reportData;
    }
    
    /**
     * 予測分析
     */
    public function performPredictiveAnalysis() {
        return [
            'user_growth_prediction' => $this->predictUserGrowth(),
            'performance_forecast' => $this->forecastPerformance(),
            'capacity_planning' => $this->analyzeCapacityNeeds(),
            'trend_analysis' => $this->analyzeTrends(),
            'anomaly_detection' => $this->detectAnomalies()
        ];
    }
    
    /**
     * A/Bテスト分析
     */
    public function analyzeABTests() {
        return [
            'active_tests' => $this->getActiveABTests(),
            'test_results' => $this->getABTestResults(),
            'statistical_significance' => $this->calculateStatisticalSignificance(),
            'recommendations' => $this->generateABTestRecommendations()
        ];
    }
    
    /**
     * メトリクス記録
     */
    private function recordMetric($category, $type, $value) {
        if (!isset($this->metrics[$category])) {
            $this->metrics[$category] = [];
        }
        
        if (!isset($this->metrics[$category][$type])) {
            $this->metrics[$category][$type] = [];
        }
        
        // タイムスタンプ付きでデータ記録
        $dataPoint = [
            'value' => $value,
            'timestamp' => microtime(true)
        ];
        
        $this->metrics[$category][$type][] = $dataPoint;
        
        // データ保持期間制限（最新1000件のみ）
        if (count($this->metrics[$category][$type]) > 1000) {
            array_shift($this->metrics[$category][$type]);
        }
        
        // リアルタイム処理
        $this->processRealTimeMetric($category, $type, $value);
    }
    
    /**
     * データエクスポート
     */
    public function exportData($format = 'json', $filters = []) {
        $data = $this->prepareExportData($filters);
        
        switch ($format) {
            case 'json':
                return json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
            case 'csv':
                return $this->convertToCSV($data);
            case 'xml':
                return $this->convertToXML($data);
            default:
                return $data;
        }
    }
    
    // ヘルパーメソッド（簡略化実装）
    private function parseSize($size) {
        $unit = preg_replace('/[^bkmgtpezy]/i', '', $size);
        $size = preg_replace('/[^0-9\.]/', '', $size);
        if ($unit) {
            return round($size * pow(1024, stripos('bkmgtpezy', $unit[0])));
        }
        return round($size);
    }
    
    private function getCPUUsage() {
        // Linux系でのCPU使用率取得（簡略化）
        if (function_exists('sys_getloadavg')) {
            $load = sys_getloadavg();
            return $load[0] * 100; // 概算
        }
        return rand(10, 30); // モック値
    }
    
    private function getDiskUsage() {
        $total = disk_total_space('.');
        $free = disk_free_space('.');
        $used = $total - $free;
        
        return [
            'total' => $total,
            'used' => $used,
            'free' => $free,
            'percentage' => ($used / $total) * 100
        ];
    }
    
    private function getRealIPAddress() {
        $ipKeys = ['HTTP_CLIENT_IP', 'HTTP_X_FORWARDED_FOR', 'REMOTE_ADDR'];
        foreach ($ipKeys as $key) {
            if (!empty($_SERVER[$key])) {
                return $_SERVER[$key];
            }
        }
        return '0.0.0.0';
    }
    
    private function getActiveUsers() { return rand(50, 200); }
    private function trackFeatureUsage($data = null) { /* 実装省略 */ }
    private function saveUserBehavior($data) { /* データベースに保存 */ }
    private function analyzeRealTimeBehavior($data) { /* リアルタイム分析 */ }
    private function analyzeSearchPatterns($data) { /* 検索パターン分析 */ }
    private function analyzeAIUsage($data) { /* AI使用分析 */ }
    private function calculateMedian($data) { sort($data); return $data[floor(count($data)/2)]; }
    private function calculatePercentile($data, $percentile) { /* パーセンタイル計算 */ return 0; }
    private function calculateTrend($data) { return 'stable'; }
    private function getPerformanceRecommendation($data) { return 'optimal'; }
    private function loadHistoricalMetrics() { /* 履歴データ読み込み */ }
    private function getCurrentMetricValue($metric) { return rand(50, 100); }
    private function calculateSeverity($current, $threshold) { return $current > $threshold * 1.5 ? 'high' : 'medium'; }
    private function generateAlertMessage($metric, $current, $threshold) { return "{$metric} が閾値を超えました"; }
    private function sendAlertNotifications($alert) { /* 通知送信 */ }
    private function logAlert($alert) { /* アラートログ */ }
    private function analyzeThroughput() { return []; }
    private function analyzeErrorRates() { return []; }
    private function analyzeResourceUsage() { return []; }
    private function detectBottlenecks() { return []; }
    private function analyzeSessionDuration() { return []; }
    private function analyzePageViews() { return []; }
    private function analyzeFeatureAdoption() { return []; }
    private function analyzeUserRetention() { return []; }
    private function analyzeSatisfactionScores() { return []; }
    private function analyzeModelPerformance() { return []; }
    private function analyzeResponseQuality() { return []; }
    private function analyzeAIUserSatisfaction() { return []; }
    private function analyzeAICosts() { return []; }
    private function identifyOptimizationOpportunities() { return []; }
    private function generateSystemHealthDashboard() { return []; }
    private function generateUserAnalyticsDashboard() { return []; }
    private function generateAIPerformanceDashboard() { return []; }
    private function generateSecurityMonitoringDashboard() { return []; }
    private function getTotalRequestsToday() { return rand(1000, 5000); }
    private function getAverageResponseTime() { return rand(200, 800); }
    private function calculateSystemHealthScore() { return rand(85, 98); }
    private function getAverageUserSatisfaction() { return rand(80, 95) / 100; }
    private function getRequestsOverTimeData() { return []; }
    private function getResponseTimeTrendData() { return []; }
    private function getUserActivityData() { return []; }
    private function getErrorRatesData() { return []; }
    private function getTopUsedFeatures() { return []; }
    private function getRecentActivities() { return []; }
    private function generatePerformanceReport($period) { return []; }
    private function generateUserBehaviorReport($period) { return []; }
    private function generateAIUsageReport($period) { return []; }
    private function generateSecurityReport($period) { return []; }
    private function generateComprehensiveReport($period) { return []; }
    private function saveReport($data) { /* レポート保存 */ }
    private function predictUserGrowth() { return []; }
    private function forecastPerformance() { return []; }
    private function analyzeCapacityNeeds() { return []; }
    private function analyzeTrends() { return []; }
    private function detectAnomalies() { return []; }
    private function getActiveABTests() { return []; }
    private function getABTestResults() { return []; }
    private function calculateStatisticalSignificance() { return []; }
    private function generateABTestRecommendations() { return []; }
    private function processRealTimeMetric($category, $type, $value) { /* リアルタイム処理 */ }
    private function prepareExportData($filters) { return $this->metrics; }
    private function convertToCSV($data) { return ''; }
    private function convertToXML($data) { return ''; }
}

// 分析クラス群（簡略化）
class UserBehaviorAnalyzer { }
class PerformanceAnalyzer { }
class AIInteractionAnalyzer { }
class SecurityAnalyzer { }
class BusinessIntelligenceAnalyzer { }
class OverviewDashboard { }
class SystemHealthDashboard { }
class UserAnalyticsDashboard { }
class AIPerformanceDashboard { }
class SecurityMonitoringDashboard { }

// グローバルインスタンス
$monitoring = new MonitoringAnalytics();

// リクエスト開始時間記録
define('REQUEST_START_TIME', microtime(true));
?>