<?php
/**
 * 学習システム - AI適応学習・パーソナライゼーション
 * ユーザー行動学習・フィードバック収集・応答最適化
 */

class LearningSystem {
    private $userProfile;
    private $learningModels;
    private $feedbackProcessor;
    private $adaptationEngine;
    
    public function __construct($userId = null) {
        $this->userId = $userId ?? session_id();
        $this->initializeLearningModels();
        $this->loadUserProfile();
    }
    
    /**
     * 学習モデル初期化
     */
    private function initializeLearningModels() {
        $this->learningModels = [
            'user_preference' => [
                'name' => 'User Preference Learning',
                'algorithm' => 'collaborative_filtering',
                'update_frequency' => 'real_time',
                'accuracy' => 0.88
            ],
            'response_optimization' => [
                'name' => 'Response Quality Optimization',
                'algorithm' => 'reinforcement_learning',
                'reward_function' => 'user_satisfaction',
                'accuracy' => 0.85
            ],
            'context_adaptation' => [
                'name' => 'Context Adaptation Model',
                'algorithm' => 'neural_network',
                'features' => ['time', 'location', 'mood', 'topic'],
                'accuracy' => 0.82
            ],
            'emotional_intelligence' => [
                'name' => 'Emotional Intelligence Model',
                'algorithm' => 'deep_learning',
                'emotional_dimensions' => ['valence', 'arousal', 'dominance'],
                'accuracy' => 0.86
            ]
        ];
    }
    
    /**
     * ユーザープロファイル読み込み
     */
    private function loadUserProfile() {
        $profilePath = "data/profiles/{$this->userId}.json";
        
        if (file_exists($profilePath)) {
            $this->userProfile = json_decode(file_get_contents($profilePath), true);
        } else {
            $this->userProfile = $this->createNewUserProfile();
            $this->saveUserProfile();
        }
    }
    
    /**
     * 新規ユーザープロファイル作成
     */
    private function createNewUserProfile() {
        return [
            'user_id' => $this->userId,
            'created_at' => time(),
            'updated_at' => time(),
            'preferences' => [
                'communication_style' => 'formal', // formal, casual, friendly
                'response_length' => 'medium', // short, medium, long
                'detail_level' => 'standard', // basic, standard, detailed
                'interaction_pace' => 'normal', // fast, normal, slow
                'language_preference' => 'ja',
                'ai_model_preference' => 'gpt-4',
                'response_mode' => 'stream'
            ],
            'behavioral_patterns' => [
                'session_duration' => [],
                'query_types' => [],
                'interaction_frequency' => 0,
                'feedback_patterns' => [],
                'emotional_patterns' => []
            ],
            'learning_history' => [],
            'feedback_scores' => [],
            'personalization_level' => 'basic', // basic, intermediate, advanced
            'adaptation_rate' => 0.5 // 学習速度
        ];
    }
    
    /**
     * ユーザー行動学習
     */
    public function learnFromUserBehavior($interaction) {
        $behaviorData = [
            'timestamp' => time(),
            'query' => $interaction['query'] ?? '',
            'response' => $interaction['response'] ?? '',
            'user_satisfaction' => $interaction['satisfaction'] ?? null,
            'interaction_duration' => $interaction['duration'] ?? 0,
            'context' => $interaction['context'] ?? [],
            'emotions' => $interaction['emotions'] ?? []
        ];
        
        // 行動パターン更新
        $this->updateBehavioralPatterns($behaviorData);
        
        // 好み推定
        $this->updatePreferences($behaviorData);
        
        // 感情パターン学習
        $this->learnEmotionalPatterns($behaviorData);
        
        // コンテキスト適応学習
        $this->learnContextualAdaptation($behaviorData);
        
        // 学習履歴記録
        $this->recordLearningEvent($behaviorData);
        
        $this->saveUserProfile();
        
        return [
            'learning_status' => 'updated',
            'adaptation_level' => $this->calculateAdaptationLevel(),
            'next_recommendations' => $this->generatePersonalizationRecommendations()
        ];
    }
    
    /**
     * フィードバック処理
     */
    public function processFeedback($feedback) {
        $feedbackData = [
            'timestamp' => time(),
            'type' => $feedback['type'] ?? 'general', // thumbs_up, thumbs_down, rating, comment
            'value' => $feedback['value'] ?? null,
            'comment' => $feedback['comment'] ?? '',
            'context' => $feedback['context'] ?? [],
            'response_id' => $feedback['response_id'] ?? null
        ];
        
        // フィードバックスコア更新
        $this->updateFeedbackScores($feedbackData);
        
        // 応答品質モデル更新
        $this->updateResponseQualityModel($feedbackData);
        
        // ネガティブフィードバック処理
        if ($this->isNegativeFeedback($feedbackData)) {
            $this->handleNegativeFeedback($feedbackData);
        }
        
        // ポジティブフィードバック処理
        if ($this->isPositiveFeedback($feedbackData)) {
            $this->handlePositiveFeedback($feedbackData);
        }
        
        $this->saveUserProfile();
        
        return [
            'feedback_processed' => true,
            'quality_score' => $this->calculateCurrentQualityScore(),
            'improvement_suggestions' => $this->generateImprovementSuggestions($feedbackData)
        ];
    }
    
    /**
     * パーソナライズされた応答生成
     */
    public function generatePersonalizedResponse($query, $baseResponse, $context = []) {
        $personalizedResponse = $baseResponse;
        
        // コミュニケーションスタイル適応
        $personalizedResponse = $this->adaptCommunicationStyle($personalizedResponse);
        
        // 詳細レベル調整
        $personalizedResponse = $this->adjustDetailLevel($personalizedResponse, $query);
        
        // 感情的適応
        $personalizedResponse = $this->adaptToEmotionalState($personalizedResponse, $context);
        
        // 言語スタイル調整
        $personalizedResponse = $this->adjustLanguageStyle($personalizedResponse);
        
        // パーソナライゼーション学習
        $this->recordPersonalizationEvent($query, $baseResponse, $personalizedResponse, $context);
        
        return [
            'original_response' => $baseResponse,
            'personalized_response' => $personalizedResponse,
            'adaptation_factors' => $this->getAdaptationFactors(),
            'confidence' => $this->calculatePersonalizationConfidence()
        ];
    }
    
    /**
     * コンテキスト適応学習
     */
    private function learnContextualAdaptation($behaviorData) {
        $context = $behaviorData['context'];
        $satisfaction = $behaviorData['user_satisfaction'];
        
        if ($satisfaction !== null) {
            $contextKey = $this->generateContextKey($context);
            
            if (!isset($this->userProfile['contextual_adaptations'])) {
                $this->userProfile['contextual_adaptations'] = [];
            }
            
            if (!isset($this->userProfile['contextual_adaptations'][$contextKey])) {
                $this->userProfile['contextual_adaptations'][$contextKey] = [
                    'total_interactions' => 0,
                    'satisfaction_sum' => 0,
                    'average_satisfaction' => 0,
                    'optimal_settings' => []
                ];
            }
            
            $contextData = &$this->userProfile['contextual_adaptations'][$contextKey];
            $contextData['total_interactions']++;
            $contextData['satisfaction_sum'] += $satisfaction;
            $contextData['average_satisfaction'] = $contextData['satisfaction_sum'] / $contextData['total_interactions'];
            
            // 高満足度の設定を記録
            if ($satisfaction >= 0.8) {
                $contextData['optimal_settings'][] = [
                    'settings' => $this->getCurrentSettings(),
                    'satisfaction' => $satisfaction,
                    'timestamp' => time()
                ];
            }
        }
    }
    
    /**
     * 感情パターン学習
     */
    private function learnEmotionalPatterns($behaviorData) {
        if (!empty($behaviorData['emotions'])) {
            $emotions = $behaviorData['emotions'];
            $satisfaction = $behaviorData['user_satisfaction'];
            
            if (!isset($this->userProfile['emotional_learning'])) {
                $this->userProfile['emotional_learning'] = [];
            }
            
            foreach ($emotions as $emotion => $intensity) {
                if ($intensity > 0.5) { // 有意な感情のみ学習
                    if (!isset($this->userProfile['emotional_learning'][$emotion])) {
                        $this->userProfile['emotional_learning'][$emotion] = [
                            'response_patterns' => [],
                            'satisfaction_history' => [],
                            'optimal_responses' => []
                        ];
                    }
                    
                    $emotionData = &$this->userProfile['emotional_learning'][$emotion];
                    $emotionData['satisfaction_history'][] = $satisfaction;
                    
                    // 高満足度の応答パターンを記録
                    if ($satisfaction >= 0.8) {
                        $emotionData['optimal_responses'][] = [
                            'response_style' => $this->userProfile['preferences']['communication_style'],
                            'detail_level' => $this->userProfile['preferences']['detail_level'],
                            'satisfaction' => $satisfaction,
                            'timestamp' => time()
                        ];
                    }
                }
            }
        }
    }
    
    /**
     * 行動パターン更新
     */
    private function updateBehavioralPatterns($behaviorData) {
        $patterns = &$this->userProfile['behavioral_patterns'];
        
        // セッション時間
        if ($behaviorData['interaction_duration'] > 0) {
            $patterns['session_duration'][] = $behaviorData['interaction_duration'];
            // 直近20セッションのみ保持
            if (count($patterns['session_duration']) > 20) {
                array_shift($patterns['session_duration']);
            }
        }
        
        // クエリタイプ分析
        $queryType = $this->classifyQueryType($behaviorData['query']);
        if (!isset($patterns['query_types'][$queryType])) {
            $patterns['query_types'][$queryType] = 0;
        }
        $patterns['query_types'][$queryType]++;
        
        // インタラクション頻度
        $patterns['interaction_frequency']++;
        
        // フィードバックパターン
        if ($behaviorData['user_satisfaction'] !== null) {
            $patterns['feedback_patterns'][] = $behaviorData['user_satisfaction'];
            if (count($patterns['feedback_patterns']) > 50) {
                array_shift($patterns['feedback_patterns']);
            }
        }
    }
    
    /**
     * 適応レベル計算
     */
    private function calculateAdaptationLevel() {
        $interactionCount = $this->userProfile['behavioral_patterns']['interaction_frequency'];
        $feedbackCount = count($this->userProfile['feedback_scores']);
        $learningHistoryCount = count($this->userProfile['learning_history']);
        
        // 適応レベルスコア計算
        $score = 0;
        $score += min(1.0, $interactionCount / 50) * 0.4; // インタラクション数
        $score += min(1.0, $feedbackCount / 20) * 0.3;   // フィードバック数
        $score += min(1.0, $learningHistoryCount / 30) * 0.3; // 学習履歴
        
        if ($score >= 0.8) return 'advanced';
        if ($score >= 0.5) return 'intermediate';
        return 'basic';
    }
    
    /**
     * パーソナライゼーション推奨事項生成
     */
    private function generatePersonalizationRecommendations() {
        $recommendations = [];
        
        // 満足度が低い場合の推奨
        $avgSatisfaction = $this->calculateAverageSatisfaction();
        if ($avgSatisfaction < 0.7) {
            $recommendations[] = [
                'type' => 'communication_style',
                'suggestion' => 'コミュニケーションスタイルを調整することをお勧めします',
                'priority' => 'high'
            ];
        }
        
        // 詳細レベル調整推奨
        $queryComplexity = $this->analyzeQueryComplexity();
        if ($queryComplexity > 0.7 && $this->userProfile['preferences']['detail_level'] === 'basic') {
            $recommendations[] = [
                'type' => 'detail_level',
                'suggestion' => 'より詳細な回答に設定することをお勧めします',
                'priority' => 'medium'
            ];
        }
        
        return $recommendations;
    }
    
    /**
     * コミュニケーションスタイル適応
     */
    private function adaptCommunicationStyle($response) {
        $style = $this->userProfile['preferences']['communication_style'];
        
        switch ($style) {
            case 'formal':
                return $this->makeResponseFormal($response);
            case 'casual':
                return $this->makeResponseCasual($response);
            case 'friendly':
                return $this->makeResponseFriendly($response);
            default:
                return $response;
        }
    }
    
    /**
     * 詳細レベル調整
     */
    private function adjustDetailLevel($response, $query) {
        $detailLevel = $this->userProfile['preferences']['detail_level'];
        $queryComplexity = $this->analyzeQueryComplexity($query);
        
        switch ($detailLevel) {
            case 'basic':
                return $this->simplifyResponse($response);
            case 'detailed':
                return $this->expandResponse($response, $queryComplexity);
            default:
                return $response;
        }
    }
    
    /**
     * ユーザープロファイル保存
     */
    private function saveUserProfile() {
        $this->userProfile['updated_at'] = time();
        $profilePath = "data/profiles/{$this->userId}.json";
        
        // ディレクトリ作成
        if (!is_dir('data/profiles')) {
            mkdir('data/profiles', 0755, true);
        }
        
        file_put_contents($profilePath, json_encode($this->userProfile, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    }
    
    // ヘルパーメソッド（簡略化実装）
    private function updatePreferences($behaviorData) { /* 実装省略 */ }
    private function recordLearningEvent($behaviorData) { /* 実装省略 */ }
    private function updateFeedbackScores($feedbackData) { /* 実装省略 */ }
    private function updateResponseQualityModel($feedbackData) { /* 実装省略 */ }
    private function isNegativeFeedback($feedbackData) { return false; }
    private function isPositiveFeedback($feedbackData) { return false; }
    private function handleNegativeFeedback($feedbackData) { /* 実装省略 */ }
    private function handlePositiveFeedback($feedbackData) { /* 実装省略 */ }
    private function calculateCurrentQualityScore() { return 0.85; }
    private function generateImprovementSuggestions($feedbackData) { return []; }
    private function adaptToEmotionalState($response, $context) { return $response; }
    private function adjustLanguageStyle($response) { return $response; }
    private function recordPersonalizationEvent($query, $base, $personalized, $context) { /* 実装省略 */ }
    private function getAdaptationFactors() { return []; }
    private function calculatePersonalizationConfidence() { return 0.82; }
    private function generateContextKey($context) { return md5(json_encode($context)); }
    private function getCurrentSettings() { return $this->userProfile['preferences']; }
    private function classifyQueryType($query) { return 'general'; }
    private function calculateAverageSatisfaction() { return 0.75; }
    private function analyzeQueryComplexity($query = '') { return 0.5; }
    private function makeResponseFormal($response) { return $response; }
    private function makeResponseCasual($response) { return $response; }
    private function makeResponseFriendly($response) { return $response; }
    private function simplifyResponse($response) { return $response; }
    private function expandResponse($response, $complexity) { return $response; }
}

// インスタンス生成
$learningSystem = new LearningSystem();
?>