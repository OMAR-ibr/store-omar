<?php
require_once 'config.php';

session_start();
$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode(file_get_contents('php://input'), true) ?? [];
$session_id = $_GET['session_id'] ?? $input['session_id'] ?? '';

if (!$session_id) { send_error(400, 'session_id required'); }

function getOrCreateCart($conn, $session_id) {
    $stmt = $conn->prepare('SELECT id FROM carts WHERE session_id = ?');
    $stmt->bind_param('s', $session_id);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if ($row) return $row['id'];
    $stmt2 = $conn->prepare('INSERT INTO carts (session_id) VALUES (?)');
    $stmt2->bind_param('s', $session_id);
    $stmt2->execute();
    return $conn->insert_id;
}

function getCart($conn, $session_id, $cart_id) {
    $stmt = $conn->prepare('SELECT ci.quantity, p.id AS product_id, p.name, p.price, p.original_price, p.image_url, p.stock FROM cart_items ci JOIN products p ON ci.product_id = p.id WHERE ci.cart_id = ?');
    $stmt->bind_param('i', $cart_id);
    $stmt->execute();
    $result = $stmt->get_result();
    $items = [];
    $total = 0;
    $count = 0;
    while ($row = $result->fetch_assoc()) {
        $total += $row['price'] * $row['quantity'];
        $count += $row['quantity'];
        $items[] = ['product_id'=>(int)$row['product_id'],'name'=>$row['name'],'price'=>(float)$row['price'],'original_price'=>$row['original_price']?(float)$row['original_price']:null,'quantity'=>(int)$row['quantity'],'image_url'=>$row['image_url'],'stock'=>(int)$row['stock']];
    }
    return ['session_id'=>$session_id,'items'=>$items,'total'=>round($total,2),'item_count'=>$count];
}

$cart_id = getOrCreateCart($conn, $session_id);

if ($method === 'GET') {
    echo json_encode(getCart($conn, $session_id, $cart_id));
} elseif ($method === 'POST') {
    $product_id = (int)($input['product_id'] ?? 0);
    $quantity = (int)($input['quantity'] ?? 1);
    if ($product_id <= 0) { send_error(400, 'A valid product_id is required'); }
    if ($quantity <= 0) { send_error(400, 'quantity must be greater than 0'); }

    // Verify the product exists before inserting so we return a clear 404 instead of
    // surfacing a foreign-key violation as an opaque 500.
    $prod = $conn->prepare('SELECT id FROM products WHERE id = ?');
    $prod->bind_param('i', $product_id);
    $prod->execute();
    if (!$prod->get_result()->fetch_assoc()) { send_error(404, 'Product not found'); }

    $check = $conn->prepare('SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ?');
    $check->bind_param('ii', $cart_id, $product_id);
    $check->execute();
    $existing = $check->get_result()->fetch_assoc();
    if ($existing) {
        $new_qty = $existing['quantity'] + $quantity;
        $upd = $conn->prepare('UPDATE cart_items SET quantity = ? WHERE id = ?');
        $upd->bind_param('ii', $new_qty, $existing['id']);
        $upd->execute();
    } else {
        $ins = $conn->prepare('INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, ?)');
        $ins->bind_param('iii', $cart_id, $product_id, $quantity);
        $ins->execute();
    }
    echo json_encode(getCart($conn, $session_id, $cart_id));
} elseif ($method === 'PUT') {
    $product_id = (int)($input['product_id'] ?? 0);
    $quantity = (int)($input['quantity'] ?? 0);
    if ($quantity <= 0) {
        $del = $conn->prepare('DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?');
        $del->bind_param('ii', $cart_id, $product_id);
        $del->execute();
    } else {
        $upd = $conn->prepare('UPDATE cart_items SET quantity = ? WHERE cart_id = ? AND product_id = ?');
        $upd->bind_param('iii', $quantity, $cart_id, $product_id);
        $upd->execute();
    }
    echo json_encode(getCart($conn, $session_id, $cart_id));
} elseif ($method === 'DELETE') {
    $product_id = (int)($input['product_id'] ?? 0);
    $del = $conn->prepare('DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?');
    $del->bind_param('ii', $cart_id, $product_id);
    $del->execute();
    echo json_encode(getCart($conn, $session_id, $cart_id));
} else {
    send_error(405, 'Method not allowed');
}
