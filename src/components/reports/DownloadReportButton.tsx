'use client'

import { Download } from 'lucide-react'

/**
 * DEMO ACTION — opens the browser print dialog, which "Save as PDF" satisfies.
 * Good enough to hand a prospect a real file without a PDF pipeline.
 */
export default function DownloadReportButton({ label = 'Download Report' }: { label?: string }) {
  return (
    <button
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 text-sm font-semibold text-white bg-gray-900 hover:bg-gray-800 px-4 py-2.5 rounded-xl transition-colors print:hidden"
    >
      <Download size={15} /> {label}
    </button>
  )
}
