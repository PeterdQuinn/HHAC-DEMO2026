'use client'

import { Database, RefreshCw } from 'lucide-react'

/**
 * Nearly every failure in this app is "the database isn't reachable or isn't
 * seeded", so the error state doubles as setup instructions.
 */
export default function SetupError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const message = error.message ?? ''

  // The three failures worth telling apart, in the order they're hit.
  const kind =
    message.includes('YOUR_PROJECT_REF') || message.includes('YOUR_DB_PASSWORD')
      ? 'placeholder'
      : message.includes('COMPANY_SLUG')
        ? 'unseeded'
        : /ENOTFOUND|ECONNREFUSED|P1001|Can't reach|timed out|authentication/i.test(message)
          ? 'unreachable'
          : 'unknown'

  const copy = {
    placeholder: {
      title: '.env still has placeholder credentials',
      body: 'DATABASE_URL is pointing at "YOUR_PROJECT_REF" — the example value. Paste your real Supabase connection strings into .env, then create the tables.',
    },
    unseeded: {
      title: 'Database connected, but not seeded',
      body: 'The connection works. There is no company row matching COMPANY_SLUG yet — run the seed to create it along with the demo data.',
    },
    unreachable: {
      title: "Can't reach the database",
      body: 'Check that DATABASE_URL and DIRECT_URL in .env point at a live Supabase project, and that the database password is URL-encoded if it contains special characters.',
    },
    unknown: {
      title: 'Something went wrong loading data',
      body: 'The dashboard reads everything from Postgres. Verify the connection settings in .env and that the schema has been pushed.',
    },
  }[kind]

  return (
    <div className="min-h-screen bg-[#F5F4F0] px-4 py-12">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl border border-gray-100 p-8">
          <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center mb-5">
            <Database size={22} className="text-red-500" />
          </div>

          <h2 className="text-lg font-semibold text-gray-900">{copy.title}</h2>
          <p className="text-sm text-gray-500 mt-2 leading-relaxed">{copy.body}</p>

          <div className="bg-gray-900 rounded-xl px-4 py-3.5 mt-5 font-mono text-xs text-gray-300 space-y-1 overflow-x-auto">
            {kind !== 'unseeded' && (
              <>
                <p className="text-gray-500"># 1. Supabase → Connect → copy both URIs into .env</p>
                <p>DATABASE_URL=…pooler.supabase.com:6543/postgres?pgbouncer=true</p>
                <p>DIRECT_URL=…pooler.supabase.com:5432/postgres</p>
                <p className="text-gray-500 pt-2"># 2. create the tables and load demo data</p>
              </>
            )}
            <p>npm run db:setup</p>
          </div>

          <p className="text-[11px] text-gray-400 mt-4">
            Full instructions are in <span className="font-mono">SETUP.md</span>.
          </p>

          <details className="mt-4">
            <summary className="text-xs text-gray-400 cursor-pointer hover:text-gray-600">
              Error detail
            </summary>
            <p className="text-xs text-gray-400 mt-2 font-mono break-words whitespace-pre-wrap">
              {message}
            </p>
          </details>

          <button
            onClick={reset}
            className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-white bg-gray-900 hover:bg-gray-800 px-4 py-2.5 rounded-xl transition-colors"
          >
            <RefreshCw size={15} /> Try again
          </button>
        </div>
      </div>
    </div>
  )
}
