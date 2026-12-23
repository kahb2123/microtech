CREATE TABLE IF NOT EXISTS product_price_history (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  batch_ref VARCHAR(36) NOT NULL,
  rollback_of_batch_ref VARCHAR(36),
  product_id INT NOT NULL,
  previous_price DECIMAL(15,2) NOT NULL,
  new_price DECIMAL(15,2) NOT NULL,
  adjustment_method VARCHAR(50) NOT NULL,
  adjustment_value DECIMAL(15,2) NOT NULL,
  user_id INT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_product_price_history_batch (batch_ref),
  INDEX idx_product_price_history_product (product_id, created_at),
  INDEX idx_product_price_history_date (created_at),
  UNIQUE KEY uk_product_price_history_rollback (rollback_of_batch_ref),
  FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
