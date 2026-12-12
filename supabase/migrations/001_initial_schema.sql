-- FitMatch Initial PostgreSQL Schema & Row Level Security (Supabase)
-- Supports: Multi-profile body measurements, 15+ brands, verified vs unverified size charts,
-- historical chart versioning, product-level sizing, recommendations, fit feedback, and admin workflows.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper trigger function for updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. USERS (extends auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT '',
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  privacy_consent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. MEASUREMENT PROFILES (multiple profiles per user supported)
CREATE TABLE IF NOT EXISTS public.measurement_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  profile_name TEXT NOT NULL DEFAULT 'My Primary Profile',
  gender_category TEXT NOT NULL CHECK (gender_category IN ('men', 'women')),
  height NUMERIC(5, 2) CHECK (height IS NULL OR (height >= 100 AND height <= 250)),
  preferred_fit TEXT NOT NULL DEFAULT 'regular' CHECK (preferred_fit IN ('slim', 'regular', 'relaxed', 'oversized')),
  unit TEXT NOT NULL DEFAULT 'cm' CHECK (unit IN ('cm', 'in')),
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_measurement_profiles_updated_at
  BEFORE UPDATE ON public.measurement_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_measurement_profiles_user_id ON public.measurement_profiles(user_id);

-- 3. BODY MEASUREMENTS (all numeric values stored normalized in centimetres)
CREATE TABLE IF NOT EXISTS public.body_measurements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES public.measurement_profiles(id) ON DELETE CASCADE,
  chest NUMERIC(5, 2) CHECK (chest IS NULL OR (chest >= 50 AND chest <= 180)),
  bust NUMERIC(5, 2) CHECK (bust IS NULL OR (bust >= 50 AND bust <= 180)),
  shoulder NUMERIC(5, 2) CHECK (shoulder IS NULL OR (shoulder >= 25 AND shoulder <= 75)),
  neck NUMERIC(5, 2) CHECK (neck IS NULL OR (neck >= 25 AND neck <= 65)),
  sleeve NUMERIC(5, 2) CHECK (sleeve IS NULL OR (sleeve >= 35 AND sleeve <= 95)),
  shirt_length NUMERIC(5, 2) CHECK (shirt_length IS NULL OR (shirt_length >= 35 AND shirt_length <= 120)),
  waist NUMERIC(5, 2) CHECK (waist IS NULL OR (waist >= 40 AND waist <= 170)),
  hip NUMERIC(5, 2) CHECK (hip IS NULL OR (hip >= 55 AND hip <= 190)),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_body_measurements_profile_recorded
  ON public.body_measurements(profile_id, recorded_at DESC);

-- 4. BRANDS
CREATE TABLE IF NOT EXISTS public.brands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_name TEXT UNIQUE NOT NULL,
  supported_gender_categories TEXT[] NOT NULL CHECK (supported_gender_categories <@ ARRAY['men', 'women']::TEXT[]),
  website_url TEXT NOT NULL,
  origin_country TEXT DEFAULT 'India',
  sizing_standard TEXT DEFAULT 'India / UK / EU',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_brands_active ON public.brands(active);

-- 5. CLOTHING CATEGORIES
CREATE TABLE IF NOT EXISTS public.clothing_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_name TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. SIZE CHARTS (strict verification tracking)
CREATE TABLE IF NOT EXISTS public.size_charts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.clothing_categories(id) ON DELETE RESTRICT,
  gender_category TEXT NOT NULL CHECK (gender_category IN ('men', 'women')),
  fit_type TEXT NOT NULL DEFAULT 'regular' CHECK (fit_type IN ('slim', 'regular', 'relaxed', 'oversized')),
  source_url TEXT NOT NULL DEFAULT '',
  source_type TEXT NOT NULL DEFAULT 'official_brand_site' CHECK (
    source_type IN ('official_brand_site', 'retailer_listing', 'brand_catalog_pdf', 'manual_audit', 'demo_sample')
  ),
  verification_date DATE,
  status TEXT NOT NULL DEFAULT 'pending_verification' CHECK (
    status IN ('verified', 'pending_verification', 'archived', 'rejected')
  ),
  version_number INTEGER NOT NULL DEFAULT 1,
  notes TEXT DEFAULT '',
  verified_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_size_charts_updated_at
  BEFORE UPDATE ON public.size_charts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_size_charts_lookup
  ON public.size_charts(brand_id, category_id, gender_category, status);

-- 6b. HISTORICAL VERSIONS OF SIZE CHARTS
CREATE TABLE IF NOT EXISTS public.size_chart_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  size_chart_id UUID NOT NULL REFERENCES public.size_charts(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  snapshot JSONB NOT NULL,
  changed_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  archived_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_size_chart_versions_chart ON public.size_chart_versions(size_chart_id, version_number DESC);

-- 7. SIZE CHART ENTRIES (all stored in cm; explicitly distinguishes body vs garment)
CREATE TABLE IF NOT EXISTS public.size_chart_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  size_chart_id UUID NOT NULL REFERENCES public.size_charts(id) ON DELETE CASCADE,
  size_label TEXT NOT NULL,
  chest_min NUMERIC(5, 2),
  chest_max NUMERIC(5, 2),
  bust_min NUMERIC(5, 2),
  bust_max NUMERIC(5, 2),
  shoulder NUMERIC(5, 2),
  neck NUMERIC(5, 2),
  sleeve NUMERIC(5, 2),
  shirt_length NUMERIC(5, 2),
  waist_min NUMERIC(5, 2),
  waist_max NUMERIC(5, 2),
  hip_min NUMERIC(5, 2),
  hip_max NUMERIC(5, 2),
  measurement_type TEXT NOT NULL DEFAULT 'body' CHECK (measurement_type IN ('body', 'garment')),
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX idx_size_chart_entries_chart ON public.size_chart_entries(size_chart_id, sort_order);

-- 8. PRODUCTS (for retailer/extension product-level sizing)
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  product_name TEXT NOT NULL,
  category_id UUID NOT NULL REFERENCES public.clothing_categories(id) ON DELETE RESTRICT,
  gender_category TEXT NOT NULL CHECK (gender_category IN ('men', 'women')),
  product_url TEXT NOT NULL,
  fit_type TEXT NOT NULL DEFAULT 'regular' CHECK (fit_type IN ('slim', 'regular', 'relaxed', 'oversized')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_products_brand_cat ON public.products(brand_id, category_id);

-- 9. PRODUCT SIZES
CREATE TABLE IF NOT EXISTS public.product_sizes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  size_label TEXT NOT NULL,
  garment_measurements JSONB NOT NULL DEFAULT '{}'::JSONB,
  availability BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX idx_product_sizes_product ON public.product_sizes(product_id);

-- 10. RECOMMENDATIONS
CREATE TABLE IF NOT EXISTS public.recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES public.measurement_profiles(id) ON DELETE CASCADE,
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.clothing_categories(id) ON DELETE RESTRICT,
  size_chart_id UUID REFERENCES public.size_charts(id) ON DELETE SET NULL,
  recommended_size TEXT NOT NULL,
  compatibility_score NUMERIC(5, 2),
  explanation TEXT NOT NULL,
  fit_preference TEXT DEFAULT 'regular',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_recommendations_profile ON public.recommendations(profile_id, created_at DESC);
CREATE INDEX idx_recommendations_brand ON public.recommendations(brand_id);

-- 11. FIT FEEDBACK
CREATE TABLE IF NOT EXISTS public.fit_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  recommendation_id UUID NOT NULL REFERENCES public.recommendations(id) ON DELETE CASCADE,
  actual_fit TEXT NOT NULL CHECK (actual_fit IN ('too_tight', 'slightly_tight', 'perfect_fit', 'slightly_loose', 'too_loose')),
  feedback TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_fit_feedback_user ON public.fit_feedback(user_id);
CREATE INDEX idx_fit_feedback_rec ON public.fit_feedback(recommendation_id);

-- =========================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =========================================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.measurement_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.body_measurements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clothing_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.size_charts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.size_chart_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.size_chart_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_sizes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fit_feedback ENABLE ROW LEVEL SECURITY;

-- Users: read/update own record; admins can read all
CREATE POLICY "users_select_own" ON public.users
  FOR SELECT USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "users_insert_own" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "users_update_own" ON public.users
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Measurement profiles: strict owner-only access
CREATE POLICY "profiles_owner_all" ON public.measurement_profiles
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Body measurements: strict owner-only via profile ownership
CREATE POLICY "measurements_owner_all" ON public.body_measurements
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.measurement_profiles p
      WHERE p.id = body_measurements.profile_id AND p.user_id = auth.uid()
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.measurement_profiles p
      WHERE p.id = body_measurements.profile_id AND p.user_id = auth.uid()
    )
  );

-- Brands & Categories: publicly readable when active; admin write
CREATE POLICY "brands_public_read" ON public.brands
  FOR SELECT USING (active = TRUE OR public.is_admin());
CREATE POLICY "brands_admin_write" ON public.brands
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "categories_public_read" ON public.clothing_categories
  FOR SELECT USING (active = TRUE OR public.is_admin());
CREATE POLICY "categories_admin_write" ON public.clothing_categories
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Size Charts: publicly readable ONLY if status = 'verified'; admin sees & manages all
CREATE POLICY "size_charts_verified_read" ON public.size_charts
  FOR SELECT USING (status = 'verified' OR public.is_admin());
CREATE POLICY "size_charts_admin_write" ON public.size_charts
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "size_chart_versions_admin_read" ON public.size_chart_versions
  FOR SELECT USING (public.is_admin());
CREATE POLICY "size_chart_versions_admin_write" ON public.size_chart_versions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "size_chart_entries_verified_read" ON public.size_chart_entries
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.size_charts sc
      WHERE sc.id = size_chart_entries.size_chart_id
        AND (sc.status = 'verified' OR public.is_admin())
    )
  );
CREATE POLICY "size_chart_entries_admin_write" ON public.size_chart_entries
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Products & Product Sizes: public read, admin write
CREATE POLICY "products_public_read" ON public.products
  FOR SELECT USING (TRUE);
CREATE POLICY "products_admin_write" ON public.products
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "product_sizes_public_read" ON public.product_sizes
  FOR SELECT USING (TRUE);
CREATE POLICY "product_sizes_admin_write" ON public.product_sizes
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Recommendations: profile owner read/insert; admin read for aggregate accuracy stats
CREATE POLICY "recommendations_owner_select" ON public.recommendations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.measurement_profiles p
      WHERE p.id = recommendations.profile_id AND p.user_id = auth.uid()
    ) OR public.is_admin()
  );
CREATE POLICY "recommendations_owner_insert" ON public.recommendations
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.measurement_profiles p
      WHERE p.id = recommendations.profile_id AND p.user_id = auth.uid()
    )
  );

-- Fit Feedback: user owns their feedback; admin can read all to audit inaccuracies
CREATE POLICY "feedback_owner_insert" ON public.fit_feedback
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "feedback_owner_select" ON public.fit_feedback
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
