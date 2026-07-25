'use client'

import { useEffect } from 'react'
import SetupError from '@/components/SetupError'

/** Catches failures inside dashboard pages; layout failures go to app/error.tsx. */
export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return <SetupError error={error} reset={reset} />
}
