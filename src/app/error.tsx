'use client'

import { useEffect } from 'react'
import SetupError from '@/components/SetupError'

/**
 * Root boundary. This is the one that catches connection failures, because the
 * dashboard's own error.tsx cannot catch errors thrown by dashboard/layout.tsx
 * — a segment's boundary only wraps its children, not its own layout.
 */
export default function RootError({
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
