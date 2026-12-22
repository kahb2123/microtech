-- Add hero image settings for the public homepage hero renderer
INSERT IGNORE INTO homepage_settings (setting_key, setting_value, setting_type, group_name, description, is_public) VALUES
('hero_image_url', '', 'image', 'homepage', 'Desktop hero background image URL', 1),
('hero_mobile_image_url', '', 'image', 'homepage', 'Mobile hero background image URL', 1),
('hero_image_position', 'right', 'text', 'homepage', 'Hero image position (left/right/center)', 1),
('hero_image_size', 'large', 'text', 'homepage', 'Hero image size (large/medium/small)', 1);
