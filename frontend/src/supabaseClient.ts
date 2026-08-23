import { createClient } from '@supabase/supabase-js';

// Retrieve from Vite environment variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('⚠️ Warning: VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY are not set in the frontend environment.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
export default supabase;
