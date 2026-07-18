<?php
define('DB_HOST', 'localhost');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_NAME', 'omar_store');

// Send a JSON response and stop execution.
function json_response($data, int $code = 200): void {
    http_response_code($code);
    echo json_encode($data);
    exit();
}

// Send a JSON error response and stop execution.
function json_error(string $message, int $code = 400): void {
    json_response(['error' => $message], $code);
}

// Look up a cart id by session, or null if none exists.
function find_cart_id(mysqli $conn, string $session_id): ?int {
    $stmt = $conn->prepare('SELECT id FROM carts WHERE session_id = ?');
    $stmt->bind_param('s', $session_id);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    return $row ? (int)$row['id'] : null;
}

$conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
if ($conn->connect_error) {
    json_error('Database connection failed', 500);
}
$conn->set_charset('utf8mb4');

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit(); }
