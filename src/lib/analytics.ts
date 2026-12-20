// Anonymous product events → Supabase `events` table (insert-only, see supabase/migrations/001_schema.sql).
// If Supabase is not configured the calls are silent no-ops, so the app works without it.
import type { SupabaseClient } from '@supabase/supabase-js'
import { load } from './storage'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

let client: SupabaseClient | null = null
/**
 * The client, created on first use. supabase-js is loaded with import() so it is not part of the
 * first download (about a fifth of the bundle). Null when Supabase is not configured or the file
 * could not be loaded (e.g. offline before it was cached).
 */
async function db(): Promise<SupabaseClient | null> {
  if (!url || !key) return null
  if (!client) {
    try {
      const { createClient } = await import('@supabase/supabase-js')
      client = createClient(url, key, { auth: { persistSession: false } })
    } catch {
      return null
    }
  }
  return client
}

export const analyticsEnabled = Boolean(url && key)

type Props = Record<string, string | number | boolean | null>

/** Never pass emails, free text or nationality here. */
export async function track(name: string, props: Props = {}): Promise<void> {
  const c = await db()
  if (!c) {
    if (import.meta.env.DEV) console.debug('[track]', name, props)
    return
  }
  try {
    // no .select(): anon may insert but not read
    await c.from('events').insert({ anon_id: load().anonId, name, props })
  } catch {
    /* analytics must never break the app */
  }
}

/**
 * Anonymous situation statistics → `situations` (see migrations/005).
 * Deliberately WITHOUT anon_id: the row can't be linked to the person, their events or their phone.
 */
export async function submitSituation(row: Record<string, unknown>): Promise<void> {
  const c = await db()
  if (!c) {
    if (import.meta.env.DEV) console.debug('[situation]', row)
    return
  }
  try {
    await c.from('situations').insert(row)
  } catch {
    /* statistics must never block the person */
  }
}

/**
 * In-app feedback → `feedback` (see migrations/006). No anon_id and no event:
 * the message can't be linked to the person's usage. Returns false if it could not be sent.
 */
export async function sendFeedback(row: { rating: number | null; message: string | null }): Promise<boolean> {
  const c = await db()
  if (!c) {
    if (import.meta.env.DEV) console.debug('[feedback]', row)
    // not configured = silent no-op; configured but not loaded = the message was not sent
    return !analyticsEnabled
  }
  try {
    const { error } = await c.from('feedback').insert(row)
    return !error
  } catch {
    return false
  }
}

export function isStandalone(): boolean {
  try {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    )
  } catch {
    return false
  }
}
