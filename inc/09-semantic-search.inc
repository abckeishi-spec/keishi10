<?php
/**
 * セマンティック検索システム - 高度な意味検索実装
 * ベクトル検索・コンテキスト理解・意味的類似性マッチング
 */

class SemanticSearchSystem {
    private $vectorDatabase;
    private $embeddingModels;
    private $indexedDocuments;
    private $similarityThreshold;
    
    public function __construct() {
        $this->similarityThreshold = 0.75;
        $this->initializeEmbeddingModels();
        $this->initializeVectorDatabase();
        $this->loadIndexedDocuments();
    }
    
    /**
     * 埋め込みモデル初期化
     */
    private function initializeEmbeddingModels() {
        $this->embeddingModels = [
            'openai_ada_002' => [
                'name' => 'text-embedding-ada-002',
                'dimensions' => 1536,
                'max_tokens' => 8192,
                'cost_per_1k_tokens' => 0.0001,
                'language_support' => ['ja', 'en', 'zh', 'ko', 'es', 'fr', 'de'],
                'quality_score' => 0.92
            ],
            'sentence_transformers' => [
                'name' => 'multilingual-e5-large',
                'dimensions' => 1024,
                'max_tokens' => 512,
                'cost_per_1k_tokens' => 0.0000,
                'language_support' => ['ja', 'en', 'zh', 'ko'],
                'quality_score' => 0.88
            ],
            'cohere_multilingual' => [
                'name' => 'embed-multilingual-v3.0',
                'dimensions' => 1024,
                'max_tokens' => 2048,
                'cost_per_1k_tokens' => 0.0001,
                'language_support' => ['ja', 'en', 'zh', 'ko', 'es', 'fr'],
                'quality_score' => 0.90
            ]
        ];
    }
    
    /**
     * ベクトルデータベース初期化
     */
    private function initializeVectorDatabase() {
        $this->vectorDatabase = [
            'documents' => [],
            'embeddings' => [],
            'metadata' => [],
            'index' => [],
            'stats' => [
                'total_documents' => 0,
                'total_embeddings' => 0,
                'last_updated' => time()
            ]
        ];
        
        // 既存インデックスを読み込み
        $this->loadVectorIndex();
    }
    
    /**
     * セマンティック検索実行
     */
    public function search($query, $options = []) {
        $searchOptions = array_merge([
            'model' => 'openai_ada_002',
            'top_k' => 10,
            'similarity_threshold' => $this->similarityThreshold,
            'rerank' => true,
            'context_window' => 5,
            'semantic_expansion' => true,
            'multilingual' => false,
            'filters' => []
        ], $options);
        
        // クエリ前処理
        $processedQuery = $this->preprocessQuery($query, $searchOptions);
        
        // クエリ埋め込み生成
        $queryEmbedding = $this->generateEmbedding($processedQuery, $searchOptions['model']);
        
        // セマンティック展開
        if ($searchOptions['semantic_expansion']) {
            $expandedQueries = $this->expandQuery($query, $searchOptions);
            $expandedEmbeddings = array_map(function($q) use ($searchOptions) {
                return $this->generateEmbedding($q, $searchOptions['model']);
            }, $expandedQueries);
        }
        
        // ベクトル類似度検索
        $candidates = $this->vectorSimilaritySearch($queryEmbedding, $searchOptions);
        
        // 展開クエリがある場合は結合
        if (!empty($expandedEmbeddings)) {
            foreach ($expandedEmbeddings as $embedding) {
                $expandedCandidates = $this->vectorSimilaritySearch($embedding, $searchOptions);
                $candidates = $this->mergeCandidates($candidates, $expandedCandidates);
            }
        }
        
        // フィルタリング
        if (!empty($searchOptions['filters'])) {
            $candidates = $this->applyFilters($candidates, $searchOptions['filters']);
        }
        
        // リランキング
        if ($searchOptions['rerank']) {
            $candidates = $this->rerankResults($query, $candidates, $searchOptions);
        }
        
        // コンテキスト情報付加
        $enrichedResults = $this->enrichResultsWithContext($candidates, $searchOptions);
        
        return [
            'query' => $query,
            'processed_query' => $processedQuery,
            'results' => $enrichedResults,
            'total_found' => count($enrichedResults),
            'search_time' => $this->measureSearchTime(),
            'model_used' => $searchOptions['model'],
            'options' => $searchOptions
        ];
    }
    
    /**
     * 文書インデックス化
     */
    public function indexDocument($document, $metadata = []) {
        $docId = $metadata['id'] ?? uniqid('doc_', true);
        
        // 文書チャンク化
        $chunks = $this->chunkDocument($document, $metadata);
        
        $indexedChunks = [];
        foreach ($chunks as $i => $chunk) {
            $chunkId = $docId . '_chunk_' . $i;
            
            // 埋め込み生成
            $embedding = $this->generateEmbedding($chunk['text']);
            
            // インデックスに追加
            $this->vectorDatabase['documents'][$chunkId] = $chunk;
            $this->vectorDatabase['embeddings'][$chunkId] = $embedding;
            $this->vectorDatabase['metadata'][$chunkId] = array_merge($metadata, [
                'chunk_id' => $chunkId,
                'chunk_index' => $i,
                'parent_document' => $docId,
                'indexed_at' => time()
            ]);
            
            $indexedChunks[] = $chunkId;
        }
        
        // 統計更新
        $this->vectorDatabase['stats']['total_documents']++;
        $this->vectorDatabase['stats']['total_embeddings'] += count($chunks);
        $this->vectorDatabase['stats']['last_updated'] = time();
        
        // インデックス保存
        $this->saveVectorIndex();
        
        return [
            'document_id' => $docId,
            'chunks_created' => count($chunks),
            'chunk_ids' => $indexedChunks,
            'indexed_at' => time()
        ];
    }
    
    /**
     * 文書チャンク化
     */
    private function chunkDocument($document, $metadata = []) {
        $chunkSize = $metadata['chunk_size'] ?? 1000;
        $chunkOverlap = $metadata['chunk_overlap'] ?? 200;
        $chunkStrategy = $metadata['chunk_strategy'] ?? 'sentence_aware';
        
        switch ($chunkStrategy) {
            case 'fixed_size':
                return $this->chunkByFixedSize($document, $chunkSize, $chunkOverlap);
            case 'sentence_aware':
                return $this->chunkBySentences($document, $chunkSize, $chunkOverlap);
            case 'paragraph_aware':
                return $this->chunkByParagraphs($document, $chunkSize, $chunkOverlap);
            case 'semantic_aware':
                return $this->chunkSemantically($document, $chunkSize);
            default:
                return $this->chunkBySentences($document, $chunkSize, $chunkOverlap);
        }
    }
    
    /**
     * センテンス考慮チャンク化
     */
    private function chunkBySentences($text, $chunkSize, $overlap) {
        // 日本語・英語対応の文分割
        $sentences = $this->splitIntoSentences($text);
        
        $chunks = [];
        $currentChunk = '';
        $currentSize = 0;
        
        foreach ($sentences as $sentence) {
            $sentenceSize = mb_strlen($sentence);
            
            if ($currentSize + $sentenceSize > $chunkSize && !empty($currentChunk)) {
                // チャンク完成
                $chunks[] = [
                    'text' => trim($currentChunk),
                    'size' => $currentSize,
                    'sentence_count' => substr_count($currentChunk, '。') + substr_count($currentChunk, '.')
                ];
                
                // オーバーラップ処理
                if ($overlap > 0) {
                    $overlapText = $this->getLastCharacters($currentChunk, $overlap);
                    $currentChunk = $overlapText . $sentence;
                    $currentSize = mb_strlen($currentChunk);
                } else {
                    $currentChunk = $sentence;
                    $currentSize = $sentenceSize;
                }
            } else {
                $currentChunk .= $sentence;
                $currentSize += $sentenceSize;
            }
        }
        
        // 最後のチャンク
        if (!empty($currentChunk)) {
            $chunks[] = [
                'text' => trim($currentChunk),
                'size' => $currentSize,
                'sentence_count' => substr_count($currentChunk, '。') + substr_count($currentChunk, '.')
            ];
        }
        
        return $chunks;
    }
    
    /**
     * ベクトル類似度検索
     */
    private function vectorSimilaritySearch($queryEmbedding, $options) {
        $candidates = [];
        $threshold = $options['similarity_threshold'];
        
        foreach ($this->vectorDatabase['embeddings'] as $docId => $docEmbedding) {
            $similarity = $this->calculateCosineSimilarity($queryEmbedding, $docEmbedding);
            
            if ($similarity >= $threshold) {
                $candidates[] = [
                    'document_id' => $docId,
                    'similarity' => $similarity,
                    'document' => $this->vectorDatabase['documents'][$docId],
                    'metadata' => $this->vectorDatabase['metadata'][$docId]
                ];
            }
        }
        
        // 類似度でソート
        usort($candidates, function($a, $b) {
            return $b['similarity'] <=> $a['similarity'];
        });
        
        // top_k制限
        return array_slice($candidates, 0, $options['top_k']);
    }
    
    /**
     * コサイン類似度計算
     */
    private function calculateCosineSimilarity($vector1, $vector2) {
        if (count($vector1) !== count($vector2)) {
            return 0;
        }
        
        $dotProduct = 0;
        $magnitude1 = 0;
        $magnitude2 = 0;
        
        for ($i = 0; $i < count($vector1); $i++) {
            $dotProduct += $vector1[$i] * $vector2[$i];
            $magnitude1 += $vector1[$i] * $vector1[$i];
            $magnitude2 += $vector2[$i] * $vector2[$i];
        }
        
        $magnitude1 = sqrt($magnitude1);
        $magnitude2 = sqrt($magnitude2);
        
        if ($magnitude1 == 0 || $magnitude2 == 0) {
            return 0;
        }
        
        return $dotProduct / ($magnitude1 * $magnitude2);
    }
    
    /**
     * クエリ展開
     */
    private function expandQuery($query, $options) {
        $expandedQueries = [];
        
        // シノニム展開
        $synonyms = $this->getSynonyms($query);
        foreach ($synonyms as $synonym) {
            $expandedQueries[] = str_replace($query, $synonym, $query);
        }
        
        // 関連語展開
        $relatedTerms = $this->getRelatedTerms($query);
        foreach ($relatedTerms as $term) {
            $expandedQueries[] = $query . ' ' . $term;
        }
        
        // 言語間展開（多言語対応）
        if ($options['multilingual']) {
            $translations = $this->getTranslations($query);
            $expandedQueries = array_merge($expandedQueries, $translations);
        }
        
        return array_unique($expandedQueries);
    }
    
    /**
     * リランキング
     */
    private function rerankResults($query, $candidates, $options) {
        foreach ($candidates as &$candidate) {
            // コンテキスト類似度
            $contextScore = $this->calculateContextSimilarity($query, $candidate['document']['text']);
            
            // 新しさスコア
            $freshnessScore = $this->calculateFreshnessScore($candidate['metadata']);
            
            // 権威性スコア
            $authorityScore = $this->calculateAuthorityScore($candidate['metadata']);
            
            // 完全性スコア
            $completenessScore = $this->calculateCompletenessScore($candidate['document']['text'], $query);
            
            // 総合スコア計算
            $candidate['rerank_score'] = 
                $candidate['similarity'] * 0.4 +
                $contextScore * 0.25 +
                $freshnessScore * 0.15 +
                $authorityScore * 0.1 +
                $completenessScore * 0.1;
        }
        
        // リランクスコアでソート
        usort($candidates, function($a, $b) {
            return $b['rerank_score'] <=> $a['rerank_score'];
        });
        
        return $candidates;
    }
    
    /**
     * 埋め込み生成（模擬実装）
     */
    private function generateEmbedding($text, $model = 'openai_ada_002') {
        $modelConfig = $this->embeddingModels[$model];
        $dimensions = $modelConfig['dimensions'];
        
        // 実際の実装では各プロバイダのAPIを呼び出し
        // ここでは模擬的にランダムベクトルを生成
        $embedding = [];
        for ($i = 0; $i < $dimensions; $i++) {
            $embedding[] = (rand() / getrandmax() - 0.5) * 2; // -1 to 1
        }
        
        // 正規化
        $magnitude = sqrt(array_sum(array_map(function($x) { return $x * $x; }, $embedding)));
        if ($magnitude > 0) {
            $embedding = array_map(function($x) use ($magnitude) { return $x / $magnitude; }, $embedding);
        }
        
        return $embedding;
    }
    
    /**
     * 文分割（日本語・英語対応）
     */
    private function splitIntoSentences($text) {
        // 日本語の文末
        $jaPattern = '/([。！？]+)/u';
        // 英語の文末
        $enPattern = '/([.!?]+\s+)/';
        
        $sentences = [];
        
        // 日本語パターンで分割
        $parts = preg_split($jaPattern, $text, -1, PREG_SPLIT_DELIM_CAPTURE);
        
        $currentSentence = '';
        foreach ($parts as $part) {
            $currentSentence .= $part;
            
            if (preg_match($jaPattern, $part) || preg_match($enPattern, $part)) {
                if (!empty(trim($currentSentence))) {
                    $sentences[] = trim($currentSentence);
                }
                $currentSentence = '';
            }
        }
        
        // 残りの文を追加
        if (!empty(trim($currentSentence))) {
            $sentences[] = trim($currentSentence);
        }
        
        return array_filter($sentences, function($s) { return !empty(trim($s)); });
    }
    
    /**
     * インデックス保存・読み込み
     */
    private function saveVectorIndex() {
        if (!is_dir('data/semantic_index')) {
            mkdir('data/semantic_index', 0755, true);
        }
        file_put_contents('data/semantic_index/vector_db.json', json_encode($this->vectorDatabase));
    }
    
    private function loadVectorIndex() {
        $indexPath = 'data/semantic_index/vector_db.json';
        if (file_exists($indexPath)) {
            $this->vectorDatabase = json_decode(file_get_contents($indexPath), true);
        }
    }
    
    // ヘルパーメソッド（簡略化実装）
    private function loadIndexedDocuments() { /* 実装省略 */ }
    private function preprocessQuery($query, $options) { return $query; }
    private function mergeCandidates($candidates1, $candidates2) { return array_merge($candidates1, $candidates2); }
    private function applyFilters($candidates, $filters) { return $candidates; }
    private function enrichResultsWithContext($candidates, $options) { return $candidates; }
    private function measureSearchTime() { return rand(10, 100); }
    private function chunkByFixedSize($text, $size, $overlap) { return []; }
    private function chunkByParagraphs($text, $size, $overlap) { return []; }
    private function chunkSemantically($text, $size) { return []; }
    private function getLastCharacters($text, $count) { return mb_substr($text, -$count); }
    private function getSynonyms($query) { return []; }
    private function getRelatedTerms($query) { return []; }
    private function getTranslations($query) { return []; }
    private function calculateContextSimilarity($query, $text) { return rand(60, 90) / 100; }
    private function calculateFreshnessScore($metadata) { return rand(70, 95) / 100; }
    private function calculateAuthorityScore($metadata) { return rand(75, 90) / 100; }
    private function calculateCompletenessScore($text, $query) { return rand(65, 85) / 100; }
}

// インスタンス生成
$semanticSearch = new SemanticSearchSystem();
?>