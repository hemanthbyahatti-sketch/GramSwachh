<?php
/**
 * GramSwachh – Database Connection & Schema Setup (XAMPP MySQL)
 * 
 * Connects to XAMPP's MySQL and creates all required tables on first run.
 */

if (file_exists(__DIR__ . '/config.local.php')) {
    require_once __DIR__ . '/config.local.php';
}

if (!defined('DB_HOST')) define('DB_HOST', getenv('DB_HOST') ?: '127.0.0.1');
if (!defined('DB_PORT')) define('DB_PORT', (int)(getenv('DB_PORT') ?: 3306));
if (!defined('DB_USER')) define('DB_USER', getenv('DB_USER') ?: 'root');
if (!defined('DB_PASS')) define('DB_PASS', getenv('DB_PASS') !== false ? getenv('DB_PASS') : '');
if (!defined('DB_NAME')) define('DB_NAME', getenv('DB_NAME') ?: 'gramswachh');

function getDB(): mysqli {
    static $db = null;
    if ($db !== null && $db->ping()) {
        return $db;
    }

    $db = new mysqli(DB_HOST, DB_USER, DB_PASS, '', DB_PORT);
    if ($db->connect_error) {
        http_response_code(500);
        die(json_encode([
            'ok' => false,
            'error' => 'MySQL connection failed: ' . $db->connect_error,
            'code' => 'DB_CONNECT_FAIL'
        ]));
    }

    // Create database if it doesn't exist
    $db->query("CREATE DATABASE IF NOT EXISTS `" . DB_NAME . "` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    $db->select_db(DB_NAME);
    $db->set_charset('utf8mb4');

    // Run schema migrations
    createSchema($db);

    return $db;
}

function createSchema(mysqli $db): void {
    // ── Sync revision tracker ──
    $db->query("CREATE TABLE IF NOT EXISTS `sync_meta` (
        `id`  INT PRIMARY KEY DEFAULT 1,
        `rev` INT NOT NULL DEFAULT 0
    ) ENGINE=InnoDB");
    $db->query("INSERT IGNORE INTO `sync_meta` (`id`, `rev`) VALUES (1, 0)");

    // ── Users / Accounts ──
    $db->query("CREATE TABLE IF NOT EXISTS `users` (
        `id`           INT AUTO_INCREMENT PRIMARY KEY,
        `username`     VARCHAR(100) NOT NULL UNIQUE,
        `password`     VARCHAR(255) NOT NULL,
        `name`         VARCHAR(200) NOT NULL DEFAULT '',
        `role`         VARCHAR(100) NOT NULL DEFAULT 'Farmer',
        `phone`        VARCHAR(20)  NOT NULL DEFAULT '',
        `ward`         VARCHAR(50)  NOT NULL DEFAULT 'Ward 1',
        `house`        VARCHAR(50)  NOT NULL DEFAULT '',
        `account_type` ENUM('villager','admin','collector') NOT NULL DEFAULT 'villager',
        `points`       INT NOT NULL DEFAULT 0,
        `lang`         VARCHAR(5) NOT NULL DEFAULT 'en',
        `created_at`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB");

    // ── Pickup Requests ──
    $db->query("CREATE TABLE IF NOT EXISTS `pickups` (
        `id`          VARCHAR(30) PRIMARY KEY,
        `user_id`     INT NOT NULL DEFAULT 0,
        `resident`    VARCHAR(200) NOT NULL DEFAULT '',
        `ward`        VARCHAR(50)  NOT NULL DEFAULT '',
        `house`       VARCHAR(50)  NOT NULL DEFAULT '',
        `category`    VARCHAR(100) NOT NULL DEFAULT '',
        `bin`         VARCHAR(20)  NOT NULL DEFAULT 'Green',
        `weight`      DECIMAL(10,2) NOT NULL DEFAULT 0,
        `mode`        VARCHAR(50)  NOT NULL DEFAULT 'Doorstep Pickup',
        `assigned_to` VARCHAR(100) NOT NULL DEFAULT 'Unassigned',
        `status`      VARCHAR(30)  NOT NULL DEFAULT 'Pending',
        `created_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB");

    // ── Dumping Complaints ──
    $db->query("CREATE TABLE IF NOT EXISTS `complaints` (
        `id`         VARCHAR(30) PRIMARY KEY,
        `user_id`    INT NOT NULL DEFAULT 0,
        `ward`       VARCHAR(50)  NOT NULL DEFAULT '',
        `location`   VARCHAR(300) NOT NULL DEFAULT '',
        `description` TEXT,
        `photo`      VARCHAR(500) NOT NULL DEFAULT '',
        `status`     VARCHAR(30)  NOT NULL DEFAULT 'Open',
        `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB");

    // ── Processing / Recovery Logs ──
    $db->query("CREATE TABLE IF NOT EXISTS `processing_logs` (
        `id`         INT AUTO_INCREMENT PRIMARY KEY,
        `facility`   VARCHAR(200) NOT NULL DEFAULT '',
        `input_kg`   DECIMAL(10,2) NOT NULL DEFAULT 0,
        `output_kg`  DECIMAL(10,2) NOT NULL DEFAULT 0,
        `product`    VARCHAR(200) NOT NULL DEFAULT '',
        `created_at` DATE NOT NULL
    ) ENGINE=InnoDB");

    // ── Waste Guide Items (CMS) ──
    $db->query("CREATE TABLE IF NOT EXISTS `guide_items` (
        `id`          VARCHAR(30) PRIMARY KEY,
        `name_en`     VARCHAR(200) NOT NULL DEFAULT '',
        `name_hi`     VARCHAR(200) NOT NULL DEFAULT '',
        `bin`         VARCHAR(20)  NOT NULL DEFAULT 'Green',
        `icon`        VARCHAR(10)  NOT NULL DEFAULT '♻️',
        `instruction` TEXT,
        `created_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB");

    // ── Broadcasts ──
    $db->query("CREATE TABLE IF NOT EXISTS `broadcasts` (
        `id`         INT AUTO_INCREMENT PRIMARY KEY,
        `message`    TEXT NOT NULL,
        `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB");

    // ── Point Transactions ──
    $db->query("CREATE TABLE IF NOT EXISTS `point_transactions` (
        `id`          INT AUTO_INCREMENT PRIMARY KEY,
        `user_id`     INT NOT NULL DEFAULT 0,
        `type`        ENUM('earned','withdrawn') NOT NULL DEFAULT 'earned',
        `points`      INT NOT NULL DEFAULT 0,
        `rupee_value` DECIMAL(10,2) NOT NULL DEFAULT 0,
        `method`      VARCHAR(100) NOT NULL DEFAULT '',
        `account_ref` VARCHAR(200) NOT NULL DEFAULT '',
        `description` TEXT,
        `status`      VARCHAR(30)  NOT NULL DEFAULT 'Credited',
        `created_at`  DATE NOT NULL
    ) ENGINE=InnoDB");

    // ── Sorting Game Logs ──
    $db->query("CREATE TABLE IF NOT EXISTS `sorting_logs` (
        `id`              INT AUTO_INCREMENT PRIMARY KEY,
        `user_id`         INT NOT NULL DEFAULT 0,
        `delta_score`     INT NOT NULL DEFAULT 0,
        `delta_diverted`  DECIMAL(10,2) NOT NULL DEFAULT 0,
        `bin`             VARCHAR(20) NOT NULL DEFAULT '',
        `item_name`       VARCHAR(100) NOT NULL DEFAULT '',
        `created_at`      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB");

    // ── Wards (reference data) ──
    $db->query("CREATE TABLE IF NOT EXISTS `wards` (
        `id`   INT AUTO_INCREMENT PRIMARY KEY,
        `name` VARCHAR(50) NOT NULL UNIQUE,
        `rate` INT NOT NULL DEFAULT 80
    ) ENGINE=InnoDB");

    // ── App Settings (compost bags stock, etc.) ──
    $db->query("CREATE TABLE IF NOT EXISTS `app_settings` (
        `key`   VARCHAR(50) PRIMARY KEY,
        `value` VARCHAR(500) NOT NULL DEFAULT ''
    ) ENGINE=InnoDB");
    $db->query("INSERT IGNORE INTO `app_settings` (`key`, `value`) VALUES ('compost_bags', '42')");

    // ── Seed default demo users ──
    $check = $db->query("SELECT COUNT(*) AS cnt FROM `users`");
    $row = $check->fetch_assoc();
    if ((int)$row['cnt'] === 0) {
        seedDefaults($db);
    }
}

function seedDefaults(mysqli $db): void {
    // Demo villager
    $hash1 = password_hash('Village@123', PASSWORD_BCRYPT);
    $db->query("INSERT INTO `users` (`username`, `password`, `name`, `role`, `phone`, `ward`, `house`, `account_type`, `points`)
                VALUES ('ramesh', '{$hash1}', 'Ramesh Kumar', 'Farmer', '9876543210', 'Ward 3', 'H-304', 'villager', 240)");

    // Demo admin
    $hash2 = password_hash('Panchayat@123', PASSWORD_BCRYPT);
    $db->query("INSERT INTO `users` (`username`, `password`, `name`, `role`, `phone`, `ward`, `house`, `account_type`, `points`)
                VALUES ('admin', '{$hash2}', 'Gram Sarpanch (Admin)', 'Panchayat Officer', '9876543211', 'All Wards', 'Panchayat Bhavan', 'admin', 0)");

    // Seed wards
    $wards = [
        ['Ward 1', 92], ['Ward 2', 65], ['Ward 3', 88],
        ['Ward 4', 74], ['Ward 5', 81]
    ];
    $stmt = $db->prepare("INSERT IGNORE INTO `wards` (`name`, `rate`) VALUES (?, ?)");
    foreach ($wards as [$name, $rate]) {
        $stmt->bind_param('si', $name, $rate);
        $stmt->execute();
    }

    // Seed default pickup requests
    $pickups = [
        ['REQ-101', 1, 'Ramesh Kumar',   'Ward 3', 'H-304', 'Household Organic (Wet)',  'Green', 12, 'Doorstep Pickup',     'Tractor-GP1', 'Collected'],
        ['REQ-102', 1, 'Ramesh Kumar',   'Ward 3', 'H-304', 'Agricultural & Livestock', 'Brown', 20, 'Community Drop-off Bin', 'Tractor-GP2', 'Pending'],
        ['REQ-103', 1, 'Ramesh Kumar',   'Ward 3', 'H-304', 'Recyclable Dry Waste',    'Blue',  10, 'Doorstep Pickup',     'Tractor-GP1', 'Collected'],
        ['REQ-104', 1, 'Lakshmi Devi',   'Ward 1', 'H-112', 'Sanitary & Biomedical',   'Black',  3, 'Doorstep Pickup',     'Unassigned',  'Pending'],
        ['REQ-105', 1, 'Suresh Patil',   'Ward 2', 'H-205', 'Hazardous & E-Waste',     'Red',    4, 'Community Drop-off Bin', 'Tractor-GP1', 'Collected'],
    ];
    foreach ($pickups as $p) {
        $id=$p[0]; $uid=(int)$p[1]; $res=$db->real_escape_string($p[2]); $w=$p[3]; $h=$p[4];
        $cat=$db->real_escape_string($p[5]); $bin=$p[6]; $wt=(float)$p[7]; $mode=$db->real_escape_string($p[8]);
        $at=$db->real_escape_string($p[9]); $st=$p[10];
        $db->query("INSERT IGNORE INTO `pickups` (`id`,`user_id`,`resident`,`ward`,`house`,`category`,`bin`,`weight`,`mode`,`assigned_to`,`status`,`created_at`) VALUES ('{$id}',{$uid},'{$res}','{$w}','{$h}','{$cat}','{$bin}',{$wt},'{$mode}','{$at}','{$st}', NOW())");
    }

    // Seed complaints
    $db->query("INSERT IGNORE INTO `complaints` (`id`, `user_id`, `ward`, `location`, `description`, `photo`, `status`)
                VALUES ('CMP-11', 1, 'Ward 2', 'Haat Road', 'Large mixed unsegregated garbage pile near weekly market area', '', 'Open')");
    $db->query("INSERT IGNORE INTO `complaints` (`id`, `user_id`, `ward`, `location`, `description`, `photo`, `status`)
                VALUES ('CMP-12', 1, 'Ward 4', 'Canal Bank', 'Plastic bags and waste thrown into irrigation canal', '', 'In Progress')");

    // Seed processing logs
    $db->query("INSERT IGNORE INTO `processing_logs` (`facility`, `input_kg`, `output_kg`, `product`, `created_at`)
                VALUES ('Village Compost Pit', 500, 180, 'Organic Compost', CURDATE())");
    $db->query("INSERT IGNORE INTO `processing_logs` (`facility`, `input_kg`, `output_kg`, `product`, `created_at`)
                VALUES ('Community Biogas Unit', 350, 120, 'Biogas + Slurry', CURDATE())");
    $db->query("INSERT IGNORE INTO `processing_logs` (`facility`, `input_kg`, `output_kg`, `product`, `created_at`)
                VALUES ('Taluk Recycling Center', 200, 170, 'Recycled Material', CURDATE())");

    // Seed point transactions for demo user
    $db->query("INSERT INTO `point_transactions` (`user_id`, `type`, `points`, `rupee_value`, `method`, `account_ref`, `description`, `status`, `created_at`)
                VALUES (1, 'earned', 40, 20, 'Pickup Verified', 'REQ-105', 'Verified Hazardous E-Waste Pickup (4 kg)', 'Credited', '2026-11-27')");
    $db->query("INSERT INTO `point_transactions` (`user_id`, `type`, `points`, `rupee_value`, `method`, `account_ref`, `description`, `status`, `created_at`)
                VALUES (1, 'earned', 100, 50, 'Pickup Verified', 'REQ-103', 'Verified Recyclable Dry Waste Pickup (10 kg)', 'Credited', '2026-11-26')");
    $db->query("INSERT INTO `point_transactions` (`user_id`, `type`, `points`, `rupee_value`, `method`, `account_ref`, `description`, `status`, `created_at`)
                VALUES (1, 'earned', 100, 50, 'Segregation Bonus', 'H-304', 'Household Source Segregation Registration Bonus', 'Credited', '2026-11-25')");

    // Seed broadcasts
    $db->query("INSERT INTO `broadcasts` (`message`, `created_at`) VALUES ('🚜 Ward 3 collection rescheduled to Thursday 7 AM due to festival.', NOW())");

    // Bump sync revision
    $db->query("UPDATE `sync_meta` SET `rev` = 1 WHERE `id` = 1");
}

function bumpRev(mysqli $db): int {
    $db->query("UPDATE `sync_meta` SET `rev` = `rev` + 1 WHERE `id` = 1");
    $res = $db->query("SELECT `rev` FROM `sync_meta` WHERE `id` = 1");
    return (int)$res->fetch_assoc()['rev'];
}

function getSetting(mysqli $db, string $key, string $default = ''): string {
    $stmt = $db->prepare("SELECT `value` FROM `app_settings` WHERE `key` = ?");
    $stmt->bind_param('s', $key);
    $stmt->execute();
    $r = $stmt->get_result()->fetch_assoc();
    return $r ? $r['value'] : $default;
}

function setSetting(mysqli $db, string $key, string $value): void {
    $stmt = $db->prepare("INSERT INTO `app_settings` (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)");
    $stmt->bind_param('ss', $key, $value);
    $stmt->execute();
}
