-- Insert demo user
INSERT INTO users (full_name, email, password_hash, role)
VALUES ('Demo Seller', 'seller@marketsphere.com', 'demo_hash', 'seller')
ON CONFLICT (email) DO NOTHING;

-- Insert demo seller
INSERT INTO sellers (user_id, store_name, store_description, status)
SELECT id, 'Tech Store', 'Electronics and gadgets store', 'approved'
FROM users
WHERE email = 'seller@marketsphere.com'
ON CONFLICT (user_id) DO NOTHING;

-- Insert categories
INSERT INTO categories (name, slug, description)
VALUES
('Electronics', 'electronics', 'Electronic gadgets'),
('Fashion', 'fashion', 'Clothing and fashion'),
('Home & Living', 'home-living', 'Home essentials'),
('Beauty', 'beauty', 'Beauty products')
ON CONFLICT (slug) DO NOTHING;

-- Insert products
INSERT INTO products
(seller_id, category_id, name, slug, description, price, compare_at_price, sku, status)
SELECT
    s.id,
    c.id,
    p.name,
    p.slug,
    p.description,
    p.price,
    p.compare_at_price,
    p.sku,
    'active'
FROM sellers s
CROSS JOIN categories c
CROSS JOIN (
    VALUES
    ('Wireless Headphones', 'wireless-headphones', 'Premium wireless headphones', 2999.00, 3999.00, 'MS-P001', 'Electronics'),
    ('Smart Watch', 'smart-watch', 'Smart fitness watch', 1999.00, 2999.00, 'MS-P002', 'Electronics'),
    ('Running Shoes', 'running-shoes', 'Comfortable running shoes', 2499.00, 3499.00, 'MS-P003', 'Fashion'),
    ('Backpack', 'travel-backpack', 'Stylish travel backpack', 1499.00, 1999.00, 'MS-P004', 'Fashion'),
    ('Desk Lamp', 'desk-lamp', 'Modern LED desk lamp', 899.00, 1299.00, 'MS-P005', 'Home & Living')
) AS p(name, slug, description, price, compare_at_price, sku, category_name)
WHERE s.store_name = 'Tech Store'
AND c.name = p.category_name
ON CONFLICT (slug) DO NOTHING;

-- Insert inventory
INSERT INTO inventory (product_id, quantity)
SELECT id, 50
FROM products
ON CONFLICT (product_id) DO NOTHING;

SELECT 'Sample data inserted successfully!' AS message;