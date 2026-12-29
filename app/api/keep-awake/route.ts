import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

// Supabase's Free plan pauses a database that gets too few requests in a week.
// While it is paused, answers that visitors choose to share cannot be saved and
// the daily 24-month deletion does not run. Vercel's scheduler calls this route
// twelve times a day (see "crons" in vercel.json) so a quiet week can't pause it.
//
// It reads a row count and at most one row id, and answers only ok: true or
// ok: false. No visitor's answers leave the server.
export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export async function GET() {
  const headers = { 'Cache-Control': 'no-store' }
  try {
    const { error, count } = await createAdminClient()
      .from('hns_responses_v2')
      .select('id', { count: 'exact' })
      .limit(1)
    // An empty table is fine: rows are deleted after 24 months. A missing count
    // is not: it means the database did not really answer.
    if (!error && typeof count === 'number') {
      return NextResponse.json({ ok: true }, { headers })
    }
    console.error('keep-awake: database did not answer:', error?.message || 'no count came back')
  } catch (err) {
    console.error('keep-awake: check failed:', err instanceof Error ? err.message : String(err))
  }
  return NextResponse.json({ ok: false }, { status: 500, headers })
}
