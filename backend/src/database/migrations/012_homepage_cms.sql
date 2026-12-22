-- Migration 012: Homepage Content Management System (CMS)

SET time_zone = "+03:00";

-- Global homepage settings (site identity, footer info, etc.)
CREATE TABLE IF NOT EXISTS homepage_settings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  setting_key VARCHAR(100) NOT NULL UNIQUE,
  setting_value TEXT,
  setting_type ENUM('text','image','url','color','boolean','number') NOT NULL DEFAULT 'text',
  group_name VARCHAR(100) NOT NULL DEFAULT 'general',
  description VARCHAR(255),
  is_public TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  updated_by INT,
  FOREIGN KEY (updated_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- Homepage sections (which sections appear, their order, visibility)
CREATE TABLE IF NOT EXISTS homepage_sections (
  id INT AUTO_INCREMENT PRIMARY KEY,
  section_key VARCHAR(100) NOT NULL UNIQUE,
  section_name VARCHAR(200) NOT NULL,
  section_title VARCHAR(255),
  section_subtitle VARCHAR(500),
  sort_order INT NOT NULL DEFAULT 0,
  is_visible TINYINT(1) NOT NULL DEFAULT 1,
  is_enabled TINYINT(1) NOT NULL DEFAULT 1,
  display_limit INT DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  updated_by INT,
  FOREIGN KEY (updated_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_homepage_sections_sort ON homepage_sections(sort_order);
CREATE INDEX idx_homepage_sections_visible ON homepage_sections(is_visible, is_enabled);

-- Items within sections (links to products, categories, services, banners, testimonials, trust items, or custom content)
CREATE TABLE IF NOT EXISTS homepage_section_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  section_id INT NOT NULL,
  item_type ENUM('product','category','service','banner','testimonial','trust_item','custom') NOT NULL DEFAULT 'custom',
  reference_id INT DEFAULT NULL,
  custom_title VARCHAR(255),
  custom_description TEXT,
  custom_image_url VARCHAR(500),
  custom_url VARCHAR(500),
  custom_button_text VARCHAR(100),
  sort_order INT NOT NULL DEFAULT 0,
  is_visible TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (section_id) REFERENCES homepage_sections(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_homepage_section_items_section ON homepage_section_items(section_id, sort_order);
CREATE INDEX idx_homepage_section_items_type ON homepage_section_items(item_type, reference_id);

-- Promotional banners
CREATE TABLE IF NOT EXISTS homepage_banners (
  id INT AUTO_INCREMENT PRIMARY KEY,
  banner_title VARCHAR(255) NOT NULL,
  banner_subtitle VARCHAR(500),
  button_text VARCHAR(100),
  button_url VARCHAR(500),
  desktop_image_url VARCHAR(500),
  mobile_image_url VARCHAR(500),
  start_date DATETIME NULL,
  end_date DATETIME NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_by INT,
  updated_by INT,
  FOREIGN KEY (created_by) REFERENCES users(id),
  FOREIGN KEY (updated_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_homepage_banners_active ON homepage_banners(is_active, start_date, end_date);
CREATE INDEX idx_homepage_banners_sort ON homepage_banners(sort_order);

-- Testimonials
CREATE TABLE IF NOT EXISTS homepage_testimonials (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_name VARCHAR(200) NOT NULL,
  customer_title VARCHAR(200),
  customer_image_url VARCHAR(500),
  rating INT NOT NULL DEFAULT 5 CHECK (rating >= 1 AND rating <= 5),
  testimonial TEXT NOT NULL,
  is_approved TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_by INT,
  updated_by INT,
  FOREIGN KEY (created_by) REFERENCES users(id),
  FOREIGN KEY (updated_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_homepage_testimonials_approved ON homepage_testimonials(is_approved, sort_order);

-- Trust and service information items
CREATE TABLE IF NOT EXISTS homepage_trust_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  icon_name VARCHAR(100),
  icon_image_url VARCHAR(500),
  title VARCHAR(200) NOT NULL,
  description TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  is_visible TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  updated_by INT,
  FOREIGN KEY (updated_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_homepage_trust_items_sort ON homepage_trust_items(sort_order, is_visible);

-- Media library
CREATE TABLE IF NOT EXISTS homepage_media (
  id INT AUTO_INCREMENT PRIMARY KEY,
  file_name VARCHAR(255) NOT NULL,
  original_name VARCHAR(255),
  file_url VARCHAR(500) NOT NULL,
  file_type VARCHAR(50),
  file_size INT,
  alt_text VARCHAR(255),
  usage_count INT NOT NULL DEFAULT 0,
  uploaded_by INT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (uploaded_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_homepage_media_type ON homepage_media(file_type);
CREATE INDEX idx_homepage_media_uploaded ON homepage_media(uploaded_by);

-- Publish history / drafts
CREATE TABLE IF NOT EXISTS homepage_publications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  status ENUM('draft','published') NOT NULL DEFAULT 'draft',
  published_at TIMESTAMP NULL,
  published_by INT,
  change_summary TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (published_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_homepage_publications_status ON homepage_publications(status, created_at);

-- Default homepage permissions
INSERT IGNORE INTO permissions (name, description, module) VALUES
('manage_homepage', 'Manage homepage CMS content', 'homepage'),
('view_homepage_preview', 'Preview homepage changes', 'homepage');

-- Grant homepage permissions to Super Admin and Administrator
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.name IN ('Super Admin','Administrator')
AND p.name IN ('manage_homepage','view_homepage_preview');

-- Default homepage settings
INSERT IGNORE INTO homepage_settings (setting_key, setting_value, setting_type, group_name, description) VALUES
('site_name', 'MicroTech Computers', 'text', 'general', 'Company name'),
('site_tagline', 'Premium Computers & Accessories', 'text', 'general', 'Company tagline'),
('site_description', 'Computer sales, accessories, and professional computer maintenance services in Addis Ababa, Ethiopia.', 'text', 'general', 'Company description'),
('site_logo', '/logo.jpg', 'image', 'branding', 'Company logo URL'),
('site_phone', '0921778272', 'text', 'contact', 'Contact phone number'),
('site_address', 'Megenagna, Metebaber Building, 2nd Floor, Addis Ababa, Ethiopia', 'text', 'contact', 'Physical address'),
('site_telegram', 'https://t.me/microtech22', 'url', 'social', 'Telegram link'),
('site_tiktok', 'https://www.tiktok.com/@micro_tech_computers', 'url', 'social', 'TikTok link'),
('site_copyright', '© 2026 MicroTech Computers. All rights reserved.', 'text', 'footer', 'Copyright text');

-- Default homepage sections
INSERT IGNORE INTO homepage_sections (section_key, section_name, section_title, section_subtitle, sort_order, is_visible, is_enabled, display_limit) VALUES
('hero', 'Hero Section', 'Upgrade Your Tech Experience', 'Discover premium computers, accessories, and technology at MicroTech Computers.', 1, 1, 1, NULL),
('categories', 'Shop by Category', 'Shop by Category', 'Browse our premium computer categories', 2, 1, 1, 8),
('featured', 'Featured Products', 'Featured Tech', 'Premium computers and accessories', 3, 1, 1, 8),
('new_arrivals', 'New Arrivals', 'New Arrivals', 'Latest products added to our store', 4, 1, 1, 6),
('banners', 'Promotional Banners', 'Special Offers', 'Limited time promotions', 5, 1, 1, 5),
('services', 'Services', 'Our Services', 'Professional computer services', 6, 1, 1, 6),
('why_choose_us', 'Why Choose Us', 'Why Choose MicroTech', 'Trusted by customers across Ethiopia', 7, 1, 1, 6),
('testimonials', 'Testimonials', 'Customer Reviews', 'What our customers say', 8, 1, 1, 4),
('trust', 'Trust Information', 'Trusted Services', 'Our commitments to you', 9, 1, 1, 6),
('newsletter', 'Newsletter', 'Subscribe to Our Newsletter', 'Stay updated with latest offers', 10, 1, 1, NULL),
('footer', 'Footer', NULL, NULL, 11, 1, 1, NULL);

-- Default trust items
INSERT IGNORE INTO homepage_trust_items (icon_name, title, description, sort_order, is_visible) VALUES
('Truck', 'Free Delivery', 'Free delivery within Addis Ababa on qualifying orders', 1, 1),
('ShieldCheck', '2-Year Warranty', 'Quality warranty on all products sold', 2, 1),
('RefreshCw', 'Easy Returns', 'Hassle-free return policy within 7 days', 3, 1),
('Phone', '24/7 Support', 'Round-the-clock customer support', 4, 1),
('CreditCard', 'Secure Payment', 'Secure payment options available', 5, 1),
('Headphones', 'Technical Support', 'Professional technical assistance', 6, 1);
