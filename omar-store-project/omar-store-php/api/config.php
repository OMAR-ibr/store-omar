<?php
define('DB_HOST', 'localhost');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_NAME', 'omar_store');

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit(); }

// Do not leak internal error details to clients, but never fail silently either:
// log the real cause server-side and return a generic JSON error with a 500 status.
ini_set('display_errors', '0');
error_reporting(E_ALL);

function send_error(int $status, string $message): void {
    http_response_code($status);
    echo json_encode(['error' => $message]);
    exit();
}

// Ensure that any uncaught exception or fatal error is propagated to the client as
// a well-formed JSON response instead of an empty body or a stray HTML error page.
set_exception_handler(function (\Throwable $e): void {
    error_log('Unhandled exception: ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
    send_error(500, 'Internal server error');
});

register_shutdown_function(function (): void {
    $err = error_get_last();
    if ($err !== null && in_array($err['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR], true)) {
        error_log('Fatal error: ' . $err['message'] . ' in ' . $err['file'] . ':' . $err['line']);
        if (!headers_sent()) {
            send_error(500, 'Internal server error');
        }
    }
});

// Make mysqli throw exceptions on failure so query/statement errors surface through
// the handlers above instead of returning false and being silently ignored.
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

try {
    $conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
} catch (\mysqli_sql_exception $e) {
    error_log('Database connection failed: ' . $e->getMessage());
    send_error(500, 'Database connection failed');
}
$conn->set_charset('utf8mb4');
