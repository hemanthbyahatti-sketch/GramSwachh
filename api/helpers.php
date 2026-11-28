<?php
/**
 * GramSwachh – Helper Functions
 * 
 * Shared utilities for building the full app state, managing sessions, etc.
 */

ini_set('display_errors', '0');
error_reporting(E_ALL);

set_exception_handler(function (Throwable $e): void {
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
    }
    echo json_encode([
        'ok' => false,
        'error' => 'Server exception: ' . $e->getMessage(),
        'code' => 'SERVER_EXCEPTION',
    ], JSON_UNESCAPED_UNICODE);
    exit;
});

register_shutdown_function(function (): void {
    $err = error_get_last();
    if ($err && in_array($err['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR], true)) {
        if (!headers_sent()) {
            http_response_code(500);
            header('Content-Type: application/json; charset=utf-8');
        }
        echo json_encode([
            'ok' => false,
            'error' => 'Fatal server error: ' . $err['message'],
            'code' => 'FATAL_ERROR',
        ], JSON_UNESCAPED_UNICODE);
    }
});

session_start();

require_once __DIR__ . '/db.php';

// ── CSRF Token ──
function ensureCsrfToken(): string {
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function verifyCsrf(): void {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') return;
    $sessionToken = $_SESSION['csrf_token'] ?? '';
    if ($sessionToken === '') return; // First request before bootstrap

    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? ($_POST['csrfToken'] ?? '');
    if ($token !== '' && !hash_equals($sessionToken, $token)) {
        jsonError('Invalid or expired security token. Please refresh and try again.', 'CSRF_INVALID', 403);
    }
}

// ── JSON Response Helpers ──
function jsonSuccess(array $data = []): void {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(array_merge(['ok' => true, 'csrfToken' => ensureCsrfToken(), 'serverTime' => date('c')], $data), JSON_UNESCAPED_UNICODE);
    exit;
}

function jsonError(string $message, string $code = 'ERROR', int $httpCode = 400): void {
    http_response_code($httpCode);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => $message, 'code' => $code, 'csrfToken' => ensureCsrfToken()], JSON_UNESCAPED_UNICODE);
    exit;
}

// ── Current User ──
function currentUserId(): int {
    return (int)($_SESSION['user_id'] ?? 0);
}

function currentUser(mysqli $db): ?array {
    $uid = currentUserId();
    if ($uid <= 0) return null;
    $stmt = $db->prepare("SELECT * FROM `users` WHERE `id` = ?");
    $stmt->bind_param('i', $uid);
    $stmt->execute();
    $user = $stmt->get_result()->fetch_assoc();
    return $user ?: null;
}

function formatUser(array $row): array {
    return [
        'id'          => (int)$row['id'],
        'username'    => $row['username'],
        'name'        => $row['name'],
        'role'        => $row['role'],
        'phone'       => $row['phone'] ?? '',
        'ward'        => $row['ward'],
        'house'       => $row['house'],
        'accountType' => $row['account_type'],
        'points'      => (int)$row['points'],
    ];
}

// ── Build Full App State (for bootstrap / full sync) ──
function buildFullState(mysqli $db): array {
    $uid = currentUserId();
    $user = null;
    $auth = ['loggedIn' => false, 'userId' => null, 'username' => null, 'accountType' => null, 'name' => null];

    if ($uid > 0) {
        $userRow = currentUser($db);
        if ($userRow) {
            $user = formatUser($userRow);
            $auth = [
                'loggedIn'    => true,
                'userId'      => $user['id'],
                'username'    => $user['username'],
                'accountType' => $user['accountType'],
                'name'        => $user['name'],
            ];
        }
    }

    // Requests (pickups)
    $requests = [];
    $res = $db->query("SELECT * FROM `pickups` ORDER BY `created_at` DESC");
    while ($r = $res->fetch_assoc()) {
        $requests[] = [
            'id'         => $r['id'],
            'resident'   => $r['resident'],
            'ward'       => $r['ward'],
            'house'      => $r['house'],
            'category'   => $r['category'],
            'bin'        => $r['bin'],
            'weight'     => (float)$r['weight'],
            'mode'       => $r['mode'],
            'assignedTo' => $r['assigned_to'],
            'status'     => $r['status'],
        ];
    }

    $isAdmin = $user && $user['accountType'] === 'admin';

    // Complaints (full list for Panchayat Admin only)
    $complaints = [];
    $pendingComplaintsCount = 0;
    $cleanedComplaintsCount = 0;
    $res = $db->query("SELECT * FROM `complaints` ORDER BY `created_at` DESC");
    while ($r = $res->fetch_assoc()) {
        if ($r['status'] === 'Cleaned') {
            $cleanedComplaintsCount++;
        } else {
            $pendingComplaintsCount++;
        }
        if ($isAdmin) {
            $complaints[] = [
                'id'       => $r['id'],
                'ward'     => $r['ward'],
                'location' => $r['location'],
                'desc'     => $r['description'],
                'photo'    => $r['photo'],
                'status'   => $r['status'],
            ];
        }
    }

    // My complaints (for logged-in user, or guest user_id = 0)
    $myComplaints = [];
    $stmt = $db->prepare("SELECT * FROM `complaints` WHERE `user_id` = ? ORDER BY `created_at` DESC");
    $stmt->bind_param('i', $uid);
    $stmt->execute();
    $res = $stmt->get_result();
    while ($r = $res->fetch_assoc()) {
        $myComplaints[] = [
            'id'       => $r['id'],
            'ward'     => $r['ward'],
            'location' => $r['location'],
            'desc'     => $r['description'],
            'photo'    => $r['photo'],
            'status'   => $r['status'],
        ];
    }

    // Processing logs
    $processingLogs = [];
    $res = $db->query("SELECT * FROM `processing_logs` ORDER BY `created_at` DESC");
    while ($r = $res->fetch_assoc()) {
        $processingLogs[] = [
            'facility' => $r['facility'],
            'inputKg'  => (float)$r['input_kg'],
            'outputKg' => (float)$r['output_kg'],
            'product'  => $r['product'],
            'date'     => $r['created_at'],
        ];
    }

    // Guide items
    $guideItems = [];
    $res = $db->query("SELECT * FROM `guide_items` ORDER BY `created_at` DESC");
    while ($r = $res->fetch_assoc()) {
        $guideItems[] = [
            'id'          => $r['id'],
            'names'       => ['en' => $r['name_en'], 'hi' => $r['name_hi']],
            'en'          => $r['name_en'],
            'hi'          => $r['name_hi'],
            'bin'         => $r['bin'],
            'icon'        => $r['icon'],
            'instruction' => $r['instruction'] ?? '',
            'instructions'=> ['en' => $r['instruction'] ?? '', 'hi' => $r['instruction'] ?? ''],
        ];
    }

    // Wards
    $wards = [];
    $res = $db->query("SELECT * FROM `wards` ORDER BY `name`");
    while ($r = $res->fetch_assoc()) {
        $wards[] = ['name' => $r['name'], 'rate' => (int)$r['rate']];
    }

    // Broadcasts
    $broadcasts = [];
    $res = $db->query("SELECT * FROM `broadcasts` ORDER BY `created_at` DESC LIMIT 20");
    while ($r = $res->fetch_assoc()) {
        $broadcasts[] = [
            'id'        => (int)$r['id'],
            'message'   => $r['message'],
            'createdAt' => $r['created_at'],
        ];
    }

    // Point transactions (for current user)
    $pointTransactions = [];
    if ($uid > 0) {
        $stmt = $db->prepare("SELECT * FROM `point_transactions` WHERE `user_id` = ? ORDER BY `created_at` DESC, `id` DESC");
        $stmt->bind_param('i', $uid);
        $stmt->execute();
        $res = $stmt->get_result();
        while ($r = $res->fetch_assoc()) {
            $pointTransactions[] = [
                'id'          => (int)$r['id'],
                'type'        => $r['type'],
                'points'      => (int)$r['points'],
                'rupeeValue'  => (float)$r['rupee_value'],
                'method'      => $r['method'],
                'accountRef'  => $r['account_ref'],
                'description' => $r['description'],
                'status'      => $r['status'],
                'createdAt'   => $r['created_at'],
            ];
        }
    }

    // Compost bags
    $compostBags = (int)getSetting($db, 'compost_bags', '42');

    // Sync rev
    $rev = $db->query("SELECT `rev` FROM `sync_meta` WHERE `id` = 1")->fetch_assoc()['rev'] ?? 0;

    // Wallet summary
    $walletSummary = computeWalletSummary($pointTransactions, $user ? $user['points'] : 0);

    // Analytics
    $totalsByBin = ['Green' => 0, 'Brown' => 0, 'Blue' => 0, 'Red' => 0, 'Black' => 0];
    foreach ($requests as $r) {
        $totalsByBin[$r['bin']] = ($totalsByBin[$r['bin']] ?? 0) + $r['weight'];
    }
    // Add base values
    $totalsByBin['Green'] += 980; $totalsByBin['Brown'] += 1120;
    $totalsByBin['Blue'] += 540;  $totalsByBin['Red'] += 120;
    $totalsByBin['Black'] += 80;

    $totalWaste = array_sum($totalsByBin);
    $recoveryOutput = array_sum(array_column($processingLogs, 'outputKg'));
    $collectedCnt = count(array_filter($requests, fn($r) => $r['status'] === 'Collected'));
    $wardAvg = count($wards) > 0 ? array_sum(array_column($wards, 'rate')) / count($wards) : 82;
    $segRate = (int)round(min(98, max(55, $wardAvg + min(6.0, $collectedCnt * 0.8) + min(4.0, $cleanedComplaintsCount * 1.0))));

    $sortRow = $db->query("SELECT COALESCE(SUM(`delta_score`), 0) AS sc, COALESCE(SUM(`delta_diverted`), 0) AS dv FROM `sorting_logs`")->fetch_assoc();

    $analytics = [
        'totalsByBin'        => $totalsByBin,
        'totalWasteKg'       => $totalWaste,
        'segregationRate'    => $segRate,
        'recoveryOutputKg'   => $recoveryOutput,
        'pendingComplaints'  => $pendingComplaintsCount,
        'simScore'           => (int)($sortRow['sc'] ?? 0),
        'simDivertedKg'      => (float)($sortRow['dv'] ?? 0),
    ];

    return [
        'auth'              => $auth,
        'user'              => $user,
        'requests'          => $requests,
        'complaints'        => $complaints,
        'myComplaints'      => $myComplaints,
        'processingLogs'    => $processingLogs,
        'guideItems'        => $guideItems,
        'wards'             => $wards,
        'broadcasts'        => $broadcasts,
        'pointTransactions' => $pointTransactions,
        'compostBags'       => $compostBags,
        'walletSummary'     => $walletSummary,
        'analytics'         => $analytics,
        'syncRev'           => (int)$rev,
    ];
}

function computeWalletSummary(array $txs, int $balance): array {
    $totalEarned = 0;
    $totalWithdrawn = 0;
    $lastEarnedPoints = 0;
    $lastEarnedDesc = '';
    foreach ($txs as $tx) {
        if ($tx['type'] === 'earned') {
            $totalEarned += $tx['points'];
            if (!$lastEarnedPoints) {
                $lastEarnedPoints = $tx['points'];
                $lastEarnedDesc = $tx['description'] ?? '';
            }
        } elseif ($tx['type'] === 'withdrawn') {
            $totalWithdrawn += $tx['points'];
        }
    }
    return [
        'totalEarned'     => $totalEarned,
        'totalWithdrawn'  => $totalWithdrawn,
        'balance'         => $balance,
        'rupeeBalance'    => round($balance * 0.5, 2),
        'lastEarnedPoints'=> $lastEarnedPoints,
        'lastEarnedDesc'  => $lastEarnedDesc,
    ];
}

// ── CATEGORY → BIN mapping ──
function categoryToBin(string $cat): string {
    $map = [
        'Household Organic (Wet)'  => 'Green',
        'Agricultural & Livestock' => 'Brown',
        'Recyclable Dry Waste'     => 'Blue',
        'Hazardous & E-Waste'      => 'Red',
        'Sanitary & Biomedical'    => 'Black',
    ];
    return $map[$cat] ?? 'Green';
}
