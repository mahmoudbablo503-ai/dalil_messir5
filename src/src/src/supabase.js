
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL =
  "https://xoddhiotwgetziifhrkf.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_Q0bjGmoszBJtdwSZKwq-6g_bCtE8B5z";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);
