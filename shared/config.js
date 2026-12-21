// Public connection settings. The anon key is public by design: database rules (RLS) protect the data.
// Never put a service-role key or database password in this repo.
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://tcaqgmgbdekonvfihfdn.supabase.co'
export const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRjYXFnbWdiZGVrb252ZmloZmRuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3OTgxMjEsImV4cCI6MjExMzM3NDEyMX0.lRGN8cXwH0cAAg9TVu96jCWVCHk4oXb93pgGniow-P4'
