import type { DataStore } from './types';
import { jsonStore } from './adapters/json';
import { supabaseStore } from './adapters/supabase';

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.SUPABASE_URL && (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY),
  );
}

let resolved: Promise<DataStore> | null = null;

async function resolveStore(): Promise<DataStore> {
  if (!isSupabaseConfigured()) return jsonStore;
  try {
    await supabaseStore.ping();
    return supabaseStore;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(
      `[MICH LUXE] Supabase está configurado pero no está disponible (${message}). ` +
        'Se usa almacenamiento local temporal. Ejecuta supabase/schema.sql en tu proyecto Supabase.',
    );
    return jsonStore;
  }
}

/** Returns the active data store (Supabase when reachable, local otherwise). */
export function getStore(): Promise<DataStore> {
  if (!resolved) resolved = resolveStore();
  return resolved;
}

export async function getSettings() {
  const store = await getStore();
  return store.getSettings();
}

export async function getPublicSettings() {
  const settings = await getSettings();
  const { sessionSecret, ...rest } = settings;
  void sessionSecret;
  return rest;
}
