/**
 * API Client Service
 * Centralized HTTP client with authentication, retry logic, and error handling
 */

class APIClient {
    constructor(config = {}) {
        this.config = {
            baseURL: config.baseURL || '',
            timeout: config.timeout || 30000,
            retryAttempts: config.retryAttempts || 3,
            retryDelay: config.retryDelay || 1000,
            enableAuth: config.enableAuth !== false,
            enableCache: config.enableCache !== false,
            enableMetrics: config.enableMetrics !== false,
            ...config
        };
        
        this.authToken = null;
        this.refreshToken = null;
        this.isRefreshing = false;
        this.pendingRequests = [];
        this.requestCache = new Map();
        this.requestMetrics = new Map();
        this.interceptors = {
            request: [],
            response: [],
            error: []
        };
        
        this.init();
    }

    init() {
        console.log('Initializing API Client...');
        
        // Load stored authentication
        this.loadAuth();
        
        // Setup default interceptors
        this.setupDefaultInterceptors();
        
        console.log('API Client initialized successfully');
    }

    // HTTP Methods
    async get(url, options = {}) {
        return this.request('GET', url, null, options);
    }

    async post(url, data = null, options = {}) {
        return this.request('POST', url, data, options);
    }

    async put(url, data = null, options = {}) {
        return this.request('PUT', url, data, options);
    }

    async patch(url, data = null, options = {}) {
        return this.request('PATCH', url, data, options);
    }

    async delete(url, options = {}) {
        return this.request('DELETE', url, null, options);
    }

    async upload(url, files, options = {}) {
        const formData = new FormData();
        
        if (Array.isArray(files)) {
            files.forEach((file, index) => {
                formData.append(`file_${index}`, file);
            });
        } else if (files instanceof File) {
            formData.append('file', files);
        } else {
            Object.entries(files).forEach(([key, file]) => {
                formData.append(key, file);
            });
        }
        
        // Add additional data if provided
        if (options.data) {
            Object.entries(options.data).forEach(([key, value]) => {
                formData.append(key, typeof value === 'object' ? JSON.stringify(value) : value);
            });
        }
        
        return this.request('POST', url, formData, {
            ...options,
            headers: {
                // Don't set Content-Type for FormData - browser will set it with boundary
                ...options.headers
            }
        });
    }

    // Main request method
    async request(method, url, data = null, options = {}) {
        const startTime = Date.now();
        const requestId = this.generateRequestId();
        
        try {
            // Build request configuration
            const requestConfig = await this.buildRequestConfig(method, url, data, options);
            requestConfig.requestId = requestId;
            
            // Check cache first
            if (this.shouldUseCache(requestConfig)) {
                const cached = this.getCachedResponse(requestConfig);
                if (cached) {
                    console.log(`Cache hit for ${method} ${url}`);
                    return cached;
                }
            }
            
            // Execute request with retry logic
            const response = await this.executeRequestWithRetry(requestConfig);
            
            // Process response
            const result = await this.processResponse(response, requestConfig);
            
            // Cache response if applicable
            if (this.shouldCacheResponse(requestConfig, result)) {
                this.cacheResponse(requestConfig, result);
            }
            
            // Record metrics
            if (this.config.enableMetrics) {
                this.recordRequestMetrics(requestConfig, Date.now() - startTime, true);
            }
            
            return result;
            
        } catch (error) {
            // Record error metrics
            if (this.config.enableMetrics) {
                this.recordRequestMetrics({ method, url, requestId }, Date.now() - startTime, false);
            }
            
            throw this.handleError(error, { method, url, requestId });
        }
    }

    async buildRequestConfig(method, url, data, options) {
        const config = {
            method: method.toUpperCase(),
            url: this.buildURL(url),
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
                ...this.getDefaultHeaders(),
                ...options.headers
            },
            ...options
        };

        // Add authentication if enabled
        if (this.config.enableAuth && this.authToken) {
            config.headers['Authorization'] = `Bearer ${this.authToken}`;
        }

        // Add CSRF token if available
        const csrfToken = this.getCSRFToken();
        if (csrfToken) {
            config.headers['X-CSRF-Token'] = csrfToken;
        }

        // Handle request body
        if (data !== null && !this.isFormData(data)) {
            if (typeof data === 'object') {
                config.headers['Content-Type'] = 'application/json';
                config.body = JSON.stringify(data);
            } else {
                config.body = data;
            }
        } else if (data instanceof FormData) {
            config.body = data;
        }

        // Apply request interceptors
        return this.applyRequestInterceptors(config);
    }

    async executeRequestWithRetry(config) {
        let lastError;
        
        for (let attempt = 0; attempt <= this.config.retryAttempts; attempt++) {
            try {
                // Wait before retry (except first attempt)
                if (attempt > 0) {
                    await this.delay(this.config.retryDelay * Math.pow(2, attempt - 1)); // Exponential backoff
                    console.log(`Retrying request ${config.requestId}, attempt ${attempt + 1}`);
                }
                
                // Create abort controller for timeout
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);
                
                // Execute fetch
                const response = await fetch(config.url, {
                    ...config,
                    signal: controller.signal
                });
                
                clearTimeout(timeoutId);
                
                // Handle authentication errors
                if (response.status === 401 && this.config.enableAuth && this.refreshToken) {
                    const refreshed = await this.refreshAuthToken();
                    if (refreshed) {
                        // Update authorization header and retry
                        config.headers['Authorization'] = `Bearer ${this.authToken}`;
                        continue;
                    }
                }
                
                // Check if we should retry based on status
                if (!this.shouldRetry(response.status, attempt)) {
                    return response;
                }
                
                lastError = new Error(`HTTP ${response.status}: ${response.statusText}`);
                
            } catch (error) {
                lastError = error;
                
                // Don't retry on certain errors
                if (error.name === 'AbortError') {
                    throw new Error('Request timeout');
                }
                
                if (!this.shouldRetryError(error, attempt)) {
                    throw error;
                }
            }
        }
        
        throw lastError || new Error('Request failed after all retry attempts');
    }

    async processResponse(response, config) {
        // Apply response interceptors
        const interceptedResponse = await this.applyResponseInterceptors(response, config);
        
        if (!interceptedResponse.ok) {
            throw new HTTPError(
                `HTTP ${interceptedResponse.status}: ${interceptedResponse.statusText}`,
                interceptedResponse.status,
                interceptedResponse
            );
        }

        // Parse response based on content type
        const contentType = interceptedResponse.headers.get('Content-Type') || '';
        
        if (contentType.includes('application/json')) {
            const text = await interceptedResponse.text();
            return text ? JSON.parse(text) : null;
        } else if (contentType.includes('text/')) {
            return interceptedResponse.text();
        } else if (contentType.includes('application/octet-stream') || contentType.includes('application/pdf')) {
            return interceptedResponse.blob();
        } else {
            return interceptedResponse;
        }
    }

    // Interceptors
    addRequestInterceptor(handler) {
        this.interceptors.request.push(handler);
    }

    addResponseInterceptor(handler) {
        this.interceptors.response.push(handler);
    }

    addErrorInterceptor(handler) {
        this.interceptors.error.push(handler);
    }

    async applyRequestInterceptors(config) {
        let modifiedConfig = config;
        
        for (const interceptor of this.interceptors.request) {
            try {
                modifiedConfig = await interceptor(modifiedConfig) || modifiedConfig;
            } catch (error) {
                console.error('Request interceptor error:', error);
            }
        }
        
        return modifiedConfig;
    }

    async applyResponseInterceptors(response, config) {
        let modifiedResponse = response;
        
        for (const interceptor of this.interceptors.response) {
            try {
                modifiedResponse = await interceptor(modifiedResponse, config) || modifiedResponse;
            } catch (error) {
                console.error('Response interceptor error:', error);
            }
        }
        
        return modifiedResponse;
    }

    async applyErrorInterceptors(error, config) {
        for (const interceptor of this.interceptors.error) {
            try {
                await interceptor(error, config);
            } catch (interceptorError) {
                console.error('Error interceptor error:', interceptorError);
            }
        }
    }

    setupDefaultInterceptors() {
        // Request logging
        this.addRequestInterceptor((config) => {
            console.log(`→ ${config.method} ${config.url}`);
            return config;
        });

        // Response logging
        this.addResponseInterceptor((response, config) => {
            console.log(`← ${response.status} ${config.method} ${config.url}`);
            return response;
        });

        // Error logging
        this.addErrorInterceptor((error, config) => {
            console.error(`✗ ${config?.method || 'REQUEST'} ${config?.url || 'UNKNOWN'}:`, error.message);
        });
    }

    // Authentication
    setAuthToken(token, refreshToken = null) {
        this.authToken = token;
        this.refreshToken = refreshToken;
        this.saveAuth();
    }

    clearAuth() {
        this.authToken = null;
        this.refreshToken = null;
        localStorage.removeItem('api_auth');
    }

    async refreshAuthToken() {
        if (this.isRefreshing) {
            // Wait for ongoing refresh
            return new Promise((resolve) => {
                this.pendingRequests.push(resolve);
            });
        }

        this.isRefreshing = true;

        try {
            const response = await fetch(this.buildURL('/api/auth/refresh'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.refreshToken}`
                }
            });

            if (!response.ok) {
                throw new Error('Token refresh failed');
            }

            const data = await response.json();
            this.setAuthToken(data.access_token, data.refresh_token || this.refreshToken);

            // Resolve pending requests
            this.pendingRequests.forEach(resolve => resolve(true));
            this.pendingRequests = [];

            return true;

        } catch (error) {
            console.error('Auth token refresh failed:', error);
            this.clearAuth();
            
            // Reject pending requests
            this.pendingRequests.forEach(resolve => resolve(false));
            this.pendingRequests = [];
            
            return false;
        } finally {
            this.isRefreshing = false;
        }
    }

    saveAuth() {
        try {
            localStorage.setItem('api_auth', JSON.stringify({
                token: this.authToken,
                refreshToken: this.refreshToken,
                timestamp: Date.now()
            }));
        } catch (error) {
            console.warn('Failed to save auth tokens:', error);
        }
    }

    loadAuth() {
        try {
            const saved = localStorage.getItem('api_auth');
            if (saved) {
                const { token, refreshToken } = JSON.parse(saved);
                this.authToken = token;
                this.refreshToken = refreshToken;
            }
        } catch (error) {
            console.warn('Failed to load auth tokens:', error);
        }
    }

    // Caching
    shouldUseCache(config) {
        return this.config.enableCache && 
               config.method === 'GET' && 
               !config.headers['Cache-Control']?.includes('no-cache');
    }

    shouldCacheResponse(config, result) {
        return this.config.enableCache && 
               config.method === 'GET' && 
               result && 
               !result.error;
    }

    getCacheKey(config) {
        return `${config.method}_${config.url}_${JSON.stringify(config.params || {})}`;
    }

    getCachedResponse(config) {
        const key = this.getCacheKey(config);
        const cached = this.requestCache.get(key);
        
        if (cached && (Date.now() - cached.timestamp) < (config.cacheTime || 300000)) { // 5 min default
            return cached.data;
        }
        
        return null;
    }

    cacheResponse(config, data) {
        const key = this.getCacheKey(config);
        this.requestCache.set(key, {
            data,
            timestamp: Date.now()
        });
        
        // Limit cache size
        if (this.requestCache.size > 100) {
            const oldestKey = this.requestCache.keys().next().value;
            this.requestCache.delete(oldestKey);
        }
    }

    clearCache() {
        this.requestCache.clear();
    }

    // Utilities
    buildURL(path) {
        if (path.startsWith('http://') || path.startsWith('https://')) {
            return path;
        }
        
        const base = this.config.baseURL.replace(/\/$/, '');
        const cleanPath = path.startsWith('/') ? path : `/${path}`;
        
        return `${base}${cleanPath}`;
    }

    getDefaultHeaders() {
        return {
            'Accept': 'application/json',
            'User-Agent': 'AI-Search-Client/1.0'
        };
    }

    getCSRFToken() {
        // Try to get CSRF token from meta tag or cookie
        const metaToken = document.querySelector('meta[name="csrf-token"]');
        if (metaToken) {
            return metaToken.getAttribute('content');
        }
        
        // Check cookies
        const cookies = document.cookie.split(';');
        for (const cookie of cookies) {
            const [name, value] = cookie.trim().split('=');
            if (name === 'XSRF-TOKEN' || name === 'csrf_token') {
                return decodeURIComponent(value);
            }
        }
        
        return null;
    }

    shouldRetry(status, attempt) {
        // Don't retry client errors (4xx) except 408, 429
        if (status >= 400 && status < 500 && status !== 408 && status !== 429) {
            return false;
        }
        
        // Retry server errors (5xx) and specific client errors
        return attempt < this.config.retryAttempts;
    }

    shouldRetryError(error, attempt) {
        // Retry network errors
        if (error.name === 'NetworkError' || error.name === 'TypeError') {
            return attempt < this.config.retryAttempts;
        }
        
        return false;
    }

    handleError(error, context) {
        const apiError = new APIError(error.message, error, context);
        
        // Apply error interceptors
        this.applyErrorInterceptors(apiError, context);
        
        return apiError;
    }

    isFormData(data) {
        return data instanceof FormData;
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    generateRequestId() {
        return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    // Metrics
    recordRequestMetrics(config, duration, success) {
        if (!this.config.enableMetrics) return;
        
        const key = `${config.method}_${config.url}`;
        const existing = this.requestMetrics.get(key) || {
            count: 0,
            totalTime: 0,
            successCount: 0,
            errorCount: 0,
            averageTime: 0
        };
        
        existing.count++;
        existing.totalTime += duration;
        existing.averageTime = existing.totalTime / existing.count;
        
        if (success) {
            existing.successCount++;
        } else {
            existing.errorCount++;
        }
        
        this.requestMetrics.set(key, existing);
    }

    getMetrics() {
        return Object.fromEntries(this.requestMetrics);
    }

    clearMetrics() {
        this.requestMetrics.clear();
    }

    // Status
    getStatus() {
        return {
            isAuthenticated: !!this.authToken,
            cacheSize: this.requestCache.size,
            metricsCount: this.requestMetrics.size,
            isRefreshing: this.isRefreshing,
            pendingRequests: this.pendingRequests.length
        };
    }
}

// Custom error classes
class APIError extends Error {
    constructor(message, originalError = null, context = null) {
        super(message);
        this.name = 'APIError';
        this.originalError = originalError;
        this.context = context;
        this.timestamp = Date.now();
    }
}

class HTTPError extends APIError {
    constructor(message, status, response = null) {
        super(message);
        this.name = 'HTTPError';
        this.status = status;
        this.response = response;
    }
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { APIClient, APIError, HTTPError };
}

// Global access
window.APIClient = APIClient;
window.APIError = APIError;
window.HTTPError = HTTPError;