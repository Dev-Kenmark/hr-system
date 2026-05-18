import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { supabase } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json();
    if (!username || !password) {
      return NextResponse.json({ error: 'Username and password required' }, { status: 400 });
    }
    const { data: user, error } = await supabase
      .from('system_users')
      .select('*')
      .eq('username', username.toLowerCase().trim())
      .eq('is_active', true)
      .single();

    if (error || !user) {
      return NextResponse.json({ error: 'Invalid username or password' }, { status: 401 });
    }
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid username or password' }, { status: 401 });
    }
    await supabase.from('system_users').update({ last_login: new Date().toISOString() }).eq('id', user.id);

    const session = {
      id: user.id, username: user.username, display_name: user.display_name,
      photo_url: user.photo_url, role: user.role,
      perm_dashboard: user.perm_dashboard,
      perm_applicants_view: user.perm_applicants_view,
      perm_applicants_manage: user.perm_applicants_manage,
      perm_business_units_view: user.perm_business_units_view,
      perm_business_units_manage: user.perm_business_units_manage,
      perm_hr_registry_view: user.perm_hr_registry_view,
      perm_hr_registry_manage: user.perm_hr_registry_manage,
      perm_hr_management: user.perm_hr_management,
      perm_user_management: user.perm_user_management,
    };
    const res = NextResponse.json({ success: true, user: session });
    res.cookies.set('hr_session', JSON.stringify(session), {
      httpOnly: false, path: '/', maxAge: 60 * 60 * 8, sameSite: 'lax',
    });
    return res;
  } catch (err) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
