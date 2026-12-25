// Thin client for the csro_* Postgres functions in supabase/schema.sql.
// Plain fetch against PostgREST's /rpc endpoint — supabase-js isn't needed for this.
const URL = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_KEY

export const configured = Boolean(URL && KEY)

export async function rpc(fn, args = {}) {
  let res
  try {
    res = await fetch(`${URL}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      // Publishable keys go on `apikey` only; with no Authorization header
      // PostgREST runs as the anon role, which is all these functions need.
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(args)
    })
  } catch {
    // The browser's own text here is "Failed to fetch"
    throw new Error("Can't reach the database. Check your connection.")
  }
  const text = await res.text()
  let body = null
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    // Non-JSON error page (gateway/proxy); fall through to the status code
  }
  if (!res.ok) {
    const error = new Error(body?.message || `The database answered with error ${res.status}.`)
    error.code = body?.code
    throw error
  }
  return body
}

export const WRONG_PASSWORD = '28P01'
// csro_* "Event not found" (P0002), or a result saved into a deleted event (FK, 23503)
export const EVENT_GONE = ['P0002', '23503']
export const DUPLICATE_NAME = '23505'
