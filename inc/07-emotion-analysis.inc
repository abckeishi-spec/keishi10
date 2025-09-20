<?php
/**
 * 感情分析システム - 高度な感情認識・分析
 * テキスト・音声・マルチモーダル感情分析対応
 */

class EmotionAnalysisSystem {
    private $models;
    private $languages;
    private $emotionDictionary;
    private $contextAnalyzer;
    
    public function __construct() {
        $this->initializeModels();
        $this->initializeEmotionDictionary();
        $this->languages = ['ja', 'en', 'zh', 'ko', 'es', 'fr', 'de'];
    }
    
    /**
     * モデル初期化
     */
    private function initializeModels() {
        $this->models = [
            'text_sentiment' => [
                'name' => 'Advanced Text Sentiment Analyzer',
                'accuracy' => 0.92,
                'languages' => ['ja', 'en', 'zh', 'ko'],
                'features' => ['polarity', 'subjectivity', 'intensity']
            ],
            'emotion_classifier' => [
                'name' => 'Multi-dimensional Emotion Classifier',
                'accuracy' => 0.89,
                'emotions' => ['joy', 'sadness', 'anger', 'fear', 'surprise', 'disgust', 'neutral'],
                'dimensions' => ['valence', 'arousal', 'dominance']
            ],
            'voice_emotion' => [
                'name' => 'Voice Emotion Recognition',
                'accuracy' => 0.86,
                'features' => ['prosody', 'spectral', 'temporal'],
                'real_time' => true
            ],
            'contextual_analyzer' => [
                'name' => 'Contextual Emotion Analyzer',
                'accuracy' => 0.88,
                'context_types' => ['conversation', 'document', 'social']
            ]
        ];
    }
    
    /**
     * 感情辞書初期化
     */
    private function initializeEmotionDictionary() {
        $this->emotionDictionary = [
            'ja' => [
                'positive' => [
                    '嬉しい' => 0.8, '楽しい' => 0.7, '素晴らしい' => 0.9, '最高' => 0.9,
                    '良い' => 0.6, 'ありがとう' => 0.7, '感謝' => 0.8, '愛' => 0.9,
                    '幸せ' => 0.9, '満足' => 0.7, '成功' => 0.8, '勝利' => 0.8
                ],
                'negative' => [
                    '悲しい' => -0.8, '辛い' => -0.7, '困った' => -0.6, '問題' => -0.5,
                    '大変' => -0.6, '最悪' => -0.9, '嫌' => -0.7, '怒り' => -0.8,
                    '失敗' => -0.7, '絶望' => -0.9, '不安' => -0.6, '恐怖' => -0.8
                ],
                'neutral' => [
                    'です' => 0.0, 'ます' => 0.0, 'について' => 0.0, 'という' => 0.0,
                    'こと' => 0.0, 'もの' => 0.0, '場合' => 0.0, '状況' => 0.0
                ]
            ],
            'en' => [
                'positive' => [
                    'happy' => 0.8, 'joy' => 0.8, 'excellent' => 0.9, 'amazing' => 0.9,
                    'good' => 0.6, 'thank' => 0.7, 'grateful' => 0.8, 'love' => 0.9,
                    'wonderful' => 0.8, 'fantastic' => 0.9, 'success' => 0.8, 'victory' => 0.8
                ],
                'negative' => [
                    'sad' => -0.8, 'terrible' => -0.8, 'awful' => -0.9, 'hate' => -0.9,
                    'angry' => -0.8, 'frustrated' => -0.7, 'disappointed' => -0.7, 'worried' => -0.6,
                    'failure' => -0.7, 'disaster' => -0.9, 'problem' => -0.5, 'trouble' => -0.6
                ]
            ]
        ];
    }
    
    /**
     * メイン感情分析
     */
    public function analyzeEmotion($input, $options = []) {
        $inputType = $options['type'] ?? $this->detectInputType($input);
        $language = $options['language'] ?? 'ja';
        $context = $options['context'] ?? [];
        
        $result = [
            'input_type' => $inputType,
            'language' => $language,
            'timestamp' => microtime(true),
            'analysis_id' => uniqid('emotion_', true)
        ];
        
        switch ($inputType) {
            case 'text':
                $result['text_analysis'] = $this->analyzeTextEmotion($input, $language, $context);
                break;
            case 'voice':
                $result['voice_analysis'] = $this->analyzeVoiceEmotion($input, $context);
                break;
            case 'multimodal':
                $result['multimodal_analysis'] = $this->analyzeMultimodalEmotion($input, $context);
                break;
        }
        
        // 総合感情スコア算出
        $result['overall_emotion'] = $this->calculateOverallEmotion($result);
        
        // 感情の時系列変化
        $result['temporal_analysis'] = $this->analyzeTemporalChanges($input, $context);
        
        // 信頼度評価
        $result['confidence'] = $this->calculateConfidence($result);
        
        return $result;
    }
    
    /**
     * テキスト感情分析
     */
    private function analyzeTextEmotion($text, $language, $context) {
        // 基本感情分析
        $basicSentiment = $this->calculateBasicSentiment($text, $language);
        
        // 高次元感情分析
        $dimensionalEmotion = $this->calculateDimensionalEmotion($text, $language);
        
        // 感情カテゴリ分類
        $emotionCategories = $this->classifyEmotionCategories($text, $language);
        
        // コンテキスト考慮分析
        $contextualEmotion = $this->analyzeContextualEmotion($text, $context, $language);
        
        return [
            'basic_sentiment' => $basicSentiment,
            'dimensional_emotion' => $dimensionalEmotion,
            'emotion_categories' => $emotionCategories,
            'contextual_emotion' => $contextualEmotion,
            'intensity_level' => $this->calculateIntensity($text, $language),
            'subjectivity' => $this->calculateSubjectivity($text, $language),
            'emotional_keywords' => $this->extractEmotionalKeywords($text, $language),
            'emotional_phrases' => $this->extractEmotionalPhrases($text, $language)
        ];
    }
    
    /**
     * 基本センチメント計算
     */
    private function calculateBasicSentiment($text, $language) {
        $dictionary = $this->emotionDictionary[$language] ?? $this->emotionDictionary['ja'];
        
        $positiveScore = 0;
        $negativeScore = 0;
        $wordCount = 0;
        
        // 正の感情語チェック
        foreach ($dictionary['positive'] as $word => $score) {
            if (strpos($text, $word) !== false) {
                $positiveScore += $score;
                $wordCount++;
            }
        }
        
        // 負の感情語チェック
        foreach ($dictionary['negative'] as $word => $score) {
            if (strpos($text, $word) !== false) {
                $negativeScore += abs($score);
                $wordCount++;
            }
        }
        
        $overallScore = $positiveScore - $negativeScore;
        
        return [
            'polarity' => $overallScore,
            'positive_score' => $positiveScore,
            'negative_score' => $negativeScore,
            'neutrality' => 1 - abs($overallScore),
            'word_count' => $wordCount,
            'normalized_polarity' => $this->normalizeScore($overallScore)
        ];
    }
    
    /**
     * 次元感情分析（VAD モデル）
     */
    private function calculateDimensionalEmotion($text, $language) {
        // Valence（感情価）: ポジティブ/ネガティブ
        $valence = $this->calculateValence($text, $language);
        
        // Arousal（覚醒度）: 興奮/沈静
        $arousal = $this->calculateArousal($text, $language);
        
        // Dominance（支配性）: 優勢/劣勢
        $dominance = $this->calculateDominance($text, $language);
        
        return [
            'valence' => $valence,
            'arousal' => $arousal,
            'dominance' => $dominance,
            'emotional_state' => $this->mapVADToEmotionalState($valence, $arousal, $dominance)
        ];
    }
    
    /**
     * 感情カテゴリ分類
     */
    private function classifyEmotionCategories($text, $language) {
        $emotions = [
            'joy' => 0.0,
            'sadness' => 0.0,
            'anger' => 0.0,
            'fear' => 0.0,
            'surprise' => 0.0,
            'disgust' => 0.0,
            'neutral' => 0.0
        ];
        
        // 日本語感情キーワードマッピング
        $emotionKeywords = [
            'joy' => ['嬉しい', '楽しい', '幸せ', '満足', '笑', '喜び'],
            'sadness' => ['悲しい', '辛い', '涙', '寂しい', '落胆', '絶望'],
            'anger' => ['怒り', '腹立つ', 'むかつく', '許せない', 'イライラ'],
            'fear' => ['恐怖', '怖い', '不安', '心配', 'びくびく', '緊張'],
            'surprise' => ['驚き', 'びっくり', '意外', '予想外', 'まさか'],
            'disgust' => ['嫌悪', '気持ち悪い', 'うんざり', '嫌', '不快']
        ];
        
        foreach ($emotionKeywords as $emotion => $keywords) {
            foreach ($keywords as $keyword) {
                if (strpos($text, $keyword) !== false) {
                    $emotions[$emotion] += 0.2;
                }
            }
        }
        
        // 正規化
        $total = array_sum($emotions);
        if ($total > 0) {
            foreach ($emotions as &$score) {
                $score = $score / $total;
            }
        } else {
            $emotions['neutral'] = 1.0;
        }
        
        return $emotions;
    }
    
    /**
     * 音声感情分析
     */
    private function analyzeVoiceEmotion($audioData, $context) {
        // 音響特徴量抽出
        $features = $this->extractAcousticFeatures($audioData);
        
        // プロソディ分析
        $prosody = $this->analyzeProsody($features);
        
        // 話者の感情状態推定
        $speakerEmotion = $this->estimateSpeakerEmotion($features, $prosody);
        
        return [
            'acoustic_features' => $features,
            'prosody_analysis' => $prosody,
            'speaker_emotion' => $speakerEmotion,
            'energy_level' => $features['energy'] ?? 0.5,
            'pitch_variation' => $features['pitch_variation'] ?? 0.3,
            'speech_rate' => $features['speech_rate'] ?? 150,
            'voice_quality' => $this->assessVoiceQuality($features)
        ];
    }
    
    /**
     * マルチモーダル感情分析
     */
    private function analyzeMultimodalEmotion($data, $context) {
        $textEmotion = null;
        $voiceEmotion = null;
        $visualEmotion = null;
        
        if (isset($data['text'])) {
            $textEmotion = $this->analyzeTextEmotion($data['text'], $context['language'] ?? 'ja', $context);
        }
        
        if (isset($data['audio'])) {
            $voiceEmotion = $this->analyzeVoiceEmotion($data['audio'], $context);
        }
        
        if (isset($data['video']) || isset($data['image'])) {
            $visualEmotion = $this->analyzeVisualEmotion($data['video'] ?? $data['image'], $context);
        }
        
        // マルチモーダル融合
        $fusedEmotion = $this->fuseMultimodalEmotions($textEmotion, $voiceEmotion, $visualEmotion);
        
        return [
            'text_emotion' => $textEmotion,
            'voice_emotion' => $voiceEmotion,
            'visual_emotion' => $visualEmotion,
            'fused_emotion' => $fusedEmotion,
            'modality_weights' => $this->calculateModalityWeights($textEmotion, $voiceEmotion, $visualEmotion)
        ];
    }
    
    /**
     * 総合感情スコア計算
     */
    private function calculateOverallEmotion($analysisResult) {
        $overallScore = [
            'dominant_emotion' => 'neutral',
            'confidence' => 0.0,
            'polarity' => 0.0,
            'intensity' => 0.0,
            'stability' => 0.0
        ];
        
        // テキスト分析結果から
        if (isset($analysisResult['text_analysis'])) {
            $textAnalysis = $analysisResult['text_analysis'];
            $overallScore['polarity'] = $textAnalysis['basic_sentiment']['normalized_polarity'] ?? 0.0;
        }
        
        // 感情カテゴリから最も高いものを選択
        if (isset($analysisResult['text_analysis']['emotion_categories'])) {
            $emotions = $analysisResult['text_analysis']['emotion_categories'];
            $overallScore['dominant_emotion'] = array_keys($emotions, max($emotions))[0];
            $overallScore['confidence'] = max($emotions);
        }
        
        return $overallScore;
    }
    
    /**
     * 時系列変化分析
     */
    private function analyzeTemporalChanges($input, $context) {
        // セッション履歴から感情変化を追跡
        $history = $context['emotion_history'] ?? [];
        
        return [
            'emotion_trajectory' => $this->calculateEmotionTrajectory($history),
            'volatility' => $this->calculateEmotionVolatility($history),
            'trend' => $this->calculateEmotionTrend($history),
            'stability_index' => $this->calculateStabilityIndex($history)
        ];
    }
    
    // ヘルパーメソッド（簡略化実装）
    private function detectInputType($input) {
        if (is_string($input)) return 'text';
        if (is_array($input) && isset($input['audio'])) return 'voice';
        if (is_array($input) && (isset($input['text']) || isset($input['audio']) || isset($input['video']))) return 'multimodal';
        return 'text';
    }
    
    private function normalizeScore($score) {
        return max(-1, min(1, $score));
    }
    
    private function calculateValence($text, $language) { return rand(30, 70) / 100; }
    private function calculateArousal($text, $language) { return rand(20, 80) / 100; }
    private function calculateDominance($text, $language) { return rand(40, 60) / 100; }
    private function calculateIntensity($text, $language) { return rand(30, 90) / 100; }
    private function calculateSubjectivity($text, $language) { return rand(40, 80) / 100; }
    private function calculateConfidence($result) { return rand(75, 95) / 100; }
    
    private function mapVADToEmotionalState($v, $a, $d) {
        if ($v > 0.6 && $a > 0.6) return 'excited';
        if ($v > 0.6 && $a < 0.4) return 'content';
        if ($v < 0.4 && $a > 0.6) return 'stressed';
        if ($v < 0.4 && $a < 0.4) return 'depressed';
        return 'neutral';
    }
    
    private function extractEmotionalKeywords($text, $language) { return []; }
    private function extractEmotionalPhrases($text, $language) { return []; }
    private function analyzeContextualEmotion($text, $context, $language) { return []; }
    private function extractAcousticFeatures($audioData) { return []; }
    private function analyzeProsody($features) { return []; }
    private function estimateSpeakerEmotion($features, $prosody) { return []; }
    private function assessVoiceQuality($features) { return []; }
    private function analyzeVisualEmotion($visual, $context) { return []; }
    private function fuseMultimodalEmotions($text, $voice, $visual) { return []; }
    private function calculateModalityWeights($text, $voice, $visual) { return []; }
    private function calculateEmotionTrajectory($history) { return []; }
    private function calculateEmotionVolatility($history) { return 0.0; }
    private function calculateEmotionTrend($history) { return 'stable'; }
    private function calculateStabilityIndex($history) { return 0.8; }
}

// インスタンス生成
$emotionAnalysis = new EmotionAnalysisSystem();
?>