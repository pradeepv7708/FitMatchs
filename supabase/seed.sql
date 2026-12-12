-- FitMatch Seed Data: 15 Initial Brands, Categories, and Sourced Shirt Size Charts
-- Note: Only charts sourced from official/reliable brand size guides carry status = 'verified'.
-- Brands without official published shirt size charts (e.g., Zudio) remain 'pending_verification'.

INSERT INTO public.clothing_categories (category_name, slug, active)
VALUES
  ('Shirts', 'shirts', TRUE),
  ('T-Shirts', 't-shirts', FALSE),
  ('Kurtas & Tunics', 'kurtas-tunics', FALSE),
  ('Trousers & Jeans', 'trousers-jeans', FALSE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.brands (brand_name, supported_gender_categories, website_url, origin_country, sizing_standard, active)
VALUES
  ('H&M', ARRAY['men', 'women'], 'https://www2.hm.com/en_in/', 'Sweden', 'EUR / UK / Alpha', TRUE),
  ('Zudio', ARRAY['men', 'women'], 'https://www.zudio.com/', 'India', 'India Alpha', TRUE),
  ('Westside', ARRAY['men', 'women'], 'https://www.westside.com/', 'India', 'India Alpha', TRUE),
  ('Uptownie', ARRAY['women'], 'https://www.uptownie.com/', 'India', 'India / US Alpha', TRUE),
  ('Raymond', ARRAY['men'], 'https://www.myraymond.com/', 'India', 'Collar cm / Alpha', TRUE),
  ('Zara', ARRAY['men', 'women'], 'https://www.zara.com/in/', 'Spain', 'EUR / Alpha', TRUE),
  ('Uniqlo', ARRAY['men', 'women'], 'https://www.uniqlo.com/in/', 'Japan', 'Asia / Alpha', TRUE),
  ('Levi''s', ARRAY['men', 'women'], 'https://www.levi.in/', 'USA', 'US / Alpha', TRUE),
  ('Allen Solly', ARRAY['men', 'women'], 'https://allensolly.abfrl.in/', 'India', 'India Collar / UK', TRUE),
  ('Peter England', ARRAY['men'], 'https://peterengland.abfrl.in/', 'India', 'India Collar / Alpha', TRUE),
  ('Van Heusen', ARRAY['men', 'women'], 'https://vanheusenindia.abfrl.in/', 'India', 'India Collar / UK', TRUE),
  ('Louis Philippe', ARRAY['men'], 'https://louisphilippe.abfrl.in/', 'India', 'India Collar / Alpha', TRUE),
  ('ONLY', ARRAY['women'], 'https://www.only.in/', 'Denmark', 'EU / UK / Alpha', TRUE),
  ('Vero Moda', ARRAY['women'], 'https://www.veromoda.in/', 'Denmark', 'EU / Alpha', TRUE),
  ('Biba', ARRAY['women'], 'https://www.biba.in/', 'India', 'India Numeric / Alpha', TRUE)
ON CONFLICT (brand_name) DO NOTHING;
