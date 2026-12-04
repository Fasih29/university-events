// Replace these public-client placeholders with the values from Supabase project settings.
export const SUPABASE_URL = 'https://ojjoqoqsvgmbdpuldodd.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_QTcTXAHlmoJpMKCmcDeuZw_lc3Mbz8U';

if (!window.supabase?.createClient) {
  throw new Error('Supabase JS did not load. Check the jsDelivr script tag and your network connection.');
}

export const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
