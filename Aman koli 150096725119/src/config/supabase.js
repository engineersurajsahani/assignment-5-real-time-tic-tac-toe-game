require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

let supabase = null;

if (supabaseUrl && supabaseUrl !== 'your_supabase_url_here' && supabaseKey && supabaseKey !== 'your_supabase_anon_key_here') {
  supabase = createClient(supabaseUrl, supabaseKey);
} else {
  console.warn('Supabase URL or Key is missing in .env. Database functionality will be disabled.');
}

module.exports = supabase;
