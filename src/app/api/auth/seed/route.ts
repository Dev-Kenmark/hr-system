import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { supabase } from '@/lib/supabase';
export async function GET() {
  try {
    const { data: existing } = await supabase.from('system_users').select('id').limit(1);
    if (existing && existing.length > 0) {
      return NextResponse.json({ message: 'Already seeded', count: existing.length });
    }
    const hash = await bcrypt.hash('Admin@123', 10);
    const { error } = await supabase.from('system_users').insert({
      username: 'admin', password_hash: hash, display_name: 'Administrator',
      role: 'admin', perm_dashboard: true, perm_applicants_view: true,
      perm_applicants_manage: true, perm_business_units_view: true,
      perm_business_units_manage: true, perm_hr_registry_view: true,
      perm_hr_registry_manage: true, perm_hr_management: true, perm_user_management: true,
    });
    if (error) throw error;
    return NextResponse.json({ message: 'Admin created! Login: admin / Admin@123' });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
