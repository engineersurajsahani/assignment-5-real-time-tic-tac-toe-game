const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL || 'https://mxhtrvqpbofjftybrvll.supabase.co';
const supabaseAnonKey = process.env.SUPABASE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14aHRydnFwYm9mamZ0eWJydmxsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYzMTkxMDcsImV4cCI6MjEwMTg5NTEwN30.udlKkayyp0H39hheho0AlsGOXT63Eohk91C2p94iK6o';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

module.exports = supabase;
