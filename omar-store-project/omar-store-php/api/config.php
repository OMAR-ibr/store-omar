<?php
define('DB_HOST', getenv('DB_HOST') ?: 'localhost');
define('DB_USER', getenv('DB_USER') ?: 'root');
define('DB_PASS', getenv('DB_PASS') ?: '');
define('DB_NAME', getenv('DB_NAME') ?: 'omar_store');

$conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
if ($conn->connect_error) {
    http_response_code(500);
    die(json_encode(['error' => 'Database connection failed']));
}
$conn->set_charset('utf8mb4');

header('Content-Type: application/json');

// Restrict CORS to an explicit allowlist (comma-separated origins in ALLOWED_ORIGINS).
// If unset, no cross-origin access is granted (same-origin requests still work).
$allowed_origins = array_filter(array_map('trim', explode(',', getenv('ALLOWED_ORIGINS') ?: '')));
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin && in_array($origin, $allowed_origins, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-Admin-Token');
}
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit(); }

/**
 * Guards admin-only endpoints. Requires the X-Admin-Token request header to match
 * the ADMIN_API_TOKEN environment variable. Exits with 401/403 when unauthorized.
 */
function require_admin() {
    $expected = getenv('ADMIN_API_TOKEN') ?: '';
    if ($expected === '') {
        http_response_code(403);
        echo json_encode(['error' => 'Admin access is not configured']);
        exit();
    }
    $provided = $_SERVER['HTTP_X_ADMIN_TOKEN'] ?? '';
    if (!hash_equals($expected, $provided)) {
        http_response_code(401);
        echo json_encode(['error' => 'Unauthorized']);
        exit();
    }
}
