/**
 * Cache Manager Service
 * Advanced caching system with multiple storage backends and intelligent cache strategies
 */

class CacheManager {
    constructor(config = {}) {
        this.config = {
            defaultTTL: config.defaultTTL || 300000, // 5 minutes
            maxSize: config.maxSize || 100,
            enableLocalStorage: config.enableLocalStorage !== false,
            enableSessionStorage: config.enableSessionStorage !== false,
            enableIndexedDB: config.enableIndexedDB !== false,
            enableMemoryCache: config.enableMemoryCache !== false,
            compressionThreshold: config.compressionThreshold || 1024, // 1KB
            enableCompression: config.enableCompression !== false,
            enableEncryption: config.enableEncryption || false,
            encryptionKey: config.encryptionKey || null,
            storageQuotaWarning: config.storageQuotaWarning || 0.8, // 80%
            ...config
        };
        
        // Storage backends
        this.storages = new Map();
        this.memoryCache = new Map();
        this.cacheStats = new Map();
        
        // IndexedDB setup
        this.dbName = 'CacheManagerDB';
        this.dbVersion = 1;
        this.db = null;
        
        // Cache strategies
        this.strategies = {
            LRU: 'lru',           // Least Recently Used
            LFU: 'lfu',           // Least Frequently Used
            FIFO: 'fifo',         // First In, First Out
            TTL: 'ttl'            // Time To Live based
        };
        
        this.defaultStrategy = this.strategies.LRU;
        
        this.init();
    }

    async init() {
        try {
            console.log('Initializing Cache Manager...');
            
            // Initialize storage backends
            await this.initStorageBackends();
            
            // Setup periodic cleanup
            this.setupPeriodicCleanup();
            
            // Monitor storage quota
            this.setupStorageMonitoring();
            
            console.log('Cache Manager initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize Cache Manager:', error);
            throw error;
        }
    }

    async initStorageBackends() {
        // Memory storage (always available)
        if (this.config.enableMemoryCache) {
            this.storages.set('memory', {
                type: 'memory',
                available: true,
                quota: null,
                usage: 0
            });
        }

        // Local Storage
        if (this.config.enableLocalStorage && this.isStorageAvailable('localStorage')) {
            this.storages.set('localStorage', {
                type: 'localStorage',
                available: true,
                quota: await this.getStorageQuota('localStorage'),
                usage: await this.getStorageUsage('localStorage')
            });
        }

        // Session Storage
        if (this.config.enableSessionStorage && this.isStorageAvailable('sessionStorage')) {
            this.storages.set('sessionStorage', {
                type: 'sessionStorage',
                available: true,
                quota: await this.getStorageQuota('sessionStorage'),
                usage: await this.getStorageUsage('sessionStorage')
            });
        }

        // IndexedDB
        if (this.config.enableIndexedDB && this.isIndexedDBAvailable()) {
            try {
                await this.initIndexedDB();
                this.storages.set('indexedDB', {
                    type: 'indexedDB',
                    available: true,
                    quota: await this.getStorageQuota('indexedDB'),
                    usage: await this.getStorageUsage('indexedDB')
                });
            } catch (error) {
                console.warn('IndexedDB initialization failed:', error);
            }
        }

        console.log('Available storage backends:', Array.from(this.storages.keys()));
    }

    async initIndexedDB() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.dbVersion);
            
            request.onerror = () => {
                reject(new Error('Failed to open IndexedDB'));
            };
            
            request.onsuccess = (event) => {
                this.db = event.target.result;
                resolve();
            };
            
            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                
                // Create cache store
                if (!db.objectStoreNames.contains('cache')) {
                    const store = db.createObjectStore('cache', { keyPath: 'key' });
                    store.createIndex('expiry', 'expiry', { unique: false });
                    store.createIndex('lastAccessed', 'lastAccessed', { unique: false });
                    store.createIndex('frequency', 'frequency', { unique: false });
                }
            };
        });
    }

    // Core Cache Operations
    async set(key, value, options = {}) {
        try {
            const cacheEntry = this.createCacheEntry(key, value, options);
            const storage = this.selectStorage(cacheEntry, options.storage);
            
            await this.writeToStorage(storage, key, cacheEntry);
            
            // Update stats
            this.updateStats(key, 'set');
            
            console.log(`Cached: ${key} in ${storage}`);
            return true;
            
        } catch (error) {
            console.error(`Failed to cache ${key}:`, error);
            return false;
        }
    }

    async get(key, options = {}) {
        try {
            const storages = options.storage ? [options.storage] : this.getStoragePriority();
            
            for (const storage of storages) {
                if (!this.storages.has(storage)) continue;
                
                const entry = await this.readFromStorage(storage, key);
                if (entry) {
                    // Check if expired
                    if (this.isExpired(entry)) {
                        await this.delete(key, { storage });
                        continue;
                    }
                    
                    // Update access information
                    await this.updateAccessInfo(storage, key, entry);
                    
                    // Update stats
                    this.updateStats(key, 'hit');
                    
                    console.log(`Cache hit: ${key} from ${storage}`);
                    return entry.value;
                }
            }
            
            // Update stats
            this.updateStats(key, 'miss');
            
            console.log(`Cache miss: ${key}`);
            return null;
            
        } catch (error) {
            console.error(`Failed to get cached ${key}:`, error);
            return null;
        }
    }

    async delete(key, options = {}) {
        try {
            const storages = options.storage ? [options.storage] : Array.from(this.storages.keys());
            let deleted = false;
            
            for (const storage of storages) {
                if (!this.storages.has(storage)) continue;
                
                const success = await this.removeFromStorage(storage, key);
                if (success) {
                    deleted = true;
                }
            }
            
            // Update stats
            if (deleted) {
                this.updateStats(key, 'delete');
                console.log(`Deleted from cache: ${key}`);
            }
            
            return deleted;
            
        } catch (error) {
            console.error(`Failed to delete cached ${key}:`, error);
            return false;
        }
    }

    async has(key, options = {}) {
        try {
            const storages = options.storage ? [options.storage] : this.getStoragePriority();
            
            for (const storage of storages) {
                if (!this.storages.has(storage)) continue;
                
                const entry = await this.readFromStorage(storage, key);
                if (entry && !this.isExpired(entry)) {
                    return true;
                }
            }
            
            return false;
            
        } catch (error) {
            console.error(`Failed to check cached ${key}:`, error);
            return false;
        }
    }

    async clear(storage = null) {
        try {
            const storages = storage ? [storage] : Array.from(this.storages.keys());
            let cleared = 0;
            
            for (const storageType of storages) {
                if (!this.storages.has(storageType)) continue;
                
                const count = await this.clearStorage(storageType);
                cleared += count;
            }
            
            console.log(`Cleared ${cleared} cache entries`);
            return cleared;
            
        } catch (error) {
            console.error('Failed to clear cache:', error);
            return 0;
        }
    }

    // Storage Backend Operations
    async writeToStorage(storage, key, entry) {
        switch (storage) {
            case 'memory':
                return this.writeToMemory(key, entry);
            case 'localStorage':
                return this.writeToWebStorage('localStorage', key, entry);
            case 'sessionStorage':
                return this.writeToWebStorage('sessionStorage', key, entry);
            case 'indexedDB':
                return this.writeToIndexedDB(key, entry);
            default:
                throw new Error(`Unknown storage type: ${storage}`);
        }
    }

    async readFromStorage(storage, key) {
        switch (storage) {
            case 'memory':
                return this.readFromMemory(key);
            case 'localStorage':
                return this.readFromWebStorage('localStorage', key);
            case 'sessionStorage':
                return this.readFromWebStorage('sessionStorage', key);
            case 'indexedDB':
                return this.readFromIndexedDB(key);
            default:
                throw new Error(`Unknown storage type: ${storage}`);
        }
    }

    async removeFromStorage(storage, key) {
        switch (storage) {
            case 'memory':
                return this.removeFromMemory(key);
            case 'localStorage':
                return this.removeFromWebStorage('localStorage', key);
            case 'sessionStorage':
                return this.removeFromWebStorage('sessionStorage', key);
            case 'indexedDB':
                return this.removeFromIndexedDB(key);
            default:
                throw new Error(`Unknown storage type: ${storage}`);
        }
    }

    async clearStorage(storage) {
        switch (storage) {
            case 'memory':
                return this.clearMemory();
            case 'localStorage':
                return this.clearWebStorage('localStorage');
            case 'sessionStorage':
                return this.clearWebStorage('sessionStorage');
            case 'indexedDB':
                return this.clearIndexedDB();
            default:
                throw new Error(`Unknown storage type: ${storage}`);
        }
    }

    // Memory Storage Operations
    writeToMemory(key, entry) {
        this.memoryCache.set(key, entry);
        this.enforceMemoryLimit();
        return true;
    }

    readFromMemory(key) {
        return this.memoryCache.get(key) || null;
    }

    removeFromMemory(key) {
        return this.memoryCache.delete(key);
    }

    clearMemory() {
        const count = this.memoryCache.size;
        this.memoryCache.clear();
        return count;
    }

    enforceMemoryLimit() {
        if (this.memoryCache.size <= this.config.maxSize) return;
        
        const entries = Array.from(this.memoryCache.entries())
            .map(([key, entry]) => ({ key, entry }))
            .sort((a, b) => a.entry.lastAccessed - b.entry.lastAccessed);
        
        const toRemove = entries.slice(0, this.memoryCache.size - this.config.maxSize);
        toRemove.forEach(({ key }) => this.memoryCache.delete(key));
    }

    // Web Storage Operations (localStorage/sessionStorage)
    async writeToWebStorage(storageType, key, entry) {
        try {
            const storage = window[storageType];
            const serialized = await this.serializeEntry(entry);
            const cacheKey = this.getCacheKey(key);
            
            storage.setItem(cacheKey, serialized);
            return true;
            
        } catch (error) {
            if (error.name === 'QuotaExceededError') {
                // Try to free up space and retry
                await this.freeUpSpace(storageType);
                try {
                    const storage = window[storageType];
                    const serialized = await this.serializeEntry(entry);
                    const cacheKey = this.getCacheKey(key);
                    
                    storage.setItem(cacheKey, serialized);
                    return true;
                } catch (retryError) {
                    console.warn(`Storage quota exceeded for ${storageType}`);
                    return false;
                }
            }
            throw error;
        }
    }

    async readFromWebStorage(storageType, key) {
        try {
            const storage = window[storageType];
            const cacheKey = this.getCacheKey(key);
            const serialized = storage.getItem(cacheKey);
            
            if (!serialized) return null;
            
            return await this.deserializeEntry(serialized);
            
        } catch (error) {
            console.warn(`Failed to read from ${storageType}:`, error);
            return null;
        }
    }

    removeFromWebStorage(storageType, key) {
        try {
            const storage = window[storageType];
            const cacheKey = this.getCacheKey(key);
            
            storage.removeItem(cacheKey);
            return true;
            
        } catch (error) {
            console.warn(`Failed to remove from ${storageType}:`, error);
            return false;
        }
    }

    clearWebStorage(storageType) {
        try {
            const storage = window[storageType];
            const cacheKeys = [];
            const prefix = this.getCacheKey('');
            
            for (let i = 0; i < storage.length; i++) {
                const key = storage.key(i);
                if (key && key.startsWith(prefix)) {
                    cacheKeys.push(key);
                }
            }
            
            cacheKeys.forEach(key => storage.removeItem(key));
            return cacheKeys.length;
            
        } catch (error) {
            console.warn(`Failed to clear ${storageType}:`, error);
            return 0;
        }
    }

    // IndexedDB Operations
    async writeToIndexedDB(key, entry) {
        if (!this.db) throw new Error('IndexedDB not initialized');
        
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['cache'], 'readwrite');
            const store = transaction.objectStore('cache');
            
            const request = store.put({
                key,
                ...entry
            });
            
            request.onsuccess = () => resolve(true);
            request.onerror = () => reject(new Error('Failed to write to IndexedDB'));
        });
    }

    async readFromIndexedDB(key) {
        if (!this.db) return null;
        
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['cache'], 'readonly');
            const store = transaction.objectStore('cache');
            
            const request = store.get(key);
            
            request.onsuccess = (event) => {
                const result = event.target.result;
                resolve(result || null);
            };
            
            request.onerror = () => reject(new Error('Failed to read from IndexedDB'));
        });
    }

    async removeFromIndexedDB(key) {
        if (!this.db) return false;
        
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['cache'], 'readwrite');
            const store = transaction.objectStore('cache');
            
            const request = store.delete(key);
            
            request.onsuccess = () => resolve(true);
            request.onerror = () => reject(new Error('Failed to remove from IndexedDB'));
        });
    }

    async clearIndexedDB() {
        if (!this.db) return 0;
        
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['cache'], 'readwrite');
            const store = transaction.objectStore('cache');
            
            let count = 0;
            const countRequest = store.count();
            
            countRequest.onsuccess = () => {
                count = countRequest.result;
                
                const clearRequest = store.clear();
                clearRequest.onsuccess = () => resolve(count);
                clearRequest.onerror = () => reject(new Error('Failed to clear IndexedDB'));
            };
            
            countRequest.onerror = () => reject(new Error('Failed to count IndexedDB entries'));
        });
    }

    // Cache Entry Management
    createCacheEntry(key, value, options = {}) {
        const now = Date.now();
        const ttl = options.ttl || this.config.defaultTTL;
        
        return {
            key,
            value,
            created: now,
            lastAccessed: now,
            expiry: now + ttl,
            frequency: 1,
            size: this.calculateSize(value),
            compressed: false,
            encrypted: false,
            metadata: options.metadata || {}
        };
    }

    async updateAccessInfo(storage, key, entry) {
        entry.lastAccessed = Date.now();
        entry.frequency++;
        
        // Update in storage
        await this.writeToStorage(storage, key, entry);
    }

    isExpired(entry) {
        return Date.now() > entry.expiry;
    }

    // Serialization and Compression
    async serializeEntry(entry) {
        try {
            let serialized = JSON.stringify(entry);
            
            // Compress if enabled and size exceeds threshold
            if (this.config.enableCompression && serialized.length > this.config.compressionThreshold) {
                serialized = await this.compress(serialized);
                entry.compressed = true;
            }
            
            // Encrypt if enabled
            if (this.config.enableEncryption && this.config.encryptionKey) {
                serialized = await this.encrypt(serialized);
                entry.encrypted = true;
            }
            
            return serialized;
            
        } catch (error) {
            console.error('Failed to serialize entry:', error);
            throw error;
        }
    }

    async deserializeEntry(serialized) {
        try {
            let data = serialized;
            
            // Decrypt if needed
            if (this.config.enableEncryption && this.config.encryptionKey) {
                data = await this.decrypt(data);
            }
            
            // Decompress if needed
            const entry = JSON.parse(data);
            if (entry.compressed) {
                const decompressed = await this.decompress(data);
                return JSON.parse(decompressed);
            }
            
            return entry;
            
        } catch (error) {
            console.error('Failed to deserialize entry:', error);
            return null;
        }
    }

    // Placeholder compression methods (implement with actual compression library)
    async compress(data) {
        // Implement with LZ77, gzip, or similar
        return data; // Placeholder
    }

    async decompress(data) {
        // Implement decompression
        return data; // Placeholder
    }

    // Placeholder encryption methods (implement with Web Crypto API)
    async encrypt(data) {
        // Implement with AES or similar
        return data; // Placeholder
    }

    async decrypt(data) {
        // Implement decryption
        return data; // Placeholder
    }

    // Storage Selection and Management
    selectStorage(entry, preferredStorage = null) {
        if (preferredStorage && this.storages.has(preferredStorage)) {
            return preferredStorage;
        }
        
        // Select based on entry size and availability
        const size = entry.size;
        
        if (size < 1024 && this.storages.has('memory')) {
            return 'memory';
        }
        
        if (size < 10240 && this.storages.has('localStorage')) { // 10KB
            return 'localStorage';
        }
        
        if (this.storages.has('indexedDB')) {
            return 'indexedDB';
        }
        
        // Fallback to any available storage
        const available = Array.from(this.storages.keys());
        return available[0] || 'memory';
    }

    getStoragePriority() {
        // Priority order for reading
        return ['memory', 'localStorage', 'sessionStorage', 'indexedDB'].filter(storage => 
            this.storages.has(storage)
        );
    }

    async freeUpSpace(storage, targetBytes = null) {
        // Implement LRU/LFU eviction strategy
        const strategy = this.defaultStrategy;
        
        switch (strategy) {
            case this.strategies.LRU:
                await this.evictLRU(storage, targetBytes);
                break;
            case this.strategies.LFU:
                await this.evictLFU(storage, targetBytes);
                break;
            case this.strategies.TTL:
                await this.evictExpired(storage);
                break;
        }
    }

    async evictLRU(storage, targetBytes) {
        // Implement LRU eviction
        console.log(`Evicting LRU entries from ${storage}`);
    }

    async evictLFU(storage, targetBytes) {
        // Implement LFU eviction
        console.log(`Evicting LFU entries from ${storage}`);
    }

    async evictExpired(storage) {
        // Remove expired entries
        console.log(`Removing expired entries from ${storage}`);
    }

    // Utility Methods
    isStorageAvailable(type) {
        try {
            const storage = window[type];
            const testKey = '__cache_test__';
            storage.setItem(testKey, 'test');
            storage.removeItem(testKey);
            return true;
        } catch (error) {
            return false;
        }
    }

    isIndexedDBAvailable() {
        return !!window.indexedDB;
    }

    getCacheKey(key) {
        return `cache_${key}`;
    }

    calculateSize(value) {
        return new Blob([JSON.stringify(value)]).size;
    }

    async getStorageQuota(storage) {
        if ('storage' in navigator && 'estimate' in navigator.storage) {
            try {
                const estimate = await navigator.storage.estimate();
                return estimate.quota || null;
            } catch (error) {
                return null;
            }
        }
        return null;
    }

    async getStorageUsage(storage) {
        if ('storage' in navigator && 'estimate' in navigator.storage) {
            try {
                const estimate = await navigator.storage.estimate();
                return estimate.usage || 0;
            } catch (error) {
                return 0;
            }
        }
        return 0;
    }

    setupPeriodicCleanup() {
        setInterval(() => {
            this.cleanupExpired();
        }, 60000); // Every minute
    }

    async cleanupExpired() {
        for (const storage of this.storages.keys()) {
            await this.evictExpired(storage);
        }
    }

    setupStorageMonitoring() {
        setInterval(async () => {
            await this.checkStorageQuota();
        }, 300000); // Every 5 minutes
    }

    async checkStorageQuota() {
        for (const [storageType, info] of this.storages.entries()) {
            if (info.quota) {
                const usage = await this.getStorageUsage(storageType);
                const usageRatio = usage / info.quota;
                
                if (usageRatio > this.config.storageQuotaWarning) {
                    console.warn(`Storage quota warning for ${storageType}: ${Math.round(usageRatio * 100)}% used`);
                    await this.freeUpSpace(storageType);
                }
            }
        }
    }

    updateStats(key, operation) {
        const stats = this.cacheStats.get(key) || {
            hits: 0,
            misses: 0,
            sets: 0,
            deletes: 0
        };
        
        switch (operation) {
            case 'hit':
                stats.hits++;
                break;
            case 'miss':
                stats.misses++;
                break;
            case 'set':
                stats.sets++;
                break;
            case 'delete':
                stats.deletes++;
                break;
        }
        
        this.cacheStats.set(key, stats);
    }

    // Public API
    getStats() {
        const overallStats = {
            totalKeys: this.cacheStats.size,
            totalHits: 0,
            totalMisses: 0,
            totalSets: 0,
            totalDeletes: 0,
            hitRatio: 0,
            storages: Object.fromEntries(this.storages)
        };
        
        for (const stats of this.cacheStats.values()) {
            overallStats.totalHits += stats.hits;
            overallStats.totalMisses += stats.misses;
            overallStats.totalSets += stats.sets;
            overallStats.totalDeletes += stats.deletes;
        }
        
        const total = overallStats.totalHits + overallStats.totalMisses;
        overallStats.hitRatio = total > 0 ? overallStats.totalHits / total : 0;
        
        return overallStats;
    }

    getStatus() {
        return {
            initialized: this.storages.size > 0,
            availableStorages: Array.from(this.storages.keys()),
            memoryCache: {
                size: this.memoryCache.size,
                maxSize: this.config.maxSize
            },
            config: this.config
        };
    }
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CacheManager;
}

// Global access
window.CacheManager = CacheManager;