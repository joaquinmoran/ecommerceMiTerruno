-- =============================================================
-- WinesAPI — Seed inicial
-- Ejecutar DESPUÉS de schema.sql
-- Contraseña del admin: Admin123!  (bcrypt hash de 12 rounds)
-- =============================================================

-- Admin user
INSERT INTO users (email, password_hash, first_name, last_name, role)
VALUES (
  'admin@winesapi.com',
  '$2a$12$cSW2oYi6JK46693ixtrId.T0sQyJ5JtW2fGGvDdAlcwZhTYevAjs6',
  'Admin',
  'WinesAPI',
  'admin'
) ON CONFLICT (email) DO NOTHING;

-- Categories
INSERT INTO categories (name, slug, description) VALUES
  ('Vinos Tintos',  'vinos-tintos',  'Vinos elaborados con uvas tintas'),
  ('Vinos Blancos', 'vinos-blancos', 'Vinos elaborados con uvas blancas'),
  ('Vinos Rosados', 'vinos-rosados', 'Vinos de color rosado'),
  ('Espumantes',    'espumantes',    'Champagne, Cava, Prosecco y espumantes nacionales'),
  ('Vinos Dulces',  'vinos-dulces',  'Vinos de postre y semidulces')
ON CONFLICT (slug) DO NOTHING;

-- Sample products
WITH cat AS (SELECT id FROM categories WHERE slug = 'vinos-tintos' LIMIT 1)
INSERT INTO products
  (name, description, price, stock, category_id, winery, grape_variety, region, country, vintage_year, alcohol_content, volume_ml, sku)
SELECT
  'Malbec Reserva',
  'Malbec de alta gama con 12 meses de crianza en roble francés. Notas de ciruela, chocolate y especias.',
  2800.00, 50,
  cat.id,
  'Bodega Norton', 'Malbec', 'Mendoza', 'Argentina', 2021, 14.5, 750, 'BN-MAL-2021'
FROM cat
ON CONFLICT DO NOTHING;

WITH cat AS (SELECT id FROM categories WHERE slug = 'vinos-blancos' LIMIT 1)
INSERT INTO products
  (name, description, price, stock, category_id, winery, grape_variety, region, country, vintage_year, alcohol_content, volume_ml, sku)
SELECT
  'Torrontés Premium',
  'Torrontés aromático y floral, ideal para mariscos y quesos frescos.',
  1800.00, 40,
  cat.id,
  'Clos de los Siete', 'Torrontés', 'Salta', 'Argentina', 2022, 13.0, 750, 'CDS-TOR-2022'
FROM cat
ON CONFLICT DO NOTHING;

WITH cat AS (SELECT id FROM categories WHERE slug = 'espumantes' LIMIT 1)
INSERT INTO products
  (name, description, price, stock, category_id, winery, grape_variety, region, country, vintage_year, alcohol_content, volume_ml, sku)
SELECT
  'Brut Nature Extra',
  'Espumante método champenoise. Burbujas finas y persistentes. Ideal para aperitivo.',
  3500.00, 30,
  cat.id,
  'Chandon Argentina', 'Chardonnay / Pinot Noir', 'Mendoza', 'Argentina', 2021, 12.0, 750, 'CHA-BRN-2021'
FROM cat
ON CONFLICT DO NOTHING;

-- Sample discount
INSERT INTO discounts (code, description, type, value, min_order_amount, valid_from, valid_until, is_active)
VALUES (
  'BIENVENIDO10',
  '10% de descuento en tu primera compra',
  'percentage',
  10,
  1000.00,
  NOW(),
  NOW() + INTERVAL '6 months',
  TRUE
) ON CONFLICT (code) DO NOTHING;

INSERT INTO discounts (code, description, type, value, min_order_amount, max_uses, valid_from, valid_until, is_active)
VALUES (
  'VERANO500',
  '$500 de descuento en compras mayores a $5000',
  'fixed',
  500,
  5000.00,
  100,
  NOW(),
  NOW() + INTERVAL '3 months',
  TRUE
) ON CONFLICT (code) DO NOTHING;
