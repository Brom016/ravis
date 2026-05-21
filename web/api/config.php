<?php
/**
 * Konfigurasi Database & API
 * Sistem Deteksi Kerusakan Jalan
 */

// Database configuration
// NOTE untuk cPanel: DB_USER harus pakai prefix username cPanel (contoh: bromoweb_argo, BUKAN argo saja)
// DB_NAME juga biasanya pakai prefix (contoh: bromoweb_namadatabase)
define('DB_HOST', 'localhost');
define('DB_NAME', 'bromoweb_road_crack_detection');
define('DB_USER', 'bromoweb_argo');
define('DB_PASS', 'Iwaktempek12345');
define('DB_CHARSET', 'utf8mb4');

// API configuration
define('CORS_ORIGIN', '*');
define('MAX_UPLOAD_SIZE', 100 * 1024 * 1024); // 100 MB
define('UPLOAD_DIR', __DIR__ . '/../uploads/');
define('ALLOWED_EXTENSIONS', ['mp4', 'avi', 'mov', 'mkv', 'jpg', 'jpeg', 'png']);

// Response helpers
function json_response($data, $code = 200) {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit;
}

function error_response($message, $code = 400) {
    json_response([
        'status' => 'error',
        'message' => $message,
    ], $code);
}

function success_response($data = []) {
    json_response(array_merge(['status' => 'success'], $data));
}

// CORS headers
header('Access-Control-Allow-Origin: ' . CORS_ORIGIN);
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Database connection
function get_db() {
    static $pdo = null;
    if ($pdo === null) {
        try {
            $dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=" . DB_CHARSET;
            $pdo = new PDO($dsn, DB_USER, DB_PASS, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
        } catch (PDOException $e) {
            error_response('Database connection failed: ' . $e->getMessage(), 500);
        }
    }
    return $pdo;
}
