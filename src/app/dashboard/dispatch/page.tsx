import DispatchBoard from '@/components/dispatch/DispatchBoard'
import { getDispatchBoard } from '@/lib/queries/dispatch'

export default async function DispatchPage() {
  const { jobs, technicians } = await getDispatchBoard()
  return (
    <div className="space-y-5 animate-fade-in">
      <DispatchBoard jobs={jobs} technicians={technicians} />
    </div>
  )
}
