<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode(file_get_contents('php://input'), true) ?? [];

if ($method === 'GET') {
    // Listing/reading orders exposes customer PII (name, email, address) and must be admin-only.
    require_admin();
    if (!empty($_GET['id'])) {
        $order_id = intval($_GET['id']);
        $stmt = $conn->prepare('SELECT * FROM orders WHERE id = ?');
        $stmt->bind_param('i', $order_id);
        $stmt->execute();
        $order = $stmt->get_result()->fetch_assoc();
        if (!$order) { http_response_code(404); echo json_encode(['error'=>'Not found']); exit(); }
        $items_stmt = $conn->prepare('SELECT * FROM order_items WHERE order_id = ?');
        $items_stmt->bind_param('i', $order['id']);
        $items_stmt->execute();
        $items = $items_stmt->get_result()->fetch_all(MYSQLI_ASSOC);
        $order['items'] = $items;
        echo json_encode($order);
    } else {
        $result = $conn->query('SELECT * FROM orders ORDER BY created_at DESC');
        $orders = [];
        while ($row = $result->fetch_assoc()) {
            $items_stmt = $conn->prepare('SELECT * FROM order_items WHERE order_id = ?');
            $items_stmt->bind_param('i', $row['id']);
            $items_stmt->execute();
            $row['items'] = $items_stmt->get_result()->fetch_all(MYSQLI_ASSOC);
            $orders[] = $row;
        }
        echo json_encode($orders);
    }
} elseif ($method === 'POST') {
    $session_id = $input['session_id'] ?? '';
    $customer_name = $input['customer_name'] ?? '';
    $customer_email = $input['customer_email'] ?? '';
    $shipping_address = $input['shipping_address'] ?? '';

    if (trim($customer_name) === '' || trim($shipping_address) === '' ||
        !filter_var($customer_email, FILTER_VALIDATE_EMAIL)) {
        http_response_code(400);
        echo json_encode(['error' => 'Valid customer_name, customer_email and shipping_address are required']);
        exit();
    }

    $cart_stmt = $conn->prepare('SELECT id FROM carts WHERE session_id = ?');
    $cart_stmt->bind_param('s', $session_id);
    $cart_stmt->execute();
    $cart = $cart_stmt->get_result()->fetch_assoc();
    if (!$cart) { http_response_code(400); echo json_encode(['error'=>'Cart not found']); exit(); }

    $items_stmt = $conn->prepare('SELECT ci.quantity, p.id, p.name, p.price, p.image_url FROM cart_items ci JOIN products p ON ci.product_id = p.id WHERE ci.cart_id = ?');
    $items_stmt->bind_param('i', $cart['id']);
    $items_stmt->execute();
    $cart_items = $items_stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    if (!$cart_items) { http_response_code(400); echo json_encode(['error'=>'Cart is empty']); exit(); }

    $total = array_sum(array_map(fn($i) => $i['price'] * $i['quantity'], $cart_items));

    $order_stmt = $conn->prepare('INSERT INTO orders (total, customer_name, customer_email, shipping_address) VALUES (?, ?, ?, ?)');
    $order_stmt->bind_param('dsss', $total, $customer_name, $customer_email, $shipping_address);
    $order_stmt->execute();
    $order_id = $conn->insert_id;

    foreach ($cart_items as $item) {
        $item_stmt = $conn->prepare('INSERT INTO order_items (order_id, product_id, name, price, quantity, image_url) VALUES (?, ?, ?, ?, ?, ?)');
        $item_stmt->bind_param('iisdis', $order_id, $item['id'], $item['name'], $item['price'], $item['quantity'], $item['image_url']);
        $item_stmt->execute();
    }

    $del = $conn->prepare('DELETE FROM cart_items WHERE cart_id = ?');
    $del->bind_param('i', $cart['id']);
    $del->execute();

    http_response_code(201);
    echo json_encode(['id'=>$order_id,'status'=>'confirmed','total'=>$total,'customer_name'=>$customer_name,'customer_email'=>$customer_email,'shipping_address'=>$shipping_address,'items'=>$cart_items]);
}
