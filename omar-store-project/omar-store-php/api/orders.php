<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode(file_get_contents('php://input'), true) ?? [];

if ($method === 'GET') {
    if (!empty($_GET['id'])) {
        $stmt = $conn->prepare('SELECT * FROM orders WHERE id = ?');
        $stmt->bind_param('i', $_GET['id']);
        $stmt->execute();
        $order = $stmt->get_result()->fetch_assoc();
        if (!$order) { send_error(404, 'Not found'); }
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
    $session_id = trim($input['session_id'] ?? '');
    $customer_name = trim($input['customer_name'] ?? '');
    $customer_email = trim($input['customer_email'] ?? '');
    $shipping_address = trim($input['shipping_address'] ?? '');

    if ($session_id === '') { send_error(400, 'session_id required'); }
    if ($customer_name === '') { send_error(400, 'customer_name required'); }
    if (!filter_var($customer_email, FILTER_VALIDATE_EMAIL)) { send_error(400, 'A valid customer_email is required'); }
    if ($shipping_address === '') { send_error(400, 'shipping_address required'); }

    $cart_stmt = $conn->prepare('SELECT id FROM carts WHERE session_id = ?');
    $cart_stmt->bind_param('s', $session_id);
    $cart_stmt->execute();
    $cart = $cart_stmt->get_result()->fetch_assoc();
    if (!$cart) { send_error(400, 'Cart not found'); }

    $items_stmt = $conn->prepare('SELECT ci.quantity, p.id, p.name, p.price, p.image_url FROM cart_items ci JOIN products p ON ci.product_id = p.id WHERE ci.cart_id = ?');
    $items_stmt->bind_param('i', $cart['id']);
    $items_stmt->execute();
    $cart_items = $items_stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    if (!$cart_items) { send_error(400, 'Cart is empty'); }

    $total = array_sum(array_map(fn($i) => $i['price'] * $i['quantity'], $cart_items));

    // Persist the order, its items, and the cart clearing atomically so a failure
    // partway through cannot leave a half-written order behind.
    $conn->begin_transaction();
    try {
        $order_stmt = $conn->prepare('INSERT INTO orders (total, customer_name, customer_email, shipping_address) VALUES (?, ?, ?, ?)');
        $order_stmt->bind_param('dsss', $total, $customer_name, $customer_email, $shipping_address);
        $order_stmt->execute();
        $order_id = $conn->insert_id;

        $item_stmt = $conn->prepare('INSERT INTO order_items (order_id, product_id, name, price, quantity, image_url) VALUES (?, ?, ?, ?, ?, ?)');
        foreach ($cart_items as $item) {
            $item_stmt->bind_param('iisdis', $order_id, $item['id'], $item['name'], $item['price'], $item['quantity'], $item['image_url']);
            $item_stmt->execute();
        }

        $del = $conn->prepare('DELETE FROM cart_items WHERE cart_id = ?');
        $del->bind_param('i', $cart['id']);
        $del->execute();

        $conn->commit();
    } catch (\Throwable $e) {
        $conn->rollback();
        throw $e;
    }

    http_response_code(201);
    echo json_encode(['id'=>$order_id,'status'=>'confirmed','total'=>$total,'customer_name'=>$customer_name,'customer_email'=>$customer_email,'shipping_address'=>$shipping_address,'items'=>$cart_items]);
} else {
    send_error(405, 'Method not allowed');
}
