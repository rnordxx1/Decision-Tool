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
    // Zero rows counts as a failure too. Nothing is old enough to be deleted before
    // September 2028, so a zero would mean this app's key cannot see the rows, and
    // then it could not save new ones either.
    if (!error && typeof count === 'number' && count > 0) {
      return NextResponse.json({ ok: true }, { headers })
    }
    console.error('keep-awake: database did not answer:', error?.message || (count === 0 ? 'no rows visible' : 'no count came back'))
  } catch (err) {
    console.error('keep-awake: check failed:', err instanceof Error ? err.message : String(err))
  }
  return NextResponse.json({ ok: false }, { status: 500, headers })
}
