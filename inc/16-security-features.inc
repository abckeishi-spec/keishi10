<?php
/**
 * セキュリティ機能システム - 包括的セキュリティ実装
 * XSS防止・CSRF対策・入力検証・認証・認可
 */

class SecurityManager {
    private $config;
    private $sessionManager;
    private $inputValidator;
    private $cryptoManager;
    
    public function __construct() {
        $this->initializeConfig();
        $this->initializeSessionManager();
        $this->initializeInputValidator();
        $this->initializeCryptoManager();
        $this->setSecurityHeaders();
    }
    
    /**
     * セキュリティ設定初期化
     */
    private function initializeConfig() {
        $this->config = [
            'csrf_protection' => true,
            'xss_protection' => true,
            'sql_injection_protection' => true,
            'rate_limiting' => true,
            'session_security' => true,
            'content_security_policy' => true,
            'secure_cookies' => true,
            'password_policy' => [
                'min_length' => 8,
                'require_uppercase' => true,
                'require_lowercase' => true,
                'require_numbers' => true,
                'require_special' => true,
                'max_age_days' => 90
            ],
            'login_attempts' => [
                'max_attempts' => 5,
                'lockout_duration' => 900, // 15分
                'track_by_ip' => true
            ]
        ];
    }
    
    /**
     * セキュリティヘッダー設定
     */
    private function setSecurityHeaders() {
        if (headers_sent()) return;
        
        // XSS保護
        header('X-XSS-Protection: 1; mode=block');
        
        // コンテンツタイプスニッフィング防止
        header('X-Content-Type-Options: nosniff');
        
        // フレーム埋め込み防止
        header('X-Frame-Options: DENY');
        
        // HSTS (HTTPS接続時)
        if (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on') {
            header('Strict-Transport-Security: max-age=31536000; includeSubDomains; preload');
        }
        
        // Referrer Policy
        header('Referrer-Policy: strict-origin-when-cross-origin');
        
        // Permissions Policy
        header('Permissions-Policy: geolocation=(), microphone=(), camera=()');
        
        // Content Security Policy
        if ($this->config['content_security_policy']) {
            $this->setCSPHeader();
        }
    }
    
    /**
     * CSPヘッダー設定
     */
    private function setCSPHeader() {
        $nonce = $this->generateNonce();
        $_SESSION['csp_nonce'] = $nonce;
        
        $csp = [
            "default-src 'self'",
            "script-src 'self' 'nonce-{$nonce}' https://cdn.jsdelivr.net https://cdnjs.cloudflare.com",
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net",
            "font-src 'self' https://fonts.gstatic.com",
            "img-src 'self' data: https:",
            "connect-src 'self' https://api.openai.com https://api.anthropic.com",
            "media-src 'self'",
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "frame-ancestors 'none'",
            "upgrade-insecure-requests"
        ];
        
        header('Content-Security-Policy: ' . implode('; ', $csp));
    }
    
    /**
     * CSRF保護
     */
    public function generateCSRFToken() {
        if (!isset($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }
        return $_SESSION['csrf_token'];
    }
    
    public function validateCSRFToken($token) {
        if (!$this->config['csrf_protection']) return true;
        
        $sessionToken = $_SESSION['csrf_token'] ?? '';
        if (empty($sessionToken) || empty($token)) {
            return false;
        }
        
        return hash_equals($sessionToken, $token);
    }
    
    /**
     * XSS保護
     */
    public function sanitizeOutput($data, $context = 'html') {
        if (!$this->config['xss_protection']) return $data;
        
        switch ($context) {
            case 'html':
                return htmlspecialchars($data, ENT_QUOTES | ENT_HTML5, 'UTF-8');
                
            case 'attribute':
                return htmlspecialchars($data, ENT_QUOTES | ENT_HTML5, 'UTF-8');
                
            case 'javascript':
                return json_encode($data, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
                
            case 'css':
                return preg_replace('/[^a-zA-Z0-9\-_]/', '', $data);
                
            case 'url':
                return urlencode($data);
                
            case 'sql':
                return $this->sanitizeForSQL($data);
                
            default:
                return htmlspecialchars($data, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        }
    }
    
    /**
     * 入力検証
     */
    public function validateInput($data, $rules) {
        $errors = [];
        
        foreach ($rules as $field => $fieldRules) {
            $value = $data[$field] ?? null;
            
            foreach ($fieldRules as $rule => $parameter) {
                $error = $this->validateField($field, $value, $rule, $parameter);
                if ($error) {
                    $errors[$field][] = $error;
                }
            }
        }
        
        return [
            'valid' => empty($errors),
            'errors' => $errors,
            'sanitized_data' => $this->sanitizeInputData($data, $rules)
        ];
    }
    
    /**
     * フィールド検証
     */
    private function validateField($field, $value, $rule, $parameter) {
        switch ($rule) {
            case 'required':
                if ($parameter && (empty($value) && $value !== '0')) {
                    return "{$field}は必須です。";
                }
                break;
                
            case 'min_length':
                if (strlen($value) < $parameter) {
                    return "{$field}は{$parameter}文字以上で入力してください。";
                }
                break;
                
            case 'max_length':
                if (strlen($value) > $parameter) {
                    return "{$field}は{$parameter}文字以内で入力してください。";
                }
                break;
                
            case 'email':
                if ($parameter && !filter_var($value, FILTER_VALIDATE_EMAIL)) {
                    return "{$field}の形式が正しくありません。";
                }
                break;
                
            case 'numeric':
                if ($parameter && !is_numeric($value)) {
                    return "{$field}は数値で入力してください。";
                }
                break;
                
            case 'pattern':
                if (!preg_match($parameter, $value)) {
                    return "{$field}の形式が正しくありません。";
                }
                break;
                
            case 'safe_text':
                if ($this->containsMaliciousContent($value)) {
                    return "{$field}に不正な内容が含まれています。";
                }
                break;
        }
        
        return null;
    }
    
    /**
     * 悪意のあるコンテンツ検出
     */
    private function containsMaliciousContent($value) {
        $maliciousPatterns = [
            '/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi',
            '/javascript:/i',
            '/vbscript:/i',
            '/onload\s*=/i',
            '/onerror\s*=/i',
            '/onclick\s*=/i',
            '/<iframe\b/i',
            '/<object\b/i',
            '/<embed\b/i',
            '/eval\s*\(/i',
            '/document\.cookie/i',
            '/document\.write/i'
        ];
        
        foreach ($maliciousPatterns as $pattern) {
            if (preg_match($pattern, $value)) {
                return true;
            }
        }
        
        return false;
    }
    
    /**
     * SQLインジェクション防止
     */
    private function sanitizeForSQL($data) {
        if (!$this->config['sql_injection_protection']) return $data;
        
        // 基本的なSQLキーワードの無害化
        $sqlKeywords = [
            'SELECT', 'INSERT', 'UPDATE', 'DELETE', 'DROP', 'CREATE', 'ALTER',
            'UNION', 'OR', 'AND', 'WHERE', 'HAVING', 'ORDER', 'GROUP', 'LIMIT',
            'EXEC', 'EXECUTE', 'DECLARE', 'CAST', 'CONVERT'
        ];
        
        foreach ($sqlKeywords as $keyword) {
            $data = preg_replace('/\b' . preg_quote($keyword, '/') . '\b/i', '', $data);
        }
        
        // 危険な文字の除去
        $data = str_replace(['--', '/*', '*/', ';', "'", '"', '\\'], '', $data);
        
        return $data;
    }
    
    /**
     * パスワード検証
     */
    public function validatePassword($password) {
        $errors = [];
        $policy = $this->config['password_policy'];
        
        if (strlen($password) < $policy['min_length']) {
            $errors[] = "パスワードは{$policy['min_length']}文字以上である必要があります。";
        }
        
        if ($policy['require_uppercase'] && !preg_match('/[A-Z]/', $password)) {
            $errors[] = "パスワードには大文字を含める必要があります。";
        }
        
        if ($policy['require_lowercase'] && !preg_match('/[a-z]/', $password)) {
            $errors[] = "パスワードには小文字を含める必要があります。";
        }
        
        if ($policy['require_numbers'] && !preg_match('/[0-9]/', $password)) {
            $errors[] = "パスワードには数字を含める必要があります。";
        }
        
        if ($policy['require_special'] && !preg_match('/[^a-zA-Z0-9]/', $password)) {
            $errors[] = "パスワードには特殊文字を含める必要があります。";
        }
        
        // 一般的な弱いパスワードチェック
        $weakPasswords = ['password', '123456', 'qwerty', 'admin', 'root'];
        if (in_array(strtolower($password), $weakPasswords)) {
            $errors[] = "このパスワードは安全ではありません。";
        }
        
        return [
            'valid' => empty($errors),
            'errors' => $errors,
            'strength' => $this->calculatePasswordStrength($password)
        ];
    }
    
    /**
     * パスワード強度計算
     */
    private function calculatePasswordStrength($password) {
        $score = 0;
        
        // 長さ
        $score += min(25, strlen($password) * 2);
        
        // 文字種類
        if (preg_match('/[a-z]/', $password)) $score += 10;
        if (preg_match('/[A-Z]/', $password)) $score += 10;
        if (preg_match('/[0-9]/', $password)) $score += 10;
        if (preg_match('/[^a-zA-Z0-9]/', $password)) $score += 15;
        
        // パターンの多様性
        if (strlen($password) > 8) $score += 10;
        if (strlen($password) > 12) $score += 10;
        
        // 繰り返しパターンの減点
        if (preg_match('/(.)\1{2,}/', $password)) $score -= 10;
        if (preg_match('/123|abc|qwe/i', $password)) $score -= 10;
        
        $score = max(0, min(100, $score));
        
        if ($score >= 80) return 'very_strong';
        if ($score >= 60) return 'strong';
        if ($score >= 40) return 'medium';
        if ($score >= 20) return 'weak';
        return 'very_weak';
    }
    
    /**
     * ログイン試行制限
     */
    public function checkLoginAttempts($identifier) {
        $config = $this->config['login_attempts'];
        $key = 'login_attempts_' . md5($identifier);
        
        $attempts = $_SESSION[$key] ?? [
            'count' => 0,
            'last_attempt' => 0,
            'locked_until' => 0
        ];
        
        // ロック期間チェック
        if ($attempts['locked_until'] > time()) {
            $remaining = $attempts['locked_until'] - time();
            return [
                'allowed' => false,
                'reason' => 'locked',
                'remaining_time' => $remaining,
                'message' => "アカウントがロックされています。{$remaining}秒後に再試行してください。"
            ];
        }
        
        // ロック期間終了後のリセット
        if ($attempts['locked_until'] > 0 && $attempts['locked_until'] <= time()) {
            $attempts = ['count' => 0, 'last_attempt' => 0, 'locked_until' => 0];
            $_SESSION[$key] = $attempts;
        }
        
        return [
            'allowed' => true,
            'attempts_remaining' => $config['max_attempts'] - $attempts['count'],
            'current_attempts' => $attempts
        ];
    }
    
    public function recordLoginAttempt($identifier, $success = false) {
        $config = $this->config['login_attempts'];
        $key = 'login_attempts_' . md5($identifier);
        
        if ($success) {
            // 成功時はカウンターリセット
            unset($_SESSION[$key]);
            return ['status' => 'reset'];
        }
        
        $attempts = $_SESSION[$key] ?? [
            'count' => 0,
            'last_attempt' => 0,
            'locked_until' => 0
        ];
        
        $attempts['count']++;
        $attempts['last_attempt'] = time();
        
        // 最大試行回数到達時のロック
        if ($attempts['count'] >= $config['max_attempts']) {
            $attempts['locked_until'] = time() + $config['lockout_duration'];
        }
        
        $_SESSION[$key] = $attempts;
        
        return [
            'status' => $attempts['locked_until'] > time() ? 'locked' : 'recorded',
            'attempts' => $attempts
        ];
    }
    
    /**
     * セッションセキュリティ
     */
    public function secureSession() {
        if (!$this->config['session_security']) return;
        
        // セッション設定
        ini_set('session.cookie_httponly', 1);
        ini_set('session.use_only_cookies', 1);
        ini_set('session.cookie_samesite', 'Strict');
        
        if (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on') {
            ini_set('session.cookie_secure', 1);
        }
        
        // セッションハイジャック防止
        if (!isset($_SESSION['initiated'])) {
            session_regenerate_id(true);
            $_SESSION['initiated'] = true;
            $_SESSION['user_agent'] = $_SERVER['HTTP_USER_AGENT'] ?? '';
            $_SESSION['ip_address'] = $this->getRealIPAddress();
        }
        
        // セッション検証
        if (isset($_SESSION['user_agent']) && $_SESSION['user_agent'] !== ($_SERVER['HTTP_USER_AGENT'] ?? '')) {
            $this->destroySession();
            return false;
        }
        
        // IPアドレス検証（オプション）
        if (isset($_SESSION['ip_address']) && $this->config['check_ip_change']) {
            if ($_SESSION['ip_address'] !== $this->getRealIPAddress()) {
                $this->destroySession();
                return false;
            }
        }
        
        return true;
    }
    
    /**
     * セッション破棄
     */
    public function destroySession() {
        $_SESSION = [];
        
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000,
                $params['path'], $params['domain'],
                $params['secure'], $params['httponly']
            );
        }
        
        session_destroy();
    }
    
    /**
     * 実IPアドレス取得
     */
    private function getRealIPAddress() {
        $ipKeys = ['HTTP_CLIENT_IP', 'HTTP_X_FORWARDED_FOR', 'HTTP_X_FORWARDED', 
                   'HTTP_FORWARDED_FOR', 'HTTP_FORWARDED', 'REMOTE_ADDR'];
        
        foreach ($ipKeys as $key) {
            if (!empty($_SERVER[$key])) {
                $ips = explode(',', $_SERVER[$key]);
                return trim($ips[0]);
            }
        }
        
        return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
    }
    
    /**
     * ユーティリティメソッド
     */
    private function generateNonce($length = 16) {
        return base64_encode(random_bytes($length));
    }
    
    private function initializeSessionManager() {
        $this->sessionManager = new SessionManager();
    }
    
    private function initializeInputValidator() {
        $this->inputValidator = new InputValidator();
    }
    
    private function initializeCryptoManager() {
        $this->cryptoManager = new CryptoManager();
    }
    
    private function sanitizeInputData($data, $rules) {
        $sanitized = [];
        foreach ($data as $key => $value) {
            if (isset($rules[$key])) {
                $sanitized[$key] = $this->sanitizeOutput($value, 'html');
            }
        }
        return $sanitized;
    }
    
    /**
     * セキュリティレポート生成
     */
    public function generateSecurityReport() {
        return [
            'security_headers' => $this->checkSecurityHeaders(),
            'session_security' => $this->checkSessionSecurity(),
            'input_validation' => $this->getValidationStats(),
            'login_attempts' => $this->getLoginAttemptStats(),
            'vulnerabilities' => $this->scanForVulnerabilities(),
            'recommendations' => $this->generateSecurityRecommendations()
        ];
    }
    
    // 簡略化実装メソッド
    private function checkSecurityHeaders() { return ['status' => 'enabled']; }
    private function checkSessionSecurity() { return ['status' => 'secure']; }
    private function getValidationStats() { return ['total_validations' => 0]; }
    private function getLoginAttemptStats() { return ['total_attempts' => 0]; }
    private function scanForVulnerabilities() { return []; }
    private function generateSecurityRecommendations() { return []; }
}

/**
 * 簡単な暗号化管理クラス
 */
class CryptoManager {
    private $key;
    
    public function __construct() {
        $this->key = $_ENV['ENCRYPTION_KEY'] ?? 'default-key-change-this';
    }
    
    public function encrypt($data) {
        $iv = random_bytes(16);
        $encrypted = openssl_encrypt($data, 'AES-256-CBC', $this->key, 0, $iv);
        return base64_encode($iv . $encrypted);
    }
    
    public function decrypt($encryptedData) {
        $data = base64_decode($encryptedData);
        $iv = substr($data, 0, 16);
        $encrypted = substr($data, 16);
        return openssl_decrypt($encrypted, 'AES-256-CBC', $this->key, 0, $iv);
    }
}

class SessionManager {
    public function start() {
        if (session_status() === PHP_SESSION_NONE) {
            session_start();
        }
    }
}

class InputValidator {
    // 実装は SecurityManager 内に含まれる
}

// グローバルインスタンス
$securityManager = new SecurityManager();
?>