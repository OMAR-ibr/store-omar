<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $where = [];
    $params = [];
    $types = '';

    if (!empty($_GET['category_id'])) {
        $where[] = 'p.category_id = ?';
        $params[] = intval($_GET['category_id']);
        $types .= 'i';
    }
    if (!empty($_GET['search'])) {
        $where[] = 'p.name LIKE ?';
        $params[] = '%' . $_GET['search'] . '%';
        $types .= 's';
    }
    if (!empty($_GET['in_stock'])) {
        $where[] = 'p.stock > 0';
    }
    if (!empty($_GET['featured'])) {
        $where[] = 'p.is_featured = 1';
    }

    $sql = 'SELECT p.*, c.name AS category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id';
    if ($where) $sql .= ' WHERE ' . implode(' AND ', $where);
    $sql .= ' ORDER BY p.is_featured DESC, p.id DESC';

    $stmt = $conn->prepare($sql);
    if ($params) $stmt->bind_param($types, ...$params);
    $stmt->execute();
    $result = $stmt->get_result();

    $products = [];
    while ($row = $result->fetch_assoc()) {
        $products[] = [
            'id' => (int)$row['id'],
            'name' => $row['name'],
            'description' => $row['description'],
            'price' => (float)$row['price'],
            'original_price' => $row['original_price'] ? (float)$row['original_price'] : null,
            'stock' => (int)$row['stock'],
            'image_url' => $row['image_url'],
            'category_id' => (int)$row['category_id'],
            'category_name' => $row['category_name'],
            'brand' => $row['brand'],
            'rating' => $row['rating'] ? (float)$row['rating'] : null,
            'review_count' => (int)$row['review_count'],
            'is_featured' => (bool)$row['is_featured'],
            'badge' => $row['badge'],
        ];
    }
    echo json_encode($products);
} else {
    send_error(405, 'Method not allowed');
}
