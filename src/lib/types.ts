// ============================================================
// HR Management System - Type Definitions
// ============================================================

export interface BusinessUnit {
  id: string;
  name: string;
  location: string;
  created_at: string;
  positions?: Position[];
  client_requests?: ClientRequest[];
}

export interface Position {
  id: string;
  business_unit_id: string;
  title: string;
  created_at: string;
  business_units?: BusinessUnit;
}

export interface ClientRequest {
  id: string;
  business_unit_id: string;
  position_id: string;
  quantity_needed: number;
  quantity_hired: number;
  created_at: string;
  positions?: Position;
  business_units?: BusinessUnit;
}

export interface HRUser {
  id: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  birthday?: string;
  gender?: 'Male' | 'Female' | 'Other';
  date_hired?: string;
  position?: 'HR Assistant' | 'HR Supervisor' | 'HR Manager' | 'Recruiter';
  photo_url?: string;
  is_active: boolean;
  created_at: string;
}

export type ApplicantStatus =
  | 'inquiring'
  | 'for_reference'
  | 'for_endorsement'
  | 'for_interview'
  | 'qualified'
  | 'not_qualified'
  | 'for_requirements'
  | 'for_hiring'
  | 'not_hired'
  | 'hired'
  | 'forfeited';

export type ApplicationType = 'online' | 'walkin';

export interface Applicant {
  id: string;
  inquiry_date: string;
  name: string;
  gender?: 'Male' | 'Female' | 'Other';
  position: string;
  application_type: ApplicationType;
  contact_no?: string;
  email?: string;
  status: ApplicantStatus;
  remarks?: string;
  resume_url?: string;
  hr_user_id?: string;
  business_unit_id?: string;
  position_id?: string;
  interview_date?: string;
  created_at: string;
  updated_at: string;
  // Joined relations
  hr_users?: HRUser;
  business_units?: BusinessUnit;
  positions?: Position;
}

export interface ApplicantRequirements {
  id: string;
  applicant_id: string;
  nbi_clearance: boolean;
  police_clearance: boolean;
  barangay_clearance: boolean;
  medical_certificate: boolean;
  government_id: boolean;
  tin_number: boolean;
  philhealth: boolean;
  psa_birth_certificate: boolean;
  resume_cv: boolean;
  id_photos: boolean;
  updated_at: string;
}

export interface ApplicantHiring {
  id: string;
  applicant_id: string;
  date_hired?: string;
  position_hired?: string;
  business_unit_id?: string;
  created_at: string;
  business_units?: BusinessUnit;
}

export interface ForfeitLog {
  id: string;
  applicant_id: string;
  reason: string;
  previous_status: string;
  forfeited_at: string;
  applicants?: Applicant;
}

export interface StatusLog {
  id: string;
  applicant_id: string;
  from_status?: string;
  to_status: string;
  changed_at: string;
  changed_by?: string;
}

// Dashboard stats
export interface DashboardStats {
  total_applicants: number;
  hired_today: number;
  for_interview: number;
  for_requirements: number;
  forfeited: number;
  by_status: Record<string, number>;
}

export interface RequirementKey {
  key: keyof Omit<ApplicantRequirements, 'id' | 'applicant_id' | 'updated_at'>;
  label: string;
}

export const REQUIREMENT_KEYS: RequirementKey[] = [
  { key: 'nbi_clearance', label: 'NBI Clearance' },
  { key: 'police_clearance', label: 'Police Clearance' },
  { key: 'barangay_clearance', label: 'Barangay Clearance' },
  { key: 'medical_certificate', label: 'Medical Certificate' },
  { key: 'government_id', label: 'Government ID' },
  { key: 'tin_number', label: 'TIN Number or ID' },
  { key: 'philhealth', label: 'PhilHealth Registration or ID' },
  { key: 'psa_birth_certificate', label: 'PSA Birth Certificate' },
  { key: 'resume_cv', label: 'Resume / CV' },
  { key: 'id_photos', label: '2x2 ID Photos' },
];

export const STATUS_LABELS: Record<ApplicantStatus, string> = {
  inquiring: 'Inquiring',
  for_reference: 'For Reference',
  for_endorsement: 'For Endorsement',
  for_interview: 'For Interview',
  qualified: 'Qualified',
  not_qualified: 'Not Qualified',
  for_requirements: 'For Requirements',
  for_hiring: 'For Deployment',
  not_hired: 'Not Hired',
  hired: 'Hired',
  forfeited: 'Forfeited',
};

export const STATUS_COLORS: Record<ApplicantStatus, string> = {
  inquiring: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  for_reference: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  for_endorsement: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
  for_interview: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  qualified: 'bg-teal-500/20 text-teal-300 border-teal-500/30',
  not_qualified: 'bg-red-500/20 text-red-300 border-red-500/30',
  for_requirements: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  for_hiring: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  not_hired: 'bg-red-500/20 text-red-300 border-red-500/30',
  hired: 'bg-green-500/20 text-green-300 border-green-500/30',
  forfeited: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
};
