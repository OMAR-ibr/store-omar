-- Omar Store Database Schema
-- Run this file in your MySQL/phpMyAdmin to set up the database

CREATE DATABASE IF NOT EXISTS omar_store CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE omar_store;

CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  image_url VARCHAR(500)
);

CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  original_price DECIMAL(10,2),
  stock INT NOT NULL DEFAULT 0,
  image_url VARCHAR(500),
  category_id INT NOT NULL,
  brand VARCHAR(100),
  rating DECIMAL(3,2),
  review_count INT DEFAULT 0,
  is_featured TINYINT(1) DEFAULT 0,
  badge VARCHAR(50),
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

CREATE TABLE IF NOT EXISTS carts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  session_id VARCHAR(100) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cart_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  cart_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  status VARCHAR(50) NOT NULL DEFAULT 'confirmed',
  total DECIMAL(10,2) NOT NULL,
  customer_name VARCHAR(200),
  customer_email VARCHAR(200),
  shipping_address TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  name VARCHAR(200) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  quantity INT NOT NULL,
  image_url VARCHAR(500),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

-- Seed Categories
INSERT INTO categories (name, slug, description, image_url) VALUES
('Smartphones', 'smartphones', 'Latest smartphones and mobile devices', 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400'),
('Laptops', 'laptops', 'Powerful laptops for work and gaming', 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400'),
('Audio', 'audio', 'Headphones, speakers and audio gear', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400'),
('Cameras', 'cameras', 'Digital cameras and photography equipment', 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=400'),
('Gaming', 'gaming', 'Consoles, controllers and gaming accessories', 'https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=400'),
('Tablets', 'tablets', 'Tablets and e-readers', 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=400'),
('Accessories', 'accessories', 'Cables, chargers and tech accessories', 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=400');

-- Seed Products
INSERT INTO products (name, description, price, original_price, stock, image_url, category_id, brand, rating, review_count, is_featured, badge) VALUES
('iPhone 15 Pro', 'The most powerful iPhone ever with titanium design and A17 Pro chip.', 999.00, 1099.00, 42, 'images/iphone-15-pro.png', 1, 'Apple', 4.8, 2341, 1, 'Bestseller'),
('Samsung Galaxy S24 Ultra', 'The ultimate Galaxy experience with built-in S Pen and 200MP camera.', 1199.00, NULL, 28, 'images/samsung-s24-ultra.jpg', 1, 'Samsung', 4.7, 1892, 1, 'New'),
('Google Pixel 8 Pro', 'Google''s most advanced Pixel with Tensor G3 chip and AI features.', 799.00, 899.00, 55, 'https://images.unsplash.com/photo-1536813568536-d6d4fc5b5cdd?w=400', 1, 'Google', 4.6, 987, 0, 'Sale'),
('MacBook Pro 16" M3', 'The world''s best pro laptop with M3 Max chip and up to 22 hours battery.', 2499.00, 2799.00, 18, 'images/macbook-pro.jpg', 2, 'Apple', 4.9, 3102, 1, 'Bestseller'),
('Dell XPS 15', 'Premium ultrabook with OLED display and Intel Core Ultra 9.', 1799.00, NULL, 24, 'images/dell-xps.jpg', 2, 'Dell', 4.6, 1234, 1, NULL),
('Sony WH-1000XM5', 'Industry-leading noise cancelling with exceptional sound quality.', 349.00, 399.00, 89, 'images/sony-headphones.jpg', 3, 'Sony', 4.8, 5672, 1, 'Bestseller'),
('Apple AirPods Pro (2nd Gen)', 'Active noise cancellation with Adaptive Transparency and USB-C.', 249.00, NULL, 134, 'images/airpods-pro.jpg', 3, 'Apple', 4.7, 8912, 1, NULL),
('Sony Alpha A7 IV', 'Full-frame mirrorless camera with 33MP sensor and 4K60 video.', 2499.00, NULL, 12, 'images/sony-camera.jpg', 4, 'Sony', 4.9, 2341, 1, NULL),
('PlayStation 5', 'Next-gen gaming with lightning-fast SSD and DualSense controller.', 499.00, NULL, 8, 'images/ps5.jpg', 5, 'Sony', 4.9, 12340, 1, 'Low Stock'),
('Xbox Series X', '4K gaming at 120fps with the world''s most powerful console.', 499.00, NULL, 14, 'https://images.unsplash.com/photo-1621259182978-fbf93132d53d?w=400', 5, 'Microsoft', 4.8, 9870, 1, NULL),
('Nintendo Switch OLED', 'Upgraded OLED screen with versatile play modes and online play.', 349.00, NULL, 67, 'https://images.unsplash.com/photo-1578303512597-81e6cc155b3e?w=400', 5, 'Nintendo', 4.7, 7654, 1, NULL),
('iPad Pro 12.9" M4', 'The most advanced iPad ever with M4 chip and Ultra Retina XDR display.', 1099.00, NULL, 29, 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=400', 6, 'Apple', 4.8, 4321, 1, 'New'),
('Anker 100W GaN Charger', 'Compact 4-port GaN charger that powers all your devices simultaneously.', 49.99, 59.99, 245, 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=400', 7, 'Anker', 4.7, 8901, 0, 'Sale'),
('ASUS ROG Zephyrus G14', 'Ultra-slim gaming laptop with AMD Ryzen 9 and RTX 4060.', 1399.00, 1599.00, 31, 'https://images.unsplash.com/photo-1603302576837-37561b2e2302?w=400', 2, 'ASUS', 4.7, 876, 0, 'Sale'),
('Bose QuietComfort 45', 'Legendary comfort and quiet with world-class noise cancellation.', 279.00, 329.00, 62, 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=400', 3, 'Bose', 4.6, 3201, 0, 'Sale');
