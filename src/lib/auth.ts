// Auth session utilities

export interface SystemUser {
  id: string;
  username: string;
  display_name: string;
  photo_url?: string;
  role: 'admin' | 'hr' | 'viewer';
  hr_position?: string;
  hr_user_id?: string;
  assigned_business_unit_ids?: string[];
  perm_dashboard: boolean;
  perm_applicants_view: boolean;
  perm_applicants_manage: boolean;
  perm_business_units_view: boolean;
  perm_business_units_manage: boolean;
  perm_hr_registry_view: boolean;
  perm_hr_registry_manage: boolean;
  perm_hr_management: boolean;
  perm_user_management: boolean;
  perm_revert_status: boolean;
}

export function getSession(): SystemUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = document.cookie
      .split('; ')
      .find(r => r.startsWith('hr_session='))
      ?.split('=')[1];
    if (!raw) return null;
    return JSON.parse(decodeURIComponent(raw)) as SystemUser;
  } catch {
    return null;
  }
}

export function setSession(user: SystemUser) {
  const encoded = encodeURIComponent(JSON.stringify(user));
  document.cookie = `hr_session=${encoded}; path=/; max-age=${60 * 60 * 8}`; // 8h
}

export function clearSession() {
  document.cookie = 'hr_session=; path=/; max-age=0';
}
