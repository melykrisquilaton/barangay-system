import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'

const SUPABASE_URL = "https://yrofuoezerdzmtmebwqg.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlyb2Z1b2V6ZXJkem10bWVid3FnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE3OTk1NTQsImV4cCI6MjA3NzM3NTU1NH0.EANpAJVkfzivuX9uaolb2VUj7eGZJrCoO_QMp2OlIsE";

export const supabase  = createClient(
  SUPABASE_URL,
  SUPABASE_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true
    }
  }
);
