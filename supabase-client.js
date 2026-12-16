import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://zeefmblyudsyxgyejwpv.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_tJAG2MKuQSkmm2luh-s_lg_ad8ZS2qc";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});
