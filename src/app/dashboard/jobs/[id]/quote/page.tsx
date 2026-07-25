import { notFound } from 'next/navigation'
import QuotePresenter from '@/components/quotes/QuotePresenter'
import { getJobForQuote } from '@/lib/queries/jobs'
import { buildQuoteForJob } from '@/lib/queries/pricebook'
import { getCompany } from '@/lib/tenant'

export default async function JobQuotePage({ params }: { params: { id: string } }) {
  const [job, quote, company] = await Promise.all([
    getJobForQuote(params.id),
    buildQuoteForJob(params.id),
    getCompany(),
  ])

  if (!job || !quote) notFound()

  // Quote numbers are derived from the job so the same job always presents the
  // same proposal number — no extra row needed just to show a document.
  const quoteNumber = `QTE-${job.number.replace(/\D/g, '').slice(-5).padStart(5, '0')}`
  const validUntil = new Date(Date.now() + 30 * 86400000).toISOString()

  return (
    <QuotePresenter
      quote={quote}
      job={job}
      company={company}
      quoteNumber={quoteNumber}
      validUntil={validUntil}
    />
  )
}
