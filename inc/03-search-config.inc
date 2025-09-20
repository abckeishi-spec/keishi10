<?php
/**
 * 検索設定パーツ - 高度な検索機能設定
 * AI検索・セマンティック検索・音声検索対応
 */

// 検索設定定数
define('SEARCH_CONFIG', [
    'ai_models' => [
        'gpt-4' => [
            'name' => 'GPT-4',
            'description' => '最新の大規模言語モデル',
            'max_tokens' => 4096,
            'temperature' => 0.7,
            'enabled' => true
        ],
        'claude-3' => [
            'name' => 'Claude-3',
            'description' => 'Anthropic Claude 3',
            'max_tokens' => 8192,
            'temperature' => 0.6,
            'enabled' => true
        ],
        'gemini-pro' => [
            'name' => 'Gemini Pro',
            'description' => 'Google Gemini Pro',
            'max_tokens' => 2048,
            'temperature' => 0.8,
            'enabled' => true
        ]
    ],
    'search_types' => [
        'semantic' => '意味検索',
        'keyword' => 'キーワード検索',
        'voice' => '音声検索',
        'image' => '画像検索',
        'hybrid' => 'ハイブリッド検索'
    ],
    'response_modes' => [
        'stream' => 'ストリーミング',
        'standard' => '標準応答',
        'detailed' => '詳細応答'
    ],
    'emotion_analysis' => [
        'enabled' => true,
        'models' => ['sentiment-analysis', 'emotion-detection'],
        'languages' => ['ja', 'en']
    ],
    'learning_system' => [
        'enabled' => true,
        'feedback_collection' => true,
        'adaptive_responses' => true,
        'user_preferences' => true
    ]
]);

// 検索セッション初期化
function initSearchSession() {
    if (!isset($_SESSION)) {
        session_start();
    }
    
    if (!isset($_SESSION['search_history'])) {
        $_SESSION['search_history'] = [];
    }
    
    if (!isset($_SESSION['user_preferences'])) {
        $_SESSION['user_preferences'] = [
            'preferred_model' => 'gpt-4',
            'response_mode' => 'stream',
            'emotion_analysis' => true,
            'voice_enabled' => true,
            'learning_enabled' => true
        ];
    }
}

// 検索設定を取得
function getSearchConfig() {
    return SEARCH_CONFIG;
}

// ユーザー設定を更新
function updateUserPreferences($preferences) {
    initSearchSession();
    $_SESSION['user_preferences'] = array_merge($_SESSION['user_preferences'], $preferences);
    return true;
}
?>