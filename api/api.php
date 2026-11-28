<?php
/**
 * ═══════════════════════════════════════════════════════════════
 *   GramSwachh – PHP Backend API  (XAMPP MySQL)
 *   Single entry-point router: api/api.php?action=<action>
 * ═══════════════════════════════════════════════════════════════
 *
 * Handles all 18 actions the frontend expects:
 *   bootstrap, live_sync, login, register, logout, set_lang,
 *   update_user, create_pickup, collect_pickup, create_complaint,
 *   update_complaint_status, redeem_points, withdraw_points,
 *   bulk_assign, create_processing_log, add_guide_item,
 *   delete_guide_item, reset_guide, send_broadcast, log_sorting
 */

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Credentials: true');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require_once __DIR__ . '/helpers.php';

// Parse action
$action = $_GET['action'] ?? '';

// Parse JSON body for POST
$input = [];
$contentType = $_SERVER['CONTENT_TYPE'] ?? '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (strpos($contentType, 'application/json') !== false) {
        $raw = file_get_contents('php://input');
        $input = json_decode($raw, true) ?? [];
    } else {
        // FormData – use $_POST and $_FILES
        $input = $_POST;
    }
}

// CSRF check (lenient)
verifyCsrf();

$db = getDB();

// ═══════════════════════ ROUTE ═══════════════════════

switch ($action) {

    // ─────────────── BOOTSTRAP (Full State Sync) ───────────────
    case 'bootstrap':
        $state = buildFullState($db);
        $rev = $db->query("SELECT `rev` FROM `sync_meta` WHERE `id` = 1")->fetch_assoc()['rev'] ?? 0;
        jsonSuccess(['state' => $state, 'rev' => (int)$rev]);
        break;

    // ─────────────── LIVE SYNC (Incremental) ───────────────
    case 'live_sync':
        $sinceRev = (int)($_GET['sinceRev'] ?? 0);
        $currentRev = (int)($db->query("SELECT `rev` FROM `sync_meta` WHERE `id` = 1")->fetch_assoc()['rev'] ?? 0);
        if ($currentRev > $sinceRev) {
            $state = buildFullState($db);
            jsonSuccess(['changed' => true, 'state' => $state, 'rev' => $currentRev]);
        } else {
            jsonSuccess(['changed' => false, 'rev' => $currentRev]);
        }
        break;

    // ─────────────── LOGIN ───────────────
    case 'login':
        $identifier = trim($input['identifier'] ?? '');
        $password   = $input['password'] ?? '';
        $expectedType = $input['expectedType'] ?? '';

        if (!$identifier || !$password) {
            jsonError('Username/phone and password are required.', 'MISSING_FIELDS');
        }

        $stmt = $db->prepare("SELECT * FROM `users` WHERE `username` = ? OR `phone` = ? LIMIT 1");
        $stmt->bind_param('ss', $identifier, $identifier);
        $stmt->execute();
        $user = $stmt->get_result()->fetch_assoc();

        if (!$user || !password_verify($password, $user['password'])) {
            jsonError('Invalid username or password.', 'AUTH_FAILED');
        }

        if ($expectedType === 'admin' && $user['account_type'] !== 'admin') {
            jsonError('This account is not an admin account. Use Villager login.', 'WRONG_PORTAL');
        }

        // Set session
        $_SESSION['user_id'] = (int)$user['id'];

        $state = buildFullState($db);
        jsonSuccess(['state' => $state, 'rev' => $state['syncRev']]);
        break;

    // ─────────────── REGISTER ───────────────
    case 'register':
        $accountType = $input['accountType'] ?? 'villager';
        $name     = trim($input['name'] ?? '');
        $role     = $input['role'] ?? 'Farmer';
        $username = trim($input['username'] ?? '');
        $phone    = trim($input['phone'] ?? '');
        $ward     = $input['ward'] ?? 'Ward 1';
        $house    = trim($input['house'] ?? '');
        $adminCode = trim($input['adminCode'] ?? '');
        $password = $input['password'] ?? '';

        if (!$name || !$username || !$password) {
            jsonError('Name, username, and password are required.', 'MISSING_FIELDS');
        }
        if (strlen($password) < 6) {
            jsonError('Password must be at least 6 characters.', 'WEAK_PASSWORD');
        }

        // Check admin code
        if ($accountType === 'admin') {
            $validCodes = ['SWACHH-ADMIN-2026', 'GRAM2026', 'PANCHAYAT'];
            if (!in_array($adminCode, $validCodes, true)) {
                jsonError('Invalid Panchayat Admin Access Code.', 'INVALID_ADMIN_CODE', 403);
            }
        }

        // Check duplicate
        $stmt = $db->prepare("SELECT `id` FROM `users` WHERE `username` = ?");
        $stmt->bind_param('s', $username);
        $stmt->execute();
        if ($stmt->get_result()->num_rows > 0) {
            jsonError('Username already taken. Choose another.', 'DUPLICATE_USER');
        }

        $hash = password_hash($password, PASSWORD_BCRYPT);
        $points = ($accountType === 'villager') ? 100 : 0; // Welcome bonus

        $stmt = $db->prepare("INSERT INTO `users` (`username`, `password`, `name`, `role`, `phone`, `ward`, `house`, `account_type`, `points`) VALUES (?,?,?,?,?,?,?,?,?)");
        $stmt->bind_param('ssssssssi', $username, $hash, $name, $role, $phone, $ward, $house, $accountType, $points);
        $stmt->execute();
        $newId = (int)$db->insert_id;

        // Add welcome bonus transaction
        if ($accountType === 'villager') {
            $stmt = $db->prepare("INSERT INTO `point_transactions` (`user_id`, `type`, `points`, `rupee_value`, `method`, `account_ref`, `description`, `status`, `created_at`) VALUES (?, 'earned', 100, 50, 'Segregation Bonus', ?, 'Welcome Registration Bonus – 100 Green Points', 'Credited', CURDATE())");
            $houseRef = $house ?: 'NEW';
            $stmt->bind_param('is', $newId, $houseRef);
            $stmt->execute();
        }

        $_SESSION['user_id'] = $newId;
        bumpRev($db);

        $state = buildFullState($db);
        jsonSuccess(['state' => $state, 'rev' => $state['syncRev']]);
        break;

    // ─────────────── LOGOUT ───────────────
    case 'logout':
        $_SESSION['user_id'] = 0;
        session_destroy();
        session_start();
        ensureCsrfToken();

        $state = buildFullState($db);
        jsonSuccess(['state' => $state, 'rev' => $state['syncRev']]);
        break;

    // ─────────────── SET LANGUAGE ───────────────
    case 'set_lang':
        $lang = $input['lang'] ?? 'en';
        $uid = currentUserId();
        if ($uid > 0) {
            $stmt = $db->prepare("UPDATE `users` SET `lang` = ? WHERE `id` = ?");
            $stmt->bind_param('si', $lang, $uid);
            $stmt->execute();
        }
        jsonSuccess(['lang' => $lang]);
        break;

    // ─────────────── UPDATE USER PROFILE ───────────────
    case 'update_user':
        $uid = currentUserId();
        if ($uid <= 0) {
            jsonError('Must be logged in to update profile.', 'AUTH_REQUIRED');
        }

        $name  = trim($input['name'] ?? '');
        $role  = $input['role'] ?? '';
        $ward  = $input['ward'] ?? '';
        $house = trim($input['house'] ?? '');

        $stmt = $db->prepare("UPDATE `users` SET `name` = ?, `role` = ?, `ward` = ?, `house` = ? WHERE `id` = ?");
        $stmt->bind_param('ssssi', $name, $role, $ward, $house, $uid);
        $stmt->execute();

        $rev = bumpRev($db);

        $userRow = currentUser($db);
        jsonSuccess(['user' => formatUser($userRow), 'rev' => $rev]);
        break;

    // ─────────────── CREATE PICKUP REQUEST ───────────────
    case 'create_pickup':
        $uid = currentUserId();
        $resident = $input['resident'] ?? '';
        $ward     = $input['ward'] ?? '';
        $house    = $input['house'] ?? '';
        $category = $input['category'] ?? '';
        $weight   = (float)($input['weight'] ?? 5);
        $mode     = $input['mode'] ?? 'Doorstep Pickup';
        $bin      = categoryToBin($category);

        // Generate unique ID safely (avoid collisions)
        $maxRes = $db->query("SELECT COALESCE(MAX(CAST(SUBSTRING(`id`, 5) AS UNSIGNED)), 100) AS max_id FROM `pickups` WHERE `id` LIKE 'REQ-%'");
        $maxId = (int)$maxRes->fetch_assoc()['max_id'];
        $reqId = 'REQ-' . ($maxId + 1);

        $stmt = $db->prepare("INSERT INTO `pickups` (`id`, `user_id`, `resident`, `ward`, `house`, `category`, `bin`, `weight`, `mode`, `assigned_to`, `status`) VALUES (?,?,?,?,?,?,?,?,?,'Unassigned','Pending')");
        $stmt->bind_param('sisssssds', $reqId, $uid, $resident, $ward, $house, $category, $bin, $weight, $mode);
        if (!$stmt->execute()) {
            jsonError('Failed to save pickup request: ' . $stmt->error, 'DB_INSERT_ERROR', 500);
        }

        $rev = bumpRev($db);
        $state = buildFullState($db);

        $request = [
            'id' => $reqId, 'resident' => $resident, 'ward' => $ward, 'house' => $house,
            'category' => $category, 'bin' => $bin, 'weight' => $weight, 'mode' => $mode,
            'assignedTo' => 'Unassigned', 'status' => 'Pending',
        ];
        jsonSuccess(['request' => $request, 'state' => $state, 'rev' => $rev]);
        break;

    // ─────────────── COLLECT PICKUP (Mark as Collected) ───────────────
    case 'collect_pickup':
        $pickupId = $input['id'] ?? '';
        if (!$pickupId) jsonError('Pickup ID is required.', 'MISSING_ID');

        $stmt = $db->prepare("SELECT * FROM `pickups` WHERE `id` = ?");
        $stmt->bind_param('s', $pickupId);
        $stmt->execute();
        $pickup = $stmt->get_result()->fetch_assoc();

        if (!$pickup) jsonError('Pickup not found.', 'NOT_FOUND');
        if ($pickup['status'] === 'Collected') jsonError('Already collected.', 'ALREADY_COLLECTED');

        $earned = (int)($pickup['weight'] * 10);
        $pickupUserId = (int)$pickup['user_id'];
        $creditUid = $pickupUserId > 0 ? $pickupUserId : currentUserId();

        // Mark collected
        $stmt = $db->prepare("UPDATE `pickups` SET `status` = 'Collected' WHERE `id` = ?");
        $stmt->bind_param('s', $pickupId);
        $stmt->execute();

        // Award points to the pickup owner (or collector fallback for unowned demo pickups)
        if ($creditUid > 0) {
            $stmt = $db->prepare("UPDATE `users` SET `points` = `points` + ? WHERE `id` = ?");
            $stmt->bind_param('ii', $earned, $creditUid);
            $stmt->execute();

            // Record transaction
            $desc = "Verified {$pickupId} ({$pickup['weight']} kg {$pickup['category']}) — {$pickup['ward']}";
            $rupee = round($earned * 0.5, 2);
            $stmt = $db->prepare("INSERT INTO `point_transactions` (`user_id`, `type`, `points`, `rupee_value`, `method`, `account_ref`, `description`, `status`, `created_at`) VALUES (?, 'earned', ?, ?, 'Pickup Verified', ?, ?, 'Credited', CURDATE())");
            $stmt->bind_param('iidss', $creditUid, $earned, $rupee, $pickupId, $desc);
            $stmt->execute();
        }

        $rev = bumpRev($db);
        $state = buildFullState($db);

        jsonSuccess([
            'earned' => $earned,
            'points' => $state['user']['points'] ?? 0,
            'walletSummary' => $state['walletSummary'],
            'pointTransactions' => $state['pointTransactions'],
            'state' => $state,
            'rev' => $rev,
        ]);
        break;

    // ─────────────── CREATE COMPLAINT (with photo upload) ───────────────
    case 'create_complaint':
        $uid  = currentUserId();
        $ward = trim($input['ward'] ?? $_POST['ward'] ?? '');
        $location = trim($input['location'] ?? $_POST['location'] ?? '');
        $desc = trim($input['desc'] ?? $_POST['desc'] ?? '');
        $photoPath = '';

        if (!$ward || !$location || !$desc) {
            jsonError('Ward, location, and description are required.', 'MISSING_FIELDS');
        }

        // Handle file upload
        if (!empty($_FILES['photo']) && $_FILES['photo']['error'] === UPLOAD_ERR_OK) {
            $uploadDir = __DIR__ . '/../uploads/';
            if (!is_dir($uploadDir)) {
                mkdir($uploadDir, 0775, true);
            }
            $ext = strtolower(pathinfo($_FILES['photo']['name'], PATHINFO_EXTENSION));
            if (!$ext) {
                $mime = $_FILES['photo']['type'] ?? '';
                $mimeMap = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'];
                $ext = $mimeMap[$mime] ?? 'jpg';
            }
            $filename = 'cmp_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
            if (!move_uploaded_file($_FILES['photo']['tmp_name'], $uploadDir . $filename)) {
                jsonError('Failed to save uploaded photo.', 'UPLOAD_FAILED', 500);
            }
            $photoPath = 'uploads/' . $filename;
        } elseif (!empty($input['sample']) || !empty($_POST['sample'])) {
            $sampleKey = preg_replace('/[^a-zA-Z0-9_-]/', '', (string)($input['sample'] ?? $_POST['sample']));
            $photoPath = $sampleKey ? ('sample:' . $sampleKey) : '';
        }

        // Generate unique ID safely (avoid collisions)
        $maxRes = $db->query("SELECT COALESCE(MAX(CAST(SUBSTRING(`id`, 5) AS UNSIGNED)), 10) AS max_id FROM `complaints` WHERE `id` LIKE 'CMP-%'");
        $maxId = (int)$maxRes->fetch_assoc()['max_id'];
        $cmpId = 'CMP-' . ($maxId + 1);

        $stmt = $db->prepare("INSERT INTO `complaints` (`id`, `user_id`, `ward`, `location`, `description`, `photo`, `status`) VALUES (?,?,?,?,?,?,'Open')");
        $stmt->bind_param('sissss', $cmpId, $uid, $ward, $location, $desc, $photoPath);
        if (!$stmt->execute()) {
            jsonError('Failed to save complaint: ' . $stmt->error, 'DB_INSERT_ERROR', 500);
        }

        $rev = bumpRev($db);
        $state = buildFullState($db);

        $complaint = [
            'id' => $cmpId, 'ward' => $ward, 'location' => $location,
            'desc' => $desc, 'photo' => $photoPath, 'status' => 'Open',
        ];
        jsonSuccess(['complaint' => $complaint, 'state' => $state, 'rev' => $rev]);
        break;

    // ─────────────── UPDATE COMPLAINT DETAILS (Edit) ───────────────
    case 'update_complaint':
        $uid      = currentUserId();
        $cmpId    = trim($input['id'] ?? $_POST['id'] ?? '');
        $ward     = trim($input['ward'] ?? $_POST['ward'] ?? '');
        $location = trim($input['location'] ?? $_POST['location'] ?? '');
        $desc     = trim($input['desc'] ?? $_POST['desc'] ?? '');

        if (!$cmpId || !$ward || !$location || !$desc) {
            jsonError('Complaint ID, ward, location, and description are required.', 'MISSING_FIELDS');
        }

        $stmt = $db->prepare("SELECT * FROM `complaints` WHERE `id` = ? LIMIT 1");
        $stmt->bind_param('s', $cmpId);
        $stmt->execute();
        $existing = $stmt->get_result()->fetch_assoc();
        if (!$existing) {
            jsonError('Complaint not found.', 'NOT_FOUND', 404);
        }

        $userRow = currentUser($db);
        $isAdmin = $userRow && $userRow['account_type'] === 'admin';
        if (!$isAdmin && (int)$existing['user_id'] !== $uid && (int)$existing['user_id'] !== 0) {
            jsonError('You can only edit your own complaints.', 'FORBIDDEN', 403);
        }

        $photoPath = $existing['photo'];
        $removePhoto = ($input['removePhoto'] ?? $_POST['removePhoto'] ?? '') === '1';

        if (!empty($_FILES['photo']) && $_FILES['photo']['error'] === UPLOAD_ERR_OK) {
            $uploadDir = __DIR__ . '/../uploads/';
            if (!is_dir($uploadDir)) {
                mkdir($uploadDir, 0775, true);
            }
            $ext = strtolower(pathinfo($_FILES['photo']['name'], PATHINFO_EXTENSION));
            if (!$ext) {
                $mime = $_FILES['photo']['type'] ?? '';
                $mimeMap = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'];
                $ext = $mimeMap[$mime] ?? 'jpg';
            }
            $filename = 'cmp_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
            if (!move_uploaded_file($_FILES['photo']['tmp_name'], $uploadDir . $filename)) {
                jsonError('Failed to save uploaded photo.', 'UPLOAD_FAILED', 500);
            }
            $photoPath = 'uploads/' . $filename;
        } elseif (!empty($input['sample']) || !empty($_POST['sample'])) {
            $sampleKey = preg_replace('/[^a-zA-Z0-9_-]/', '', (string)($input['sample'] ?? $_POST['sample']));
            $photoPath = $sampleKey ? ('sample:' . $sampleKey) : $photoPath;
        } elseif ($removePhoto) {
            $photoPath = '';
        }

        $stmt = $db->prepare("UPDATE `complaints` SET `ward` = ?, `location` = ?, `description` = ?, `photo` = ? WHERE `id` = ?");
        $stmt->bind_param('sssss', $ward, $location, $desc, $photoPath, $cmpId);
        if (!$stmt->execute()) {
            jsonError('Failed to update complaint: ' . $stmt->error, 'DB_UPDATE_ERROR', 500);
        }

        $rev = bumpRev($db);
        $state = buildFullState($db);
        $complaint = [
            'id' => $cmpId, 'ward' => $ward, 'location' => $location,
            'desc' => $desc, 'photo' => $photoPath, 'status' => $existing['status'],
        ];
        jsonSuccess(['complaint' => $complaint, 'state' => $state, 'rev' => $rev]);
        break;

    // ─────────────── UPDATE COMPLAINT STATUS ───────────────
    case 'update_complaint_status':
        $cmpId = $input['id'] ?? '';
        $status = $input['status'] ?? '';
        if (!$cmpId || !$status) jsonError('Complaint ID and status required.', 'MISSING_FIELDS');

        $stmt = $db->prepare("UPDATE `complaints` SET `status` = ? WHERE `id` = ?");
        $stmt->bind_param('ss', $status, $cmpId);
        $stmt->execute();

        $rev = bumpRev($db);
        $state = buildFullState($db);
        jsonSuccess(['state' => $state, 'rev' => $rev]);
        break;

    // ─────────────── REDEEM POINTS ───────────────
    case 'redeem_points':
        $uid = currentUserId();
        if ($uid <= 0) jsonError('Must be logged in.', 'AUTH_REQUIRED');

        $cost  = (int)($input['cost'] ?? 0);
        $label = $input['label'] ?? '';

        $user = currentUser($db);
        if (!$user) jsonError('User not found.', 'NOT_FOUND');
        if ((int)$user['points'] < $cost) jsonError("Not enough points. Need {$cost}, have {$user['points']}.", 'INSUFFICIENT_POINTS');

        $bags = (int)getSetting($db, 'compost_bags', '42');
        if ($bags <= 0) jsonError('Compost stock is empty.', 'NO_STOCK');

        // Deduct points
        $stmt = $db->prepare("UPDATE `users` SET `points` = `points` - ? WHERE `id` = ?");
        $stmt->bind_param('ii', $cost, $uid);
        $stmt->execute();

        // Decrease stock
        setSetting($db, 'compost_bags', (string)($bags - 1));

        // Record transaction
        $rupee = round($cost * 0.5, 2);
        $desc = "Redeemed: {$label}";
        $stmt = $db->prepare("INSERT INTO `point_transactions` (`user_id`, `type`, `points`, `rupee_value`, `method`, `account_ref`, `description`, `status`, `created_at`) VALUES (?, 'withdrawn', ?, ?, 'Compost Redemption', 'Panchayat Depot', ?, 'Processed', CURDATE())");
        $stmt->bind_param('iids', $uid, $cost, $rupee, $desc);
        $stmt->execute();

        $rev = bumpRev($db);
        $state = buildFullState($db);
        jsonSuccess([
            'points'            => $state['user']['points'] ?? 0,
            'compostBags'       => $bags - 1,
            'walletSummary'     => $state['walletSummary'],
            'pointTransactions' => $state['pointTransactions'],
            'state'             => $state,
            'rev'               => $rev,
        ]);
        break;

    // ─────────────── WITHDRAW POINTS ───────────────
    case 'withdraw_points':
        $uid = currentUserId();
        if ($uid <= 0) jsonError('Must be logged in.', 'AUTH_REQUIRED');

        $pts       = (int)($input['points'] ?? 0);
        $method    = $input['method'] ?? 'UPI';
        $accountRef = $input['accountRef'] ?? '';

        if ($pts < 10) jsonError('Minimum withdrawal is 10 points.', 'MIN_POINTS');

        $user = currentUser($db);
        if (!$user) jsonError('User not found.', 'NOT_FOUND');
        if ((int)$user['points'] < $pts) jsonError("Insufficient balance: need {$pts}, have {$user['points']}.", 'INSUFFICIENT_POINTS');

        $rupee = round($pts * 0.5, 2);

        $stmt = $db->prepare("UPDATE `users` SET `points` = `points` - ? WHERE `id` = ?");
        $stmt->bind_param('ii', $pts, $uid);
        $stmt->execute();

        $desc = "{$method} (₹{$rupee}) -> {$accountRef}";
        $stmt = $db->prepare("INSERT INTO `point_transactions` (`user_id`, `type`, `points`, `rupee_value`, `method`, `account_ref`, `description`, `status`, `created_at`) VALUES (?, 'withdrawn', ?, ?, ?, ?, ?, 'Processed', CURDATE())");
        $stmt->bind_param('iidsss', $uid, $pts, $rupee, $method, $accountRef, $desc);
        $stmt->execute();

        $rev = bumpRev($db);
        $state = buildFullState($db);
        jsonSuccess([
            'points'            => $state['user']['points'] ?? 0,
            'rupeePayout'       => $rupee,
            'compostBags'       => (int)getSetting($db, 'compost_bags', '42'),
            'walletSummary'     => $state['walletSummary'],
            'pointTransactions' => $state['pointTransactions'],
            'state'             => $state,
            'rev'               => $rev,
        ]);
        break;

    // ─────────────── BULK ASSIGN ───────────────
    case 'bulk_assign':
        $ward     = $input['ward'] ?? '';
        $category = $input['category'] ?? 'All';
        $tractor  = $input['tractor'] ?? '';

        $sql = "UPDATE `pickups` SET `assigned_to` = ? WHERE `ward` = ? AND `status` = 'Pending'";
        $params = [$tractor, $ward];
        $types = 'ss';
        if ($category !== 'All') {
            $sql .= " AND `category` = ?";
            $params[] = $category;
            $types .= 's';
        }

        $stmt = $db->prepare($sql);
        $stmt->bind_param($types, ...$params);
        $stmt->execute();
        $assignedCount = $stmt->affected_rows;

        $rev = bumpRev($db);
        $state = buildFullState($db);
        jsonSuccess(['assignedCount' => $assignedCount, 'state' => $state, 'rev' => $rev]);
        break;

    // ─────────────── CREATE PROCESSING LOG ───────────────
    case 'create_processing_log':
        $facility = $input['facility'] ?? '';
        $inputKg  = (float)($input['inputKg'] ?? 0);
        $outputKg = (float)($input['outputKg'] ?? 0);
        $product  = $input['product'] ?? '';

        $stmt = $db->prepare("INSERT INTO `processing_logs` (`facility`, `input_kg`, `output_kg`, `product`, `created_at`) VALUES (?,?,?,?,CURDATE())");
        $stmt->bind_param('sdds', $facility, $inputKg, $outputKg, $product);
        $stmt->execute();
        $logId = (int)$db->insert_id;

        // Update compost bags if compost facility
        $bags = (int)getSetting($db, 'compost_bags', '42');
        if (strpos($facility, 'Compost') !== false) {
            $bags += (int)floor($outputKg / 10);
            setSetting($db, 'compost_bags', (string)$bags);
        }

        $rev = bumpRev($db);
        $state = buildFullState($db);
        $log = [
            'facility' => $facility, 'inputKg' => $inputKg,
            'outputKg' => $outputKg, 'product' => $product,
            'date' => date('Y-m-d'),
        ];
        jsonSuccess(['log' => $log, 'compostBags' => $bags, 'state' => $state, 'rev' => $rev]);
        break;

    // ─────────────── ADD GUIDE ITEM ───────────────
    case 'add_guide_item':
        $en   = $input['en'] ?? '';
        $hi   = $input['hi'] ?? '';
        $bin  = $input['bin'] ?? 'Green';
        $icon = $input['icon'] ?? '♻️';
        $instruction = $input['instruction'] ?? '';

        $itemId = 'g-' . time() . '-' . bin2hex(random_bytes(3));

        $stmt = $db->prepare("INSERT INTO `guide_items` (`id`, `name_en`, `name_hi`, `bin`, `icon`, `instruction`) VALUES (?,?,?,?,?,?)");
        $stmt->bind_param('ssssss', $itemId, $en, $hi, $bin, $icon, $instruction);
        $stmt->execute();

        $rev = bumpRev($db);

        $item = [
            'id' => $itemId,
            'names' => ['en' => $en, 'hi' => $hi],
            'en' => $en, 'hi' => $hi,
            'bin' => $bin, 'icon' => $icon,
            'instruction' => $instruction,
            'instructions' => ['en' => $instruction, 'hi' => $instruction],
        ];
        jsonSuccess(['item' => $item, 'rev' => $rev]);
        break;

    // ─────────────── DELETE GUIDE ITEM ───────────────
    case 'delete_guide_item':
        $delId = $input['id'] ?? '';
        if ($delId) {
            $stmt = $db->prepare("DELETE FROM `guide_items` WHERE `id` = ?");
            $stmt->bind_param('s', $delId);
            $stmt->execute();
        }

        $rev = bumpRev($db);
        $state = buildFullState($db);
        jsonSuccess(['state' => ['guideItems' => $state['guideItems']], 'rev' => $rev]);
        break;

    // ─────────────── RESET GUIDE ───────────────
    case 'reset_guide':
        $db->query("DELETE FROM `guide_items`");
        // The frontend resets to seed data from data.js; the DB just needs to be empty
        // so bootstrap returns empty and frontend falls back to seed
        $rev = bumpRev($db);
        $state = buildFullState($db);
        jsonSuccess(['state' => ['guideItems' => $state['guideItems']], 'rev' => $rev]);
        break;

    // ─────────────── SEND BROADCAST ───────────────
    case 'send_broadcast':
        $message = $input['message'] ?? '';
        if (!$message) jsonError('Broadcast message is required.', 'MISSING_FIELDS');

        $stmt = $db->prepare("INSERT INTO `broadcasts` (`message`) VALUES (?)");
        $stmt->bind_param('s', $message);
        $stmt->execute();

        $rev = bumpRev($db);
        $state = buildFullState($db);
        jsonSuccess(['state' => $state, 'rev' => $rev]);
        break;

    // ─────────────── LOG SORTING (Game) ───────────────
    case 'log_sorting':
        $uid = currentUserId();
        $deltaScore    = (int)($input['deltaScore'] ?? 0);
        $deltaDiverted = (float)($input['deltaDivertedKg'] ?? 0);
        $bin           = $input['bin'] ?? '';
        $itemName      = $input['itemName'] ?? '';

        $stmt = $db->prepare("INSERT INTO `sorting_logs` (`user_id`, `delta_score`, `delta_diverted`, `bin`, `item_name`) VALUES (?,?,?,?,?)");
        $stmt->bind_param('iidss', $uid, $deltaScore, $deltaDiverted, $bin, $itemName);
        $stmt->execute();

        $rev = bumpRev($db);
        $sortRow = $db->query("SELECT COALESCE(SUM(`delta_score`), 0) AS sc, COALESCE(SUM(`delta_diverted`), 0) AS dv FROM `sorting_logs`")->fetch_assoc();
        jsonSuccess([
            'logged'        => true,
            'rev'           => $rev,
            'simScore'      => (int)($sortRow['sc'] ?? 0),
            'simDivertedKg' => (float)($sortRow['dv'] ?? 0),
        ]);
        break;

    // ─────────────── HEALTH CHECK ───────────────
    case 'health':
        jsonSuccess(['status' => 'ok', 'db' => 'mysql', 'version' => '1.0.0']);
        break;

    // ─────────────── UNKNOWN ACTION ───────────────
    default:
        jsonError("Unknown action: {$action}", 'UNKNOWN_ACTION', 400);
        break;
}
