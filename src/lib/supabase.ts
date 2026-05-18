import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    '\n⚠️  Missing Supabase environment variables!\n' +
    'Create a file called .env.local in the project root with:\n\n' +
    'NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co\n' +
    'NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here\n\n' +
    'Get these from: Supabase Dashboard → Project Settings → API\n'
  );
}

export const supabase = createClient(
  supabaseUrl ?? 'https://fgmlbbxlfpfkfkrjhzkf.supabase.co',
  supabaseAnonKey ?? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZnbWxiYnhsZnBma2ZrcmpoemtmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkwODQwODgsImV4cCI6MjA5NDY2MDA4OH0.O8EuIyFOALuSALrqtxu4rixzHlWcBf1OobuANDrgpDM'
);

// Upload a file to Supabase Storage
export async function uploadFile(
  bucket: string,
  path: string,
  file: File
): Promise<string | null> {
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    upsert: true,
  });
  if (error) {
    console.error('Upload error:', error);
    return null;
  }
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}
