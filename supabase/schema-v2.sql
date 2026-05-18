-- ============================================================
-- HR SYSTEM v2 — ADDITIONAL SCHEMA (run after schema.sql)
-- ============================================================

-- System Users (for login / user management)
CREATE TABLE IF NOT EXISTS system_users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  photo_url TEXT,
  role TEXT DEFAULT 'hr' CHECK (role IN ('admin','hr','viewer')),
  -- Module permissions
  perm_dashboard BOOLEAN DEFAULT TRUE,
  perm_applicants_view BOOLEAN DEFAULT TRUE,
  perm_applicants_manage BOOLEAN DEFAULT FALSE,
  perm_business_units_view BOOLEAN DEFAULT TRUE,
  perm_business_units_manage BOOLEAN DEFAULT FALSE,
  perm_hr_registry_view BOOLEAN DEFAULT TRUE,
  perm_hr_registry_manage BOOLEAN DEFAULT FALSE,
  perm_hr_management BOOLEAN DEFAULT TRUE,
  perm_user_management BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS for system_users
ALTER TABLE system_users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all on system_users" ON system_users FOR ALL USING (true) WITH CHECK (true);

-- Storage bucket policies (run in Supabase dashboard > Storage)
-- Bucket name: hr-files (public)
-- Insert this policy:
-- CREATE POLICY "Public read" ON storage.objects FOR SELECT USING (bucket_id = 'hr-files');
-- CREATE POLICY "Public upload" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'hr-files');
-- CREATE POLICY "Public update" ON storage.objects FOR UPDATE USING (bucket_id = 'hr-files');
-- CREATE POLICY "Public delete" ON storage.objects FOR DELETE USING (bucket_id = 'hr-files');

-- NOTE: Default admin is created via /api/auth/seed on first launch
-- Or run this manually (replace with bcrypt hash of your password):
-- Admin@123 hash = $2a$10$rS5jYt9f5Dj1y0JXkqwzS.5NiXJz1wLCMFRf.9HA5mLWR5iFjfXJO
-- INSERT INTO system_users (username, password_hash, display_name, role,
--   perm_dashboard, perm_applicants_view, perm_applicants_manage,
--   perm_business_units_view, perm_business_units_manage,
--   perm_hr_registry_view, perm_hr_registry_manage,
--   perm_hr_management, perm_user_management)
-- VALUES ('admin', '$2a$10$rS5jYt9f5Dj1y0JXkqwzS.5NiXJz1wLCMFRf.9HA5mLWR5iFjfXJO',
--   'Administrator', 'admin', true, true, true, true, true, true, true, true, true);
