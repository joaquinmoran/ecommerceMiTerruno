-- =============================================================
-- WinesAPI — PostgreSQL Schema
-- Run once against your wines_db database
-- =============================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================
-- USERS
-- =============================================================
CREATE TABLE users (
  id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  email         VARCHAR(255)  UNIQUE NOT NULL,
  password_hash VARCHAR(255)  NOT NULL,
  first_name    VARCHAR(100)  NOT NULL,
  last_name     VARCHAR(100)  NOT NULL,
  phone         VARCHAR(20),
  role          VARCHAR(20)   NOT NULL DEFAULT 'customer'
                              CHECK (role IN ('admin', 'customer')),
  is_active     BOOLEAN       NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- =============================================================
-- REFRESH TOKENS
-- =============================================================
CREATE TABLE refresh_tokens (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token      TEXT        NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================
-- ADDRESSES
-- =============================================================
CREATE TABLE addresses (
  id         UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label      VARCHAR(50),
  street     VARCHAR(255) NOT NULL,
  city       VARCHAR(100) NOT NULL,
  state      VARCHAR(100),
  country    VARCHAR(100) NOT NULL,
  zip_code   VARCHAR(20),
  is_default BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- =============================================================
-- CATEGORIES
-- =============================================================
CREATE TABLE categories (
  id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(100) NOT NULL,
  description TEXT,
  slug        VARCHAR(100) UNIQUE NOT NULL,
  parent_id   UUID         REFERENCES categories(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- =============================================================
-- PRODUCTS (wines)
-- =============================================================
CREATE TABLE products (
  id              UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  name            VARCHAR(255)   NOT NULL,
  description     TEXT,
  price           NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  stock           INTEGER        NOT NULL DEFAULT 0 CHECK (stock >= 0),
  category_id     UUID           REFERENCES categories(id) ON DELETE SET NULL,
  sku             VARCHAR(100)   UNIQUE,
  winery          VARCHAR(255),
  grape_variety   VARCHAR(255),
  region          VARCHAR(255),
  country         VARCHAR(100),
  vintage_year    SMALLINT       CHECK (vintage_year BETWEEN 1800 AND 2100),
  alcohol_content NUMERIC(4, 2)  CHECK (alcohol_content BETWEEN 0 AND 100),
  volume_ml       INTEGER        NOT NULL DEFAULT 750 CHECK (volume_ml > 0),
  is_active       BOOLEAN        NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- =============================================================
-- PRODUCT IMAGES
-- =============================================================
CREATE TABLE product_images (
  id         UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID         NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url        VARCHAR(500) NOT NULL,
  alt_text   VARCHAR(255),
  is_primary BOOLEAN      NOT NULL DEFAULT FALSE,
  sort_order INTEGER      NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- =============================================================
-- DISCOUNTS / COUPONS
-- =============================================================
CREATE TABLE discounts (
  id                  UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  code                VARCHAR(50)    UNIQUE NOT NULL,
  description         VARCHAR(255),
  type                VARCHAR(20)    NOT NULL CHECK (type IN ('percentage', 'fixed')),
  value               NUMERIC(10, 2) NOT NULL CHECK (value > 0),
  min_order_amount    NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
  max_discount_amount NUMERIC(10, 2) CHECK (max_discount_amount > 0),
  max_uses            INTEGER        CHECK (max_uses > 0),
  uses_count          INTEGER        NOT NULL DEFAULT 0 CHECK (uses_count >= 0),
  valid_from          TIMESTAMPTZ    NOT NULL,
  valid_until         TIMESTAMPTZ    NOT NULL,
  is_active           BOOLEAN        NOT NULL DEFAULT TRUE,
  created_at          TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  CONSTRAINT valid_date_range CHECK (valid_until > valid_from)
);

-- =============================================================
-- CARTS  (one per user)
-- =============================================================
CREATE TABLE carts (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID        UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================
-- CART ITEMS
-- =============================================================
CREATE TABLE cart_items (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id    UUID        NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  product_id UUID        NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity   INTEGER     NOT NULL CHECK (quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (cart_id, product_id)
);

-- =============================================================
-- ORDERS
-- =============================================================
CREATE TABLE orders (
  id                  UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID           NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  status              VARCHAR(30)    NOT NULL DEFAULT 'pending'
                                     CHECK (status IN (
                                       'pending','confirmed','processing',
                                       'shipped','delivered','cancelled','refunded'
                                     )),
  subtotal            NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
  discount_amount     NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  shipping_cost       NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (shipping_cost >= 0),
  total               NUMERIC(10, 2) NOT NULL CHECK (total >= 0),
  discount_id         UUID           REFERENCES discounts(id) ON DELETE SET NULL,
  shipping_address_id UUID           NOT NULL REFERENCES addresses(id) ON DELETE RESTRICT,
  billing_address_id  UUID           NOT NULL REFERENCES addresses(id) ON DELETE RESTRICT,
  notes               TEXT,
  created_at          TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- =============================================================
-- ORDER ITEMS
-- =============================================================
CREATE TABLE order_items (
  id         UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id   UUID           NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID           NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity   INTEGER        NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  subtotal   NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
  created_at TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- =============================================================
-- PAYMENTS
-- =============================================================
CREATE TABLE payments (
  id               UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id         UUID           NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  method           VARCHAR(30)    NOT NULL
                                  CHECK (method IN (
                                    'credit_card','debit_card','paypal',
                                    'bank_transfer','cash'
                                  )),
  status           VARCHAR(20)    NOT NULL DEFAULT 'pending'
                                  CHECK (status IN (
                                    'pending','processing','completed','failed','refunded'
                                  )),
  amount           NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
  transaction_id   VARCHAR(255),
  gateway_response JSONB,
  created_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- =============================================================
-- REVIEWS
-- =============================================================
CREATE TABLE reviews (
  id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id          UUID        NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  rating              SMALLINT    NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment             TEXT,
  is_verified_purchase BOOLEAN    NOT NULL DEFAULT FALSE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, product_id)
);

-- =============================================================
-- INDEXES
-- =============================================================
CREATE INDEX idx_users_email              ON users(email);
CREATE INDEX idx_users_role               ON users(role);
CREATE INDEX idx_refresh_tokens_user_id   ON refresh_tokens(user_id);
CREATE INDEX idx_addresses_user_id        ON addresses(user_id);
CREATE INDEX idx_products_category_id     ON products(category_id);
CREATE INDEX idx_products_is_active       ON products(is_active);
CREATE INDEX idx_products_country         ON products(country);
CREATE INDEX idx_products_winery          ON products(winery);
CREATE INDEX idx_products_vintage_year    ON products(vintage_year);
CREATE INDEX idx_products_price           ON products(price);
CREATE INDEX idx_product_images_product_id ON product_images(product_id);
CREATE INDEX idx_discounts_code           ON discounts(code);
CREATE INDEX idx_cart_items_cart_id       ON cart_items(cart_id);
CREATE INDEX idx_orders_user_id           ON orders(user_id);
CREATE INDEX idx_orders_status            ON orders(status);
CREATE INDEX idx_order_items_order_id     ON order_items(order_id);
CREATE INDEX idx_payments_order_id        ON payments(order_id);
CREATE INDEX idx_reviews_product_id       ON reviews(product_id);
CREATE INDEX idx_reviews_user_id          ON reviews(user_id);

-- =============================================================
-- auto-update updated_at via trigger
-- =============================================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON categories
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_discounts_updated_at
  BEFORE UPDATE ON discounts
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_carts_updated_at
  BEFORE UPDATE ON carts
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_cart_items_updated_at
  BEFORE UPDATE ON cart_items
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_reviews_updated_at
  BEFORE UPDATE ON reviews
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
