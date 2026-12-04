// Replace these public-client placeholders with the values from Supabase project settings.
export const SUPABASE_URL = 'https://ojjoqoqsvgmbdpuldodd.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9qam9xb3FzdmdtYmRwdWxkb2RkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzMTgyNDIsImV4cCI6MjExMTg5NDI0Mn0.pqUtISP4QupDY7Dcno17zOU35UFceAXnjAuTLnD4dh0';

if (!window.supabase?.createClient) {
  throw new Error('Supabase JS did not load. Check the jsDelivr script tag and your network connection.');
}

export const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
