import { createClient } from '@supabase/supabase-js';
import { config } from '../config';

/** Seule la clé publique (anon) est utilisée ici ; l'accès aux données passe par l'API FastAPI. */
export const supabaseConfigured = Boolean(config.supabaseUrl && config.supabaseAnonKey);

export const supabase = supabaseConfigured
  ? createClient(config.supabaseUrl, config.supabaseAnonKey)
  : null;
