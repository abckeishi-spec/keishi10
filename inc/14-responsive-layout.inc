<?php
/**
 * レスポンシブレイアウトシステム - 適応型UI構築
 * デバイス別最適化・フレックスグリッド・動的コンテナ
 */

/**
 * レスポンシブグリッドシステム
 */
function renderResponsiveGrid($items, $options = []) {
    $gridId = 'grid_' . uniqid();
    $columns = $options['columns'] ?? [
        'xs' => 1, // スマートフォン
        'sm' => 2, // タブレット縦
        'md' => 3, // タブレット横・小型PC
        'lg' => 4, // デスクトップ
        'xl' => 5  // 大型ディスプレイ
    ];
    $gap = $options['gap'] ?? '1rem';
    
    ob_start();
    ?>
    <div class="responsive-grid" 
         id="<?= $gridId ?>"
         data-columns-xs="<?= $columns['xs'] ?>"
         data-columns-sm="<?= $columns['sm'] ?>"
         data-columns-md="<?= $columns['md'] ?>"
         data-columns-lg="<?= $columns['lg'] ?>"
         data-columns-xl="<?= $columns['xl'] ?>"
         style="--grid-gap: <?= $gap ?>;">
        
        <?php foreach ($items as $index => $item): ?>
            <div class="grid-item" 
                 data-index="<?= $index ?>"
                 <?= isset($item['span']) ? 'data-span="' . $item['span'] . '"' : '' ?>
                 <?= isset($item['offset']) ? 'data-offset="' . $item['offset'] . '"' : '' ?>>
                <?= $item['content'] ?>
            </div>
        <?php endforeach; ?>
    </div>
    
    <style>
        .responsive-grid {
            display: grid;
            gap: var(--grid-gap);
            width: 100%;
        }
        
        /* スマートフォン (xs) */
        @media (max-width: 575px) {
            .responsive-grid {
                grid-template-columns: repeat(<?= $columns['xs'] ?>, 1fr);
            }
        }
        
        /* タブレット縦 (sm) */
        @media (min-width: 576px) and (max-width: 767px) {
            .responsive-grid {
                grid-template-columns: repeat(<?= $columns['sm'] ?>, 1fr);
            }
        }
        
        /* タブレット横・小型PC (md) */
        @media (min-width: 768px) and (max-width: 991px) {
            .responsive-grid {
                grid-template-columns: repeat(<?= $columns['md'] ?>, 1fr);
            }
        }
        
        /* デスクトップ (lg) */
        @media (min-width: 992px) and (max-width: 1199px) {
            .responsive-grid {
                grid-template-columns: repeat(<?= $columns['lg'] ?>, 1fr);
            }
        }
        
        /* 大型ディスプレイ (xl) */
        @media (min-width: 1200px) {
            .responsive-grid {
                grid-template-columns: repeat(<?= $columns['xl'] ?>, 1fr);
            }
        }
    </style>
    
    <script>
        document.addEventListener('DOMContentLoaded', function() {
            initializeResponsiveGrid('<?= $gridId ?>');
        });
    </script>
    <?php
    return ob_get_clean();
}

/**
 * 適応型ナビゲーション
 */
function renderAdaptiveNavigation($items, $options = []) {
    $navId = 'nav_' . uniqid();
    $breakpoint = $options['breakpoint'] ?? 768;
    $style = $options['style'] ?? 'horizontal'; // horizontal, vertical, hamburger
    
    ob_start();
    ?>
    <nav class="adaptive-navigation" 
         id="<?= $navId ?>"
         data-breakpoint="<?= $breakpoint ?>"
         data-style="<?= $style ?>">
        
        <!-- デスクトップナビゲーション -->
        <div class="nav-desktop">
            <ul class="nav-list nav-horizontal">
                <?php foreach ($items as $item): ?>
                    <li class="nav-item <?= $item['class'] ?? '' ?>">
                        <a href="<?= $item['href'] ?? '#' ?>" class="nav-link">
                            <?php if (isset($item['icon'])): ?>
                                <i class="<?= $item['icon'] ?>"></i>
                            <?php endif; ?>
                            <span class="nav-text"><?= htmlspecialchars($item['title']) ?></span>
                        </a>
                        
                        <?php if (isset($item['children'])): ?>
                            <ul class="nav-dropdown">
                                <?php foreach ($item['children'] as $child): ?>
                                    <li class="nav-dropdown-item">
                                        <a href="<?= $child['href'] ?? '#' ?>" class="nav-dropdown-link">
                                            <?php if (isset($child['icon'])): ?>
                                                <i class="<?= $child['icon'] ?>"></i>
                                            <?php endif; ?>
                                            <span><?= htmlspecialchars($child['title']) ?></span>
                                        </a>
                                    </li>
                                <?php endforeach; ?>
                            </ul>
                        <?php endif; ?>
                    </li>
                <?php endforeach; ?>
            </ul>
        </div>
        
        <!-- モバイルナビゲーション -->
        <div class="nav-mobile">
            <!-- ハンバーガーメニューボタン -->
            <button class="nav-toggle" id="<?= $navId ?>Toggle">
                <span class="hamburger-line"></span>
                <span class="hamburger-line"></span>
                <span class="hamburger-line"></span>
            </button>
            
            <!-- モバイルメニュー -->
            <div class="nav-mobile-menu" id="<?= $navId ?>MobileMenu">
                <div class="nav-mobile-header">
                    <h3 class="nav-mobile-title">メニュー</h3>
                    <button class="nav-mobile-close">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                
                <ul class="nav-list nav-vertical">
                    <?php foreach ($items as $item): ?>
                        <li class="nav-item">
                            <a href="<?= $item['href'] ?? '#' ?>" class="nav-link">
                                <?php if (isset($item['icon'])): ?>
                                    <i class="<?= $item['icon'] ?>"></i>
                                <?php endif; ?>
                                <span><?= htmlspecialchars($item['title']) ?></span>
                                <?php if (isset($item['children'])): ?>
                                    <i class="fas fa-chevron-right nav-expand"></i>
                                <?php endif; ?>
                            </a>
                            
                            <?php if (isset($item['children'])): ?>
                                <ul class="nav-submenu">
                                    <?php foreach ($item['children'] as $child): ?>
                                        <li class="nav-submenu-item">
                                            <a href="<?= $child['href'] ?? '#' ?>" class="nav-submenu-link">
                                                <?php if (isset($child['icon'])): ?>
                                                    <i class="<?= $child['icon'] ?>"></i>
                                                <?php endif; ?>
                                                <span><?= htmlspecialchars($child['title']) ?></span>
                                            </a>
                                        </li>
                                    <?php endforeach; ?>
                                </ul>
                            <?php endif; ?>
                        </li>
                    <?php endforeach; ?>
                </ul>
            </div>
            
            <!-- オーバーレイ -->
            <div class="nav-overlay" id="<?= $navId ?>Overlay"></div>
        </div>
    </nav>
    
    <script>
        document.addEventListener('DOMContentLoaded', function() {
            initializeAdaptiveNavigation('<?= $navId ?>');
        });
    </script>
    <?php
    return ob_get_clean();
}

/**
 * フレキシブルコンテナ
 */
function renderFlexibleContainer($content, $options = []) {
    $containerId = 'container_' . uniqid();
    $direction = $options['direction'] ?? 'column'; // row, column, row-reverse, column-reverse
    $justify = $options['justify'] ?? 'flex-start'; // flex-start, center, flex-end, space-between, space-around
    $align = $options['align'] ?? 'stretch'; // flex-start, center, flex-end, stretch, baseline
    $wrap = $options['wrap'] ?? 'nowrap'; // nowrap, wrap, wrap-reverse
    $gap = $options['gap'] ?? '1rem';
    
    ob_start();
    ?>
    <div class="flexible-container" 
         id="<?= $containerId ?>"
         style="
            display: flex;
            flex-direction: <?= $direction ?>;
            justify-content: <?= $justify ?>;
            align-items: <?= $align ?>;
            flex-wrap: <?= $wrap ?>;
            gap: <?= $gap ?>;
            <?= isset($options['height']) ? 'height: ' . $options['height'] . ';' : '' ?>
            <?= isset($options['minHeight']) ? 'min-height: ' . $options['minHeight'] . ';' : '' ?>
         ">
        
        <?php if (is_array($content)): ?>
            <?php foreach ($content as $index => $item): ?>
                <div class="flex-item" 
                     data-index="<?= $index ?>"
                     style="
                        <?= isset($item['flex']) ? 'flex: ' . $item['flex'] . ';' : '' ?>
                        <?= isset($item['order']) ? 'order: ' . $item['order'] . ';' : '' ?>
                        <?= isset($item['alignSelf']) ? 'align-self: ' . $item['alignSelf'] . ';' : '' ?>
                     ">
                    <?= $item['content'] ?>
                </div>
            <?php endforeach; ?>
        <?php else: ?>
            <?= $content ?>
        <?php endif; ?>
    </div>
    <?php
    return ob_get_clean();
}

/**
 * ブレークポイント対応カード
 */
function renderResponsiveCard($data, $options = []) {
    $cardId = 'card_' . uniqid();
    $layout = $options['layout'] ?? [
        'xs' => 'stack',     // 縦積み
        'sm' => 'stack',     // 縦積み
        'md' => 'horizontal', // 横並び
        'lg' => 'horizontal', // 横並び
        'xl' => 'horizontal'  // 横並び
    ];
    
    ob_start();
    ?>
    <div class="responsive-card" 
         id="<?= $cardId ?>"
         data-layout-xs="<?= $layout['xs'] ?>"
         data-layout-sm="<?= $layout['sm'] ?>"
         data-layout-md="<?= $layout['md'] ?>"
         data-layout-lg="<?= $layout['lg'] ?>"
         data-layout-xl="<?= $layout['xl'] ?>">
        
        <?php if (isset($data['image'])): ?>
            <div class="card-image-container">
                <img src="<?= htmlspecialchars($data['image']) ?>" 
                     alt="<?= htmlspecialchars($data['imageAlt'] ?? '') ?>"
                     class="card-image">
            </div>
        <?php endif; ?>
        
        <div class="card-content-container">
            <?php if (isset($data['title'])): ?>
                <h3 class="card-title"><?= htmlspecialchars($data['title']) ?></h3>
            <?php endif; ?>
            
            <?php if (isset($data['description'])): ?>
                <p class="card-description"><?= htmlspecialchars($data['description']) ?></p>
            <?php endif; ?>
            
            <?php if (isset($data['content'])): ?>
                <div class="card-content">
                    <?= $data['content'] ?>
                </div>
            <?php endif; ?>
            
            <?php if (isset($data['actions'])): ?>
                <div class="card-actions">
                    <?php foreach ($data['actions'] as $action): ?>
                        <button class="card-action-btn <?= $action['class'] ?? '' ?>">
                            <?php if (isset($action['icon'])): ?>
                                <i class="<?= $action['icon'] ?>"></i>
                            <?php endif; ?>
                            <span><?= htmlspecialchars($action['title']) ?></span>
                        </button>
                    <?php endforeach; ?>
                </div>
            <?php endif; ?>
        </div>
    </div>
    
    <style>
        .responsive-card {
            border-radius: 8px;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
            overflow: hidden;
            background: #ffffff;
            transition: all 0.3s ease;
        }
        
        /* スマートフォン・タブレット縦 - 縦積みレイアウト */
        @media (max-width: 767px) {
            .responsive-card[data-layout-xs="stack"],
            .responsive-card[data-layout-sm="stack"] {
                display: flex;
                flex-direction: column;
            }
            
            .responsive-card .card-image {
                width: 100%;
                height: 200px;
                object-fit: cover;
            }
        }
        
        /* タブレット横以上 - 横並びレイアウト */
        @media (min-width: 768px) {
            .responsive-card[data-layout-md="horizontal"],
            .responsive-card[data-layout-lg="horizontal"],
            .responsive-card[data-layout-xl="horizontal"] {
                display: flex;
                flex-direction: row;
            }
            
            .responsive-card .card-image-container {
                flex: 0 0 300px;
            }
            
            .responsive-card .card-image {
                width: 100%;
                height: 100%;
                object-fit: cover;
            }
            
            .responsive-card .card-content-container {
                flex: 1;
                padding: 1.5rem;
            }
        }
    </style>
    <?php
    return ob_get_clean();
}

/**
 * 適応型サイドバー
 */
function renderAdaptiveSidebar($items, $options = []) {
    $sidebarId = 'sidebar_' . uniqid();
    $position = $options['position'] ?? 'left'; // left, right
    $behavior = $options['behavior'] ?? 'overlay'; // overlay, push, slide
    $breakpoint = $options['breakpoint'] ?? 768;
    
    ob_start();
    ?>
    <div class="adaptive-sidebar sidebar-<?= $position ?> sidebar-<?= $behavior ?>" 
         id="<?= $sidebarId ?>"
         data-breakpoint="<?= $breakpoint ?>">
        
        <!-- サイドバートグルボタン -->
        <button class="sidebar-toggle" id="<?= $sidebarId ?>Toggle">
            <i class="fas fa-bars"></i>
        </button>
        
        <!-- サイドバーコンテンツ -->
        <aside class="sidebar-content" id="<?= $sidebarId ?>Content">
            <div class="sidebar-header">
                <?php if (isset($options['title'])): ?>
                    <h3 class="sidebar-title"><?= htmlspecialchars($options['title']) ?></h3>
                <?php endif; ?>
                
                <button class="sidebar-close" id="<?= $sidebarId ?>Close">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <nav class="sidebar-navigation">
                <ul class="sidebar-nav-list">
                    <?php foreach ($items as $item): ?>
                        <li class="sidebar-nav-item">
                            <a href="<?= $item['href'] ?? '#' ?>" 
                               class="sidebar-nav-link <?= $item['class'] ?? '' ?>">
                                <?php if (isset($item['icon'])): ?>
                                    <i class="<?= $item['icon'] ?>"></i>
                                <?php endif; ?>
                                <span class="nav-text"><?= htmlspecialchars($item['title']) ?></span>
                                <?php if (isset($item['badge'])): ?>
                                    <span class="nav-badge"><?= htmlspecialchars($item['badge']) ?></span>
                                <?php endif; ?>
                            </a>
                            
                            <?php if (isset($item['children'])): ?>
                                <ul class="sidebar-submenu">
                                    <?php foreach ($item['children'] as $child): ?>
                                        <li class="sidebar-submenu-item">
                                            <a href="<?= $child['href'] ?? '#' ?>" class="sidebar-submenu-link">
                                                <?php if (isset($child['icon'])): ?>
                                                    <i class="<?= $child['icon'] ?>"></i>
                                                <?php endif; ?>
                                                <span><?= htmlspecialchars($child['title']) ?></span>
                                            </a>
                                        </li>
                                    <?php endforeach; ?>
                                </ul>
                            <?php endif; ?>
                        </li>
                    <?php endforeach; ?>
                </ul>
            </nav>
            
            <?php if (isset($options['footer'])): ?>
                <div class="sidebar-footer">
                    <?= $options['footer'] ?>
                </div>
            <?php endif; ?>
        </aside>
        
        <!-- オーバーレイ -->
        <div class="sidebar-overlay" id="<?= $sidebarId ?>Overlay"></div>
    </div>
    
    <script>
        document.addEventListener('DOMContentLoaded', function() {
            initializeAdaptiveSidebar('<?= $sidebarId ?>');
        });
    </script>
    <?php
    return ob_get_clean();
}

/**
 * レスポンシブテーブル
 */
function renderResponsiveTable($data, $options = []) {
    $tableId = 'table_' . uniqid();
    $breakpoint = $options['breakpoint'] ?? 768;
    $stackedLabels = $options['stackedLabels'] ?? true;
    
    ob_start();
    ?>
    <div class="responsive-table-container" 
         id="<?= $tableId ?>"
         data-breakpoint="<?= $breakpoint ?>">
        
        <!-- デスクトップテーブル -->
        <div class="table-desktop">
            <table class="data-table">
                <thead>
                    <tr>
                        <?php foreach ($data['headers'] as $header): ?>
                            <th class="table-header <?= $header['class'] ?? '' ?>">
                                <?= htmlspecialchars($header['title']) ?>
                                <?php if (isset($header['sortable']) && $header['sortable']): ?>
                                    <i class="fas fa-sort sort-icon"></i>
                                <?php endif; ?>
                            </th>
                        <?php endforeach; ?>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($data['rows'] as $row): ?>
                        <tr class="table-row">
                            <?php foreach ($row as $cell): ?>
                                <td class="table-cell <?= $cell['class'] ?? '' ?>">
                                    <?= $cell['content'] ?>
                                </td>
                            <?php endforeach; ?>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
        
        <!-- モバイルカード形式 -->
        <div class="table-mobile">
            <?php foreach ($data['rows'] as $rowIndex => $row): ?>
                <div class="mobile-card">
                    <?php foreach ($row as $cellIndex => $cell): ?>
                        <div class="mobile-row">
                            <?php if ($stackedLabels && isset($data['headers'][$cellIndex])): ?>
                                <span class="mobile-label">
                                    <?= htmlspecialchars($data['headers'][$cellIndex]['title']) ?>
                                </span>
                            <?php endif; ?>
                            <span class="mobile-value <?= $cell['class'] ?? '' ?>">
                                <?= $cell['content'] ?>
                            </span>
                        </div>
                    <?php endforeach; ?>
                </div>
            <?php endforeach; ?>
        </div>
    </div>
    
    <script>
        document.addEventListener('DOMContentLoaded', function() {
            initializeResponsiveTable('<?= $tableId ?>');
        });
    </script>
    <?php
    return ob_get_clean();
}

/**
 * デバイス情報取得
 */
function getDeviceInfo() {
    $userAgent = $_SERVER['HTTP_USER_AGENT'] ?? '';
    
    return [
        'is_mobile' => preg_match('/Mobile|Android|iPhone|iPad/', $userAgent),
        'is_tablet' => preg_match('/iPad|Android(?!.*Mobile)/', $userAgent),
        'is_desktop' => !preg_match('/Mobile|Android|iPhone|iPad/', $userAgent),
        'user_agent' => $userAgent,
        'screen_info' => [
            // JavaScript で動的に設定される
            'width' => 'unknown',
            'height' => 'unknown',
            'dpr' => 'unknown'
        ]
    ];
}

/**
 * CSS メディアクエリ生成
 */
function generateMediaQueries($breakpoints = []) {
    $defaultBreakpoints = [
        'xs' => 575,    // スマートフォン
        'sm' => 767,    // タブレット縦
        'md' => 991,    // タブレット横・小型PC
        'lg' => 1199,   // デスクトップ
        'xl' => 1200    // 大型ディスプレイ
    ];
    
    $breakpoints = array_merge($defaultBreakpoints, $breakpoints);
    
    ob_start();
    ?>
    <style>
        /* レスポンシブヘルパークラス */
        
        /* 表示制御 */
        .d-none { display: none !important; }
        .d-block { display: block !important; }
        .d-inline { display: inline !important; }
        .d-inline-block { display: inline-block !important; }
        .d-flex { display: flex !important; }
        .d-grid { display: grid !important; }
        
        /* スマートフォン */
        @media (max-width: <?= $breakpoints['xs'] ?>px) {
            .d-xs-none { display: none !important; }
            .d-xs-block { display: block !important; }
            .d-xs-flex { display: flex !important; }
        }
        
        /* タブレット縦 */
        @media (min-width: <?= $breakpoints['xs'] + 1 ?>px) and (max-width: <?= $breakpoints['sm'] ?>px) {
            .d-sm-none { display: none !important; }
            .d-sm-block { display: block !important; }
            .d-sm-flex { display: flex !important; }
        }
        
        /* タブレット横・小型PC */
        @media (min-width: <?= $breakpoints['sm'] + 1 ?>px) and (max-width: <?= $breakpoints['md'] ?>px) {
            .d-md-none { display: none !important; }
            .d-md-block { display: block !important; }
            .d-md-flex { display: flex !important; }
        }
        
        /* デスクトップ */
        @media (min-width: <?= $breakpoints['md'] + 1 ?>px) and (max-width: <?= $breakpoints['lg'] ?>px) {
            .d-lg-none { display: none !important; }
            .d-lg-block { display: block !important; }
            .d-lg-flex { display: flex !important; }
        }
        
        /* 大型ディスプレイ */
        @media (min-width: <?= $breakpoints['xl'] ?>px) {
            .d-xl-none { display: none !important; }
            .d-xl-block { display: block !important; }
            .d-xl-flex { display: flex !important; }
        }
        
        /* フレックスレスポンシブ */
        .flex-column { flex-direction: column !important; }
        .flex-row { flex-direction: row !important; }
        
        @media (max-width: <?= $breakpoints['sm'] ?>px) {
            .flex-sm-column { flex-direction: column !important; }
            .flex-sm-row { flex-direction: row !important; }
        }
        
        /* テキスト配置 */
        .text-left { text-align: left !important; }
        .text-center { text-align: center !important; }
        .text-right { text-align: right !important; }
        
        @media (max-width: <?= $breakpoints['sm'] ?>px) {
            .text-sm-center { text-align: center !important; }
            .text-sm-left { text-align: left !important; }
        }
    </style>
    <?php
    return ob_get_clean();
}
?>