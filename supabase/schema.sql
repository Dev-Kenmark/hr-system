-- ============================================================
-- HR MANAGEMENT SYSTEM - SUPABASE SCHEMA
-- Run this in your Supabase SQL Editor
-- ============================================================

-- Business Units / Clients
CREATE TABLE IF NOT EXISTS business_units (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  location TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Positions per Business Unit
CREATE TABLE IF NOT EXISTS positions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  business_unit_id UUID REFERENCES business_units(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Client Requests (slots needed per position)
CREATE TABLE IF NOT EXISTS client_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  business_unit_id UUID REFERENCES business_units(id) ON DELETE CASCADE,
  position_id UUID REFERENCES positions(id) ON DELETE CASCADE,
  quantity_needed INTEGER NOT NULL DEFAULT 1,
  quantity_hired INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- HR Users Registry
CREATE TABLE IF NOT EXISTS hr_users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  first_name TEXT NOT NULL,
  middle_name TEXT,
  last_name TEXT NOT NULL,
  birthday DATE,
  gender TEXT CHECK (gender IN ('Male','Female','Other')),
  date_hired DATE,
  position TEXT CHECK (position IN ('HR Assistant','HR Supervisor','HR Manager','Recruiter')),
  photo_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Applicants
CREATE TABLE IF NOT EXISTS applicants (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  inquiry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  name TEXT NOT NULL,
  gender TEXT CHECK (gender IN ('Male','Female','Other')),
  position TEXT NOT NULL,
  application_type TEXT NOT NULL CHECK (application_type IN ('online','walkin')),
  contact_no TEXT,
  email TEXT,
  status TEXT NOT NULL DEFAULT 'inquiring'
    CHECK (status IN (
      'inquiring','for_reference','for_endorsement',
      'for_interview','qualified','not_qualified',
      'for_requirements','for_hiring','hired','forfeited'
    )),
  remarks TEXT,
  resume_url TEXT,
  hr_user_id UUID REFERENCES hr_users(id) ON DELETE SET NULL,
  business_unit_id UUID REFERENCES business_units(id) ON DELETE SET NULL,
  position_id UUID REFERENCES positions(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Applicant Requirements Checklist
CREATE TABLE IF NOT EXISTS applicant_requirements (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  applicant_id UUID REFERENCES applicants(id) ON DELETE CASCADE UNIQUE,
  nbi_clearance BOOLEAN DEFAULT FALSE,
  police_clearance BOOLEAN DEFAULT FALSE,
  barangay_clearance BOOLEAN DEFAULT FALSE,
  medical_certificate BOOLEAN DEFAULT FALSE,
  government_id BOOLEAN DEFAULT FALSE,
  tin_number BOOLEAN DEFAULT FALSE,
  philhealth BOOLEAN DEFAULT FALSE,
  psa_birth_certificate BOOLEAN DEFAULT FALSE,
  resume_cv BOOLEAN DEFAULT FALSE,
  id_photos BOOLEAN DEFAULT FALSE,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Applicant Hiring Info
CREATE TABLE IF NOT EXISTS applicant_hiring (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  applicant_id UUID REFERENCES applicants(id) ON DELETE CASCADE UNIQUE,
  date_hired DATE,
  position_hired TEXT,
  business_unit_id UUID REFERENCES business_units(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Forfeit Logs
CREATE TABLE IF NOT EXISTS forfeit_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  applicant_id UUID REFERENCES applicants(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  previous_status TEXT NOT NULL,
  forfeited_at TIMESTAMPTZ DEFAULT NOW()
);

-- Status Change Logs
CREATE TABLE IF NOT EXISTS status_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  applicant_id UUID REFERENCES applicants(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  changed_at TIMESTAMPTZ DEFAULT NOW(),
  changed_by UUID REFERENCES hr_users(id) ON DELETE SET NULL
);

-- ============================================================
-- ROW LEVEL SECURITY (open for now - tighten for production)
-- ============================================================
ALTER TABLE business_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE hr_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE applicants ENABLE ROW LEVEL SECURITY;
ALTER TABLE applicant_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE applicant_hiring ENABLE ROW LEVEL SECURITY;
ALTER TABLE forfeit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE status_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all on business_units" ON business_units FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on positions" ON positions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on client_requests" ON client_requests FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on hr_users" ON hr_users FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on applicants" ON applicants FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on applicant_requirements" ON applicant_requirements FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on applicant_hiring" ON applicant_hiring FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on forfeit_logs" ON forfeit_logs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on status_logs" ON status_logs FOR ALL USING (true) WITH CHECK (true);

-- ============================================================
-- STORAGE BUCKET for resumes and HR photos
-- Run in Supabase dashboard > Storage > Create bucket "hr-files"
-- Make it public
-- ============================================================

-- ============================================================
-- FUNCTION: auto-update updated_at on applicants
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER applicants_updated_at
  BEFORE UPDATE ON applicants
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER applicant_requirements_updated_at
  BEFORE UPDATE ON applicant_requirements
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
