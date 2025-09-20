<?php
/**
 * 高度UIコンポーネント - インタラクティブUI要素
 * 動的コンポーネント・アニメーション・レスポンシブ対応
 */

/**
 * 動的チャートコンポーネント
 */
function renderDynamicChart($type, $data, $options = []) {
    $chartId = 'chart_' . uniqid();
    
    ob_start();
    ?>
    <div class="chart-container" id="<?= $chartId ?>Container">
        <canvas id="<?= $chartId ?>" class="dynamic-chart"></canvas>
        <div class="chart-controls">
            <button class="chart-control-btn" data-action="refresh">
                <i class="fas fa-sync-alt"></i>
            </button>
            <button class="chart-control-btn" data-action="export">
                <i class="fas fa-download"></i>
            </button>
            <button class="chart-control-btn" data-action="fullscreen">
                <i class="fas fa-expand"></i>
            </button>
        </div>
    </div>
    
    <script>
        // Chart.js 初期化（実際の実装では Chart.js ライブラリを使用）
        document.addEventListener('DOMContentLoaded', function() {
            const ctx = document.getElementById('<?= $chartId ?>').getContext('2d');
            const chart = new Chart(ctx, {
                type: '<?= $type ?>',
                data: <?= json_encode($data) ?>,
                options: {
                    responsive: true,
                    animation: {
                        duration: 1000,
                        easing: 'easeInOutQuart'
                    },
                    ...<?= json_encode($options) ?>
                }
            });
        });
    </script>
    <?php
    return ob_get_clean();
}

/**
 * プログレスバーコンポーネント
 */
function renderAdvancedProgressBar($id, $progress, $options = []) {
    $animated = $options['animated'] ?? true;
    $showPercentage = $options['showPercentage'] ?? true;
    $color = $options['color'] ?? 'primary';
    $size = $options['size'] ?? 'normal'; // small, normal, large
    
    ob_start();
    ?>
    <div class="progress-container progress-<?= $size ?>">
        <div class="progress-bar <?= $animated ? 'animated' : '' ?>" id="<?= $id ?>">
            <div class="progress-fill progress-<?= $color ?>" style="width: <?= $progress ?>%">
                <?php if ($showPercentage): ?>
                    <span class="progress-text"><?= $progress ?>%</span>
                <?php endif; ?>
            </div>
        </div>
        <?php if (isset($options['label'])): ?>
            <div class="progress-label"><?= htmlspecialchars($options['label']) ?></div>
        <?php endif; ?>
    </div>
    <?php
    return ob_get_clean();
}

/**
 * タブコンテナコンポーネント
 */
function renderTabContainer($tabs, $options = []) {
    $containerId = 'tabs_' . uniqid();
    $defaultTab = $options['defaultTab'] ?? array_keys($tabs)[0];
    
    ob_start();
    ?>
    <div class="tab-container" id="<?= $containerId ?>">
        <div class="tab-navigation">
            <?php foreach ($tabs as $tabId => $tab): ?>
                <button class="tab-nav-btn <?= $tabId === $defaultTab ? 'active' : '' ?>" 
                        data-tab="<?= $tabId ?>">
                    <?php if (isset($tab['icon'])): ?>
                        <i class="<?= $tab['icon'] ?>"></i>
                    <?php endif; ?>
                    <span><?= htmlspecialchars($tab['title']) ?></span>
                </button>
            <?php endforeach; ?>
        </div>
        
        <div class="tab-content-container">
            <?php foreach ($tabs as $tabId => $tab): ?>
                <div class="tab-content <?= $tabId === $defaultTab ? 'active' : '' ?>" 
                     data-tab="<?= $tabId ?>">
                    <?= $tab['content'] ?>
                </div>
            <?php endforeach; ?>
        </div>
    </div>
    
    <script>
        document.addEventListener('DOMContentLoaded', function() {
            initializeTabContainer('<?= $containerId ?>');
        });
    </script>
    <?php
    return ob_get_clean();
}

/**
 * 通知トーストコンポーネント
 */
function renderToastNotification($message, $type = 'info', $options = []) {
    $toastId = 'toast_' . uniqid();
    $duration = $options['duration'] ?? 5000;
    $closable = $options['closable'] ?? true;
    $position = $options['position'] ?? 'top-right';
    
    ob_start();
    ?>
    <div class="toast-notification toast-<?= $type ?> toast-<?= $position ?>" 
         id="<?= $toastId ?>" 
         data-duration="<?= $duration ?>">
        <div class="toast-icon">
            <?php
            $icons = [
                'success' => 'fas fa-check-circle',
                'error' => 'fas fa-exclamation-circle',
                'warning' => 'fas fa-exclamation-triangle',
                'info' => 'fas fa-info-circle'
            ];
            ?>
            <i class="<?= $icons[$type] ?? $icons['info'] ?>"></i>
        </div>
        
        <div class="toast-content">
            <div class="toast-message"><?= htmlspecialchars($message) ?></div>
            <?php if (isset($options['details'])): ?>
                <div class="toast-details"><?= htmlspecialchars($options['details']) ?></div>
            <?php endif; ?>
        </div>
        
        <?php if ($closable): ?>
            <button class="toast-close-btn">
                <i class="fas fa-times"></i>
            </button>
        <?php endif; ?>
        
        <div class="toast-progress-bar"></div>
    </div>
    
    <script>
        document.addEventListener('DOMContentLoaded', function() {
            showToast('<?= $toastId ?>');
        });
    </script>
    <?php
    return ob_get_clean();
}

/**
 * ドロップダウンメニューコンポーネント
 */
function renderDropdownMenu($items, $options = []) {
    $dropdownId = 'dropdown_' . uniqid();
    $trigger = $options['trigger'] ?? 'click';
    $position = $options['position'] ?? 'bottom-left';
    
    ob_start();
    ?>
    <div class="dropdown-container" id="<?= $dropdownId ?>">
        <button class="dropdown-trigger" data-trigger="<?= $trigger ?>">
            <?php if (isset($options['icon'])): ?>
                <i class="<?= $options['icon'] ?>"></i>
            <?php endif; ?>
            <span><?= htmlspecialchars($options['title'] ?? 'メニュー') ?></span>
            <i class="fas fa-chevron-down dropdown-arrow"></i>
        </button>
        
        <div class="dropdown-menu dropdown-<?= $position ?>">
            <?php foreach ($items as $item): ?>
                <?php if ($item['type'] === 'divider'): ?>
                    <div class="dropdown-divider"></div>
                <?php else: ?>
                    <a href="<?= $item['href'] ?? '#' ?>" 
                       class="dropdown-item <?= $item['class'] ?? '' ?>"
                       <?= isset($item['onclick']) ? 'onclick="' . htmlspecialchars($item['onclick']) . '"' : '' ?>>
                        <?php if (isset($item['icon'])): ?>
                            <i class="<?= $item['icon'] ?>"></i>
                        <?php endif; ?>
                        <span><?= htmlspecialchars($item['title']) ?></span>
                        <?php if (isset($item['shortcut'])): ?>
                            <span class="dropdown-shortcut"><?= htmlspecialchars($item['shortcut']) ?></span>
                        <?php endif; ?>
                    </a>
                <?php endif; ?>
            <?php endforeach; ?>
        </div>
    </div>
    
    <script>
        document.addEventListener('DOMContentLoaded', function() {
            initializeDropdown('<?= $dropdownId ?>');
        });
    </script>
    <?php
    return ob_get_clean();
}

/**
 * カードコンポーネント
 */
function renderInfoCard($data, $options = []) {
    $cardId = 'card_' . uniqid();
    $cardType = $options['type'] ?? 'default';
    $interactive = $options['interactive'] ?? false;
    
    ob_start();
    ?>
    <div class="info-card card-<?= $cardType ?> <?= $interactive ? 'interactive' : '' ?>" 
         id="<?= $cardId ?>">
        <?php if (isset($data['image'])): ?>
            <div class="card-image">
                <img src="<?= htmlspecialchars($data['image']) ?>" 
                     alt="<?= htmlspecialchars($data['imageAlt'] ?? '') ?>">
            </div>
        <?php endif; ?>
        
        <div class="card-header">
            <?php if (isset($data['icon'])): ?>
                <i class="card-icon <?= $data['icon'] ?>"></i>
            <?php endif; ?>
            <h3 class="card-title"><?= htmlspecialchars($data['title']) ?></h3>
            <?php if (isset($data['badge'])): ?>
                <span class="card-badge"><?= htmlspecialchars($data['badge']) ?></span>
            <?php endif; ?>
        </div>
        
        <?php if (isset($data['content'])): ?>
            <div class="card-content">
                <?= $data['content'] ?>
            </div>
        <?php endif; ?>
        
        <?php if (isset($data['stats'])): ?>
            <div class="card-stats">
                <?php foreach ($data['stats'] as $stat): ?>
                    <div class="stat-item">
                        <span class="stat-value"><?= htmlspecialchars($stat['value']) ?></span>
                        <span class="stat-label"><?= htmlspecialchars($stat['label']) ?></span>
                    </div>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
        
        <?php if (isset($data['actions'])): ?>
            <div class="card-actions">
                <?php foreach ($data['actions'] as $action): ?>
                    <button class="card-action-btn <?= $action['class'] ?? '' ?>"
                            <?= isset($action['onclick']) ? 'onclick="' . htmlspecialchars($action['onclick']) . '"' : '' ?>>
                        <?php if (isset($action['icon'])): ?>
                            <i class="<?= $action['icon'] ?>"></i>
                        <?php endif; ?>
                        <span><?= htmlspecialchars($action['title']) ?></span>
                    </button>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
    </div>
    <?php
    return ob_get_clean();
}

/**
 * スライダーコンポーネント
 */
function renderSlider($id, $options = []) {
    $min = $options['min'] ?? 0;
    $max = $options['max'] ?? 100;
    $value = $options['value'] ?? 50;
    $step = $options['step'] ?? 1;
    $showValue = $options['showValue'] ?? true;
    
    ob_start();
    ?>
    <div class="slider-container">
        <?php if (isset($options['label'])): ?>
            <label class="slider-label"><?= htmlspecialchars($options['label']) ?></label>
        <?php endif; ?>
        
        <div class="slider-wrapper">
            <input type="range" 
                   id="<?= $id ?>" 
                   class="slider-input"
                   min="<?= $min ?>" 
                   max="<?= $max ?>" 
                   value="<?= $value ?>" 
                   step="<?= $step ?>">
            
            <?php if ($showValue): ?>
                <span class="slider-value" id="<?= $id ?>Value"><?= $value ?></span>
            <?php endif; ?>
        </div>
        
        <?php if (isset($options['description'])): ?>
            <div class="slider-description"><?= htmlspecialchars($options['description']) ?></div>
        <?php endif; ?>
    </div>
    
    <script>
        document.addEventListener('DOMContentLoaded', function() {
            initializeSlider('<?= $id ?>');
        });
    </script>
    <?php
    return ob_get_clean();
}

/**
 * アコーディオンコンポーネント
 */
function renderAccordion($items, $options = []) {
    $accordionId = 'accordion_' . uniqid();
    $allowMultiple = $options['allowMultiple'] ?? false;
    
    ob_start();
    ?>
    <div class="accordion-container" 
         id="<?= $accordionId ?>" 
         data-allow-multiple="<?= $allowMultiple ? 'true' : 'false' ?>">
        <?php foreach ($items as $index => $item): ?>
            <div class="accordion-item">
                <button class="accordion-header" 
                        data-target="<?= $accordionId ?>_panel_<?= $index ?>">
                    <?php if (isset($item['icon'])): ?>
                        <i class="<?= $item['icon'] ?>"></i>
                    <?php endif; ?>
                    <span class="accordion-title"><?= htmlspecialchars($item['title']) ?></span>
                    <i class="fas fa-chevron-down accordion-toggle"></i>
                </button>
                
                <div class="accordion-panel" 
                     id="<?= $accordionId ?>_panel_<?= $index ?>">
                    <div class="accordion-content">
                        <?= $item['content'] ?>
                    </div>
                </div>
            </div>
        <?php endforeach; ?>
    </div>
    
    <script>
        document.addEventListener('DOMContentLoaded', function() {
            initializeAccordion('<?= $accordionId ?>');
        });
    </script>
    <?php
    return ob_get_clean();
}

/**
 * ダッシュボードウィジェット
 */
function renderDashboardWidget($type, $data, $options = []) {
    $widgetId = 'widget_' . uniqid();
    $size = $options['size'] ?? 'medium'; // small, medium, large
    
    ob_start();
    ?>
    <div class="dashboard-widget widget-<?= $type ?> widget-size-<?= $size ?>" 
         id="<?= $widgetId ?>">
        <div class="widget-header">
            <h4 class="widget-title">
                <?php if (isset($data['icon'])): ?>
                    <i class="<?= $data['icon'] ?>"></i>
                <?php endif; ?>
                <?= htmlspecialchars($data['title']) ?>
            </h4>
            
            <div class="widget-actions">
                <button class="widget-action-btn" data-action="refresh" title="更新">
                    <i class="fas fa-sync-alt"></i>
                </button>
                <button class="widget-action-btn" data-action="settings" title="設定">
                    <i class="fas fa-cog"></i>
                </button>
                <button class="widget-action-btn" data-action="fullscreen" title="全画面">
                    <i class="fas fa-expand"></i>
                </button>
            </div>
        </div>
        
        <div class="widget-content">
            <?php
            switch ($type) {
                case 'metric':
                    ?>
                    <div class="metric-display">
                        <span class="metric-value"><?= htmlspecialchars($data['value']) ?></span>
                        <span class="metric-unit"><?= htmlspecialchars($data['unit'] ?? '') ?></span>
                        <?php if (isset($data['trend'])): ?>
                            <span class="metric-trend trend-<?= $data['trend'] > 0 ? 'up' : 'down' ?>">
                                <i class="fas fa-arrow-<?= $data['trend'] > 0 ? 'up' : 'down' ?>"></i>
                                <?= abs($data['trend']) ?>%
                            </span>
                        <?php endif; ?>
                    </div>
                    <?php
                    break;
                    
                case 'list':
                    ?>
                    <div class="widget-list">
                        <?php foreach ($data['items'] as $item): ?>
                            <div class="list-item">
                                <?php if (isset($item['icon'])): ?>
                                    <i class="<?= $item['icon'] ?>"></i>
                                <?php endif; ?>
                                <span class="item-text"><?= htmlspecialchars($item['text']) ?></span>
                                <?php if (isset($item['value'])): ?>
                                    <span class="item-value"><?= htmlspecialchars($item['value']) ?></span>
                                <?php endif; ?>
                            </div>
                        <?php endforeach; ?>
                    </div>
                    <?php
                    break;
                    
                case 'chart':
                    echo renderDynamicChart($data['chartType'], $data['chartData'], $data['chartOptions'] ?? []);
                    break;
                    
                default:
                    echo $data['content'] ?? '';
            }
            ?>
        </div>
        
        <?php if (isset($data['footer'])): ?>
            <div class="widget-footer">
                <?= $data['footer'] ?>
            </div>
        <?php endif; ?>
    </div>
    <?php
    return ob_get_clean();
}

/**
 * 検索フィルターコンポーネント
 */
function renderSearchFilters($filters, $options = []) {
    $filterId = 'filters_' . uniqid();
    
    ob_start();
    ?>
    <div class="search-filters" id="<?= $filterId ?>">
        <div class="filters-header">
            <h4><i class="fas fa-filter"></i> 検索フィルター</h4>
            <button class="filters-reset-btn">
                <i class="fas fa-undo"></i> リセット
            </button>
        </div>
        
        <div class="filters-content">
            <?php foreach ($filters as $filter): ?>
                <div class="filter-group">
                    <label class="filter-label"><?= htmlspecialchars($filter['label']) ?></label>
                    
                    <?php
                    switch ($filter['type']) {
                        case 'select':
                            ?>
                            <select class="filter-select" name="<?= $filter['name'] ?>">
                                <?php foreach ($filter['options'] as $value => $label): ?>
                                    <option value="<?= $value ?>"><?= htmlspecialchars($label) ?></option>
                                <?php endforeach; ?>
                            </select>
                            <?php
                            break;
                            
                        case 'range':
                            ?>
                            <div class="filter-range">
                                <input type="number" class="range-input" name="<?= $filter['name'] ?>_min" 
                                       placeholder="最小値" min="<?= $filter['min'] ?>" max="<?= $filter['max'] ?>">
                                <span class="range-separator">〜</span>
                                <input type="number" class="range-input" name="<?= $filter['name'] ?>_max" 
                                       placeholder="最大値" min="<?= $filter['min'] ?>" max="<?= $filter['max'] ?>">
                            </div>
                            <?php
                            break;
                            
                        case 'checkbox':
                            ?>
                            <div class="filter-checkboxes">
                                <?php foreach ($filter['options'] as $value => $label): ?>
                                    <label class="checkbox-label">
                                        <input type="checkbox" name="<?= $filter['name'] ?>[]" value="<?= $value ?>">
                                        <span class="checkbox-text"><?= htmlspecialchars($label) ?></span>
                                    </label>
                                <?php endforeach; ?>
                            </div>
                            <?php
                            break;
                    }
                    ?>
                </div>
            <?php endforeach; ?>
        </div>
        
        <div class="filters-actions">
            <button class="filter-apply-btn">
                <i class="fas fa-check"></i> 適用
            </button>
        </div>
    </div>
    
    <script>
        document.addEventListener('DOMContentLoaded', function() {
            initializeSearchFilters('<?= $filterId ?>');
        });
    </script>
    <?php
    return ob_get_clean();
}
?>