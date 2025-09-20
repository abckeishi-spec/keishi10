/**
 * ユーティリティ関数 - 共通機能・ヘルパー関数
 * DOM操作・文字列処理・日付・パフォーマンス・バリデーション
 */

export const Utils = {
    
    /**
     * DOM操作ユーティリティ
     */
    dom: {
        /**
         * 要素をセレクタで選択
         */
        $(selector, context = document) {
            return context.querySelector(selector);
        },

        /**
         * 複数要素をセレクタで選択
         */
        $$(selector, context = document) {
            return Array.from(context.querySelectorAll(selector));
        },

        /**
         * 要素作成
         */
        createElement(tag, attributes = {}, content = '') {
            const element = document.createElement(tag);
            
            Object.entries(attributes).forEach(([key, value]) => {
                if (key === 'className' || key === 'class') {
                    element.className = value;
                } else if (key === 'innerHTML') {
                    element.innerHTML = value;
                } else if (key === 'textContent') {
                    element.textContent = value;
                } else if (key.startsWith('data-')) {
                    element.setAttribute(key, value);
                } else {
                    element[key] = value;
                }
            });
            
            if (content) {
                if (typeof content === 'string') {
                    element.textContent = content;
                } else if (content instanceof Node) {
                    element.appendChild(content);
                }
            }
            
            return element;
        },

        /**
         * クラス操作
         */
        addClass(element, className) {
            if (element) element.classList.add(className);
        },

        removeClass(element, className) {
            if (element) element.classList.remove(className);
        },

        toggleClass(element, className) {
            if (element) return element.classList.toggle(className);
        },

        hasClass(element, className) {
            return element ? element.classList.contains(className) : false;
        },

        /**
         * 要素の表示/非表示
         */
        show(element, display = 'block') {
            if (element) element.style.display = display;
        },

        hide(element) {
            if (element) element.style.display = 'none';
        },

        toggle(element, display = 'block') {
            if (element) {
                element.style.display = element.style.display === 'none' ? display : 'none';
            }
        },

        /**
         * 要素の位置・サイズ
         */
        getOffset(element) {
            const rect = element.getBoundingClientRect();
            return {
                top: rect.top + window.pageYOffset,
                left: rect.left + window.pageXOffset,
                width: rect.width,
                height: rect.height
            };
        },

        /**
         * スムーススクロール
         */
        scrollTo(element, options = {}) {
            if (typeof element === 'string') {
                element = this.$(element);
            }
            
            if (element) {
                element.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                    inline: 'nearest',
                    ...options
                });
            }
        },

        /**
         * 要素が表示領域内にあるかチェック
         */
        isInViewport(element, threshold = 0) {
            const rect = element.getBoundingClientRect();
            const windowHeight = window.innerHeight || document.documentElement.clientHeight;
            const windowWidth = window.innerWidth || document.documentElement.clientWidth;
            
            return (
                rect.top >= -threshold &&
                rect.left >= -threshold &&
                rect.bottom <= windowHeight + threshold &&
                rect.right <= windowWidth + threshold
            );
        },

        /**
         * 要素のアニメーション
         */
        animate(element, keyframes, options = {}) {
            if (element && element.animate) {
                return element.animate(keyframes, {
                    duration: 300,
                    easing: 'ease-in-out',
                    fill: 'both',
                    ...options
                });
            }
        },

        /**
         * フェードイン
         */
        fadeIn(element, duration = 300) {
            if (element) {
                element.style.opacity = '0';
                element.style.display = 'block';
                
                return this.animate(element, [
                    { opacity: 0 },
                    { opacity: 1 }
                ], { duration });
            }
        },

        /**
         * フェードアウト
         */
        fadeOut(element, duration = 300) {
            if (element) {
                return this.animate(element, [
                    { opacity: 1 },
                    { opacity: 0 }
                ], { duration }).then(() => {
                    element.style.display = 'none';
                });
            }
        }
    },

    /**
     * 文字列ユーティリティ
     */
    string: {
        /**
         * HTMLエスケープ
         */
        escapeHtml(text) {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        },

        /**
         * HTMLアンエスケープ
         */
        unescapeHtml(html) {
            const div = document.createElement('div');
            div.innerHTML = html;
            return div.textContent || div.innerText || '';
        },

        /**
         * 文字列の切り詰め
         */
        truncate(str, length, suffix = '...') {
            if (str.length <= length) return str;
            return str.substring(0, length) + suffix;
        },

        /**
         * キャメルケースに変換
         */
        toCamelCase(str) {
            return str.replace(/-([a-z])/g, (match, letter) => letter.toUpperCase());
        },

        /**
         * ケバブケースに変換
         */
        toKebabCase(str) {
            return str.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
        },

        /**
         * 最初の文字を大文字に
         */
        capitalize(str) {
            return str.charAt(0).toUpperCase() + str.slice(1);
        },

        /**
         * ランダム文字列生成
         */
        random(length = 8, chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789') {
            let result = '';
            for (let i = 0; i < length; i++) {
                result += chars.charAt(Math.floor(Math.random() * chars.length));
            }
            return result;
        },

        /**
         * UUID生成
         */
        uuid() {
            return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
                const r = Math.random() * 16 | 0;
                const v = c === 'x' ? r : (r & 0x3 | 0x8);
                return v.toString(16);
            });
        },

        /**
         * 日本語文字数カウント
         */
        countChars(str) {
            // 日本語文字（ひらがな・カタカナ・漢字）を2文字として計算
            const japanese = str.match(/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/g) || [];
            const other = str.replace(/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/g, '');
            return japanese.length * 2 + other.length;
        }
    },

    /**
     * 日付・時間ユーティリティ
     */
    date: {
        /**
         * 日付フォーマット
         */
        format(date, format = 'YYYY-MM-DD HH:mm:ss') {
            const d = new Date(date);
            
            const formatMap = {
                'YYYY': d.getFullYear(),
                'MM': String(d.getMonth() + 1).padStart(2, '0'),
                'DD': String(d.getDate()).padStart(2, '0'),
                'HH': String(d.getHours()).padStart(2, '0'),
                'mm': String(d.getMinutes()).padStart(2, '0'),
                'ss': String(d.getSeconds()).padStart(2, '0')
            };
            
            return format.replace(/YYYY|MM|DD|HH|mm|ss/g, match => formatMap[match]);
        },

        /**
         * 相対時間表示
         */
        timeAgo(date) {
            const now = new Date();
            const diff = now - new Date(date);
            const seconds = Math.floor(diff / 1000);
            const minutes = Math.floor(seconds / 60);
            const hours = Math.floor(minutes / 60);
            const days = Math.floor(hours / 24);
            
            if (days > 0) return `${days}日前`;
            if (hours > 0) return `${hours}時間前`;
            if (minutes > 0) return `${minutes}分前`;
            return `${seconds}秒前`;
        },

        /**
         * 日付の妥当性チェック
         */
        isValid(date) {
            const d = new Date(date);
            return d instanceof Date && !isNaN(d);
        },

        /**
         * 日付の加算
         */
        add(date, amount, unit) {
            const d = new Date(date);
            
            switch (unit) {
                case 'seconds':
                    d.setSeconds(d.getSeconds() + amount);
                    break;
                case 'minutes':
                    d.setMinutes(d.getMinutes() + amount);
                    break;
                case 'hours':
                    d.setHours(d.getHours() + amount);
                    break;
                case 'days':
                    d.setDate(d.getDate() + amount);
                    break;
                case 'months':
                    d.setMonth(d.getMonth() + amount);
                    break;
                case 'years':
                    d.setFullYear(d.getFullYear() + amount);
                    break;
            }
            
            return d;
        }
    },

    /**
     * パフォーマンスユーティリティ
     */
    performance: {
        /**
         * デバウンス
         */
        debounce(func, wait, immediate = false) {
            let timeout;
            return function executedFunction(...args) {
                const later = () => {
                    timeout = null;
                    if (!immediate) func.apply(this, args);
                };
                const callNow = immediate && !timeout;
                clearTimeout(timeout);
                timeout = setTimeout(later, wait);
                if (callNow) func.apply(this, args);
            };
        },

        /**
         * スロットル
         */
        throttle(func, limit) {
            let inThrottle;
            return function executedFunction(...args) {
                if (!inThrottle) {
                    func.apply(this, args);
                    inThrottle = true;
                    setTimeout(() => inThrottle = false, limit);
                }
            };
        },

        /**
         * 遅延実行
         */
        delay(ms) {
            return new Promise(resolve => setTimeout(resolve, ms));
        },

        /**
         * アニメーションフレームでの実行
         */
        nextFrame(callback) {
            return new Promise(resolve => {
                requestAnimationFrame(() => {
                    if (callback) callback();
                    resolve();
                });
            });
        },

        /**
         * アイドル時実行
         */
        whenIdle(callback, timeout = 5000) {
            if (window.requestIdleCallback) {
                return window.requestIdleCallback(callback, { timeout });
            } else {
                return setTimeout(callback, 1);
            }
        },

        /**
         * パフォーマンス測定
         */
        measure(name, fn) {
            const start = performance.now();
            const result = fn();
            const end = performance.now();
            
            console.log(`${name}: ${(end - start).toFixed(2)}ms`);
            return result;
        },

        /**
         * メモリ使用量取得
         */
        getMemoryUsage() {
            if (performance.memory) {
                return {
                    used: Math.round(performance.memory.usedJSHeapSize / 1048576 * 100) / 100,
                    total: Math.round(performance.memory.totalJSHeapSize / 1048576 * 100) / 100,
                    limit: Math.round(performance.memory.jsHeapSizeLimit / 1048576 * 100) / 100
                };
            }
            return null;
        }
    },

    /**
     * バリデーションユーティリティ
     */
    validation: {
        /**
         * メールアドレス検証
         */
        isEmail(email) {
            const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            return regex.test(email);
        },

        /**
         * URL検証
         */
        isURL(url) {
            try {
                new URL(url);
                return true;
            } catch {
                return false;
            }
        },

        /**
         * 日本語電話番号検証
         */
        isJapanesePhone(phone) {
            const regex = /^(\+81|0)\d{1,4}-?\d{1,4}-?\d{4}$/;
            return regex.test(phone.replace(/\s/g, ''));
        },

        /**
         * 日本語郵便番号検証
         */
        isJapanesePostalCode(postal) {
            const regex = /^\d{3}-?\d{4}$/;
            return regex.test(postal);
        },

        /**
         * 空文字・null・undefined チェック
         */
        isEmpty(value) {
            return value == null || value === '' || (Array.isArray(value) && value.length === 0);
        },

        /**
         * 数値範囲チェック
         */
        isInRange(value, min, max) {
            return value >= min && value <= max;
        },

        /**
         * 文字数チェック
         */
        isLengthValid(str, min, max) {
            const length = str.length;
            return length >= min && length <= max;
        }
    },

    /**
     * データ操作ユーティリティ
     */
    data: {
        /**
         * 深いコピー
         */
        deepClone(obj) {
            if (obj === null || typeof obj !== 'object') return obj;
            if (obj instanceof Date) return new Date(obj.getTime());
            if (obj instanceof Array) return obj.map(item => this.deepClone(item));
            if (typeof obj === 'object') {
                const cloned = {};
                Object.keys(obj).forEach(key => {
                    cloned[key] = this.deepClone(obj[key]);
                });
                return cloned;
            }
        },

        /**
         * オブジェクトマージ
         */
        deepMerge(target, ...sources) {
            if (!sources.length) return target;
            const source = sources.shift();
            
            if (this.isObject(target) && this.isObject(source)) {
                for (const key in source) {
                    if (this.isObject(source[key])) {
                        if (!target[key]) Object.assign(target, { [key]: {} });
                        this.deepMerge(target[key], source[key]);
                    } else {
                        Object.assign(target, { [key]: source[key] });
                    }
                }
            }
            
            return this.deepMerge(target, ...sources);
        },

        /**
         * オブジェクト判定
         */
        isObject(item) {
            return item && typeof item === 'object' && !Array.isArray(item);
        },

        /**
         * 配列からユニークな値を抽出
         */
        unique(array) {
            return [...new Set(array)];
        },

        /**
         * 配列をグループ化
         */
        groupBy(array, key) {
            return array.reduce((groups, item) => {
                const group = typeof key === 'function' ? key(item) : item[key];
                groups[group] = groups[group] || [];
                groups[group].push(item);
                return groups;
            }, {});
        },

        /**
         * 配列をソート
         */
        sortBy(array, key, order = 'asc') {
            return [...array].sort((a, b) => {
                const aVal = typeof key === 'function' ? key(a) : a[key];
                const bVal = typeof key === 'function' ? key(b) : b[key];
                
                if (aVal < bVal) return order === 'asc' ? -1 : 1;
                if (aVal > bVal) return order === 'asc' ? 1 : -1;
                return 0;
            });
        }
    },

    /**
     * ストレージユーティリティ
     */
    storage: {
        /**
         * ローカルストレージ設定（有効期限付き）
         */
        set(key, value, ttl = null) {
            try {
                const data = {
                    value,
                    timestamp: Date.now(),
                    ttl
                };
                localStorage.setItem(key, JSON.stringify(data));
                return true;
            } catch (error) {
                console.error('Storage set error:', error);
                return false;
            }
        },

        /**
         * ローカルストレージ取得
         */
        get(key, defaultValue = null) {
            try {
                const item = localStorage.getItem(key);
                if (!item) return defaultValue;
                
                const data = JSON.parse(item);
                
                // TTLチェック
                if (data.ttl && Date.now() > data.timestamp + data.ttl) {
                    this.remove(key);
                    return defaultValue;
                }
                
                return data.value;
            } catch (error) {
                console.error('Storage get error:', error);
                return defaultValue;
            }
        },

        /**
         * ローカルストレージ削除
         */
        remove(key) {
            try {
                localStorage.removeItem(key);
                return true;
            } catch (error) {
                console.error('Storage remove error:', error);
                return false;
            }
        },

        /**
         * ローカルストレージクリア
         */
        clear() {
            try {
                localStorage.clear();
                return true;
            } catch (error) {
                console.error('Storage clear error:', error);
                return false;
            }
        }
    },

    /**
     * その他ユーティリティ
     */
    misc: {
        /**
         * ランダム数値生成
         */
        random(min = 0, max = 1) {
            return Math.random() * (max - min) + min;
        },

        /**
         * ランダム整数生成
         */
        randomInt(min, max) {
            return Math.floor(Math.random() * (max - min + 1)) + min;
        },

        /**
         * 配列からランダム選択
         */
        randomChoice(array) {
            return array[Math.floor(Math.random() * array.length)];
        },

        /**
         * 数値のフォーマット
         */
        formatNumber(number, locale = 'ja-JP') {
            return new Intl.NumberFormat(locale).format(number);
        },

        /**
         * ファイルサイズフォーマット
         */
        formatFileSize(bytes) {
            const units = ['B', 'KB', 'MB', 'GB', 'TB'];
            let size = bytes;
            let unitIndex = 0;
            
            while (size >= 1024 && unitIndex < units.length - 1) {
                size /= 1024;
                unitIndex++;
            }
            
            return `${size.toFixed(1)} ${units[unitIndex]}`;
        },

        /**
         * カラーコード生成
         */
        randomColor() {
            return '#' + Math.floor(Math.random() * 16777215).toString(16);
        },

        /**
         * デバイス判定
         */
        getDevice() {
            const userAgent = navigator.userAgent;
            
            return {
                isMobile: /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent),
                isTablet: /iPad|Android(?!.*Mobile)/i.test(userAgent),
                isDesktop: !/Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent),
                isIOS: /iPad|iPhone|iPod/.test(userAgent),
                isAndroid: /Android/.test(userAgent),
                isChrome: /Chrome/.test(userAgent),
                isFirefox: /Firefox/.test(userAgent),
                isSafari: /Safari/.test(userAgent) && !/Chrome/.test(userAgent)
            };
        }
    }
};

export default Utils;