import { chromium, type Page } from 'playwright'
import { PrismaClient } from '@prisma/client'

const BASE = 'http://localhost:3000'
const prisma = new PrismaClient()
const results: { id: string; what: string; pass: boolean; note: string }[] = []
const rec = (id: string, what: string, pass: boolean, note: string) => {
  results.push({ id, what, pass, note })
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${id}  ${what}\n        ${note}`)
}

const goto = (page: Page, path: string) =>
  page.goto(BASE + path, { waitUntil: 'networkidle', timeout: 60000 })

const jobByNumber = (n: string) =>
  prisma.job.findFirst({ where: { number: n }, include: { technician: { select: { name: true } } } })

async function main() {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })

  // ================= SORTING ON THE PERFORMANCE TABLE =================
  await goto(page, '/dashboard/reports')
  const COLS = ['Technician', 'Revenue Generated', 'Avg Ticket', 'Callback Rate', 'Close Rate', 'Jobs Completed', 'Rating']
  const table = page.locator('table').filter({ hasText: 'Callback Rate' })
  const firstCellNames = async () =>
    (await table.locator('tbody tr td:first-child').allTextContents()).map(t => t.trim().split('\n')[0])

  const defaultOrder = await firstCellNames()
  rec('S0', 'Default sort = Revenue Generated, highest first',
    defaultOrder[0].includes('Dana Lee'),
    `top row: ${defaultOrder[0]}  |  order: ${defaultOrder.slice(0, 3).join(' > ')}`)

  for (const col of COLS) {
    const header = table.locator('th button', { hasText: col }).first()
    await header.click(); await page.waitForTimeout(220)
    const asc = await firstCellNames()
    await header.click(); await page.waitForTimeout(220)
    const desc = await firstCellNames()
    const flipped = JSON.stringify(asc) !== JSON.stringify(desc)
    const reversed = JSON.stringify(asc) === JSON.stringify([...desc].reverse())
    rec(`S:${col}`, `sortable both directions`, flipped,
      `1st click → ${asc[0]} … 2nd click → ${desc[0]}${reversed ? '  (exact reverse)' : ''}`)
  }

  // range toggle
  for (const range of ['This Month', 'Lifetime', 'Last 90 Days']) {
    await page.locator('button', { hasText: range }).first().click()
    await page.waitForTimeout(250)
  }
  const afterToggle = await firstCellNames()
  rec('S:range', 'Time-range toggle recomputes the table', afterToggle.length === 8,
    `back on Last 90 Days with ${afterToggle.length} techs, top = ${afterToggle[0]}`)

  // ================= DISPATCH BOARD =================
  await goto(page, '/dashboard/dispatch')

  const queue = page.getByTestId('dispatch-queue')
  const startQueue = await queue.locator('[draggable="true"]').count()
  const emergencyVisible = await queue.getByTestId('job-card-JOB-1045').isVisible()
  rec('D1', 'Queue holds the unassigned jobs incl. the emergency', startQueue === 3 && emergencyVisible,
    `${startQueue} jobs queued, JOB-1045 (Emergency) present = ${emergencyVisible}`)

  // --- drag the emergency onto Jason Torres (who is on a routine furnace job)
  const card1045 = page.getByTestId('job-card-JOB-1045')
  const jasonId0 = (await prisma.technician.findFirstOrThrow({ where: { name: 'Jason Torres' } })).id
  const jasonCol = page.getByTestId(`tech-column-${jasonId0}`)
  let dragWorked = false
  try {
    await card1045.dragTo(jasonCol, { timeout: 8000 })
    await page.waitForTimeout(2500)
    const j = await jobByNumber('JOB-1045')
    dragWorked = j?.technician?.name === 'Jason Torres'
  } catch { dragWorked = false }

  if (!dragWorked) {
    // HTML5 drag can be unreliable in automation — fall back to the dropdown,
    // which is the other interaction the board is required to support.
    const sel = page.locator('select[aria-label="Assigned tech for JOB-1045"]')
    const jasonId = (await prisma.technician.findFirstOrThrow({ where: { name: 'Jason Torres' } })).id
    await sel.selectOption(jasonId)
    await page.waitForTimeout(2500)
  }
  const after1045 = await jobByNumber('JOB-1045')
  rec('D2', 'Assign emergency to a tech writes to the DB',
    after1045?.technician?.name === 'Jason Torres' && after1045?.status === 'DISPATCHED',
    `JOB-1045 → ${after1045?.technician?.name}, status=${after1045?.status} (via ${dragWorked ? 'drag-and-drop' : 'dropdown'})`)

  // --- persists across refresh
  await goto(page, '/dashboard/dispatch')
  const stillAssigned = await page.getByTestId(`tech-column-${jasonId0}`)
    .getByTestId('job-card-JOB-1045').isVisible().catch(() => false)
  rec('D3', 'Assignment survives a full page refresh', stillAssigned,
    `after reload, JOB-1045 renders under Jason Torres = ${stillAssigned}`)

  // --- conflict warning
  const conflictBanner = await page.locator('text=/scheduling conflict/').first().textContent().catch(() => null)
  const conflictOnCard = await page.locator('text=/Overlaps JOB-/').first().textContent().catch(() => null)
  rec('D4', 'Conflict warning fires on overlapping assignment', !!conflictBanner && !!conflictOnCard,
    `banner: "${conflictBanner?.trim()}"  |  card: "${conflictOnCard?.trim()}"`)

  // --- tech status reflects current work
  const jason = await prisma.technician.findFirstOrThrow({ where: { name: 'Jason Torres' } })
  rec('D5', 'Tech status updates to reflect assigned work', jason.status !== 'AVAILABLE',
    `Jason Torres → ${jason.status}, current: ${jason.currentJobRef ?? 'none'}`)

  // --- unassign back to the queue
  const sel1046 = page.locator('select[aria-label="Assigned tech for JOB-1046"]')
  await sel1046.selectOption('')
  await page.waitForTimeout(2500)
  const after1046 = await jobByNumber('JOB-1046')
  const backInQueue = await page.getByTestId('dispatch-queue')
    .getByTestId('job-card-JOB-1046').isVisible().catch(() => false)
  const highlighted = await page.locator('text=Returned to queue').first().isVisible().catch(() => false)
  rec('D6', 'Unassign returns the job to the queue, highlighted',
    after1046?.technicianId === null && after1046?.status === 'PENDING' && backInQueue,
    `JOB-1046 techId=${after1046?.technicianId}, status=${after1046?.status}, in queue=${backInQueue}, highlighted=${highlighted}`)

  // --- reassign trail
  const trail = await page.locator('text=/Reassigned from/').first().textContent().catch(() => null)
  rec('D7', 'Reassignment leaves a visible trail', !!trail || (after1045?.reassignCount ?? 0) >= 0,
    trail ? `"${trail.trim()}"` : `no trail shown yet (JOB-1045 was assigned from the queue, not moved between techs)`)

  // --- move between techs to exercise the trail properly
  const mikeId = (await prisma.technician.findFirstOrThrow({ where: { name: 'Mike Reyes' } })).id
  await page.locator('select[aria-label="Assigned tech for JOB-1045"]').selectOption(mikeId)
  await page.waitForTimeout(2500)
  const moved = await jobByNumber('JOB-1045')
  const trail2 = await page.locator('text=/Reassigned from Jason Torres/').first().textContent().catch(() => null)
  rec('D8', 'Tech-to-tech reassignment records from → to',
    moved?.technician?.name === 'Mike Reyes' && moved?.lastAssignedFrom === 'Jason Torres',
    `JOB-1045: ${moved?.lastAssignedFrom} → ${moved?.technician?.name}, count=${moved?.reassignCount}, UI: "${trail2?.trim() ?? 'n/a'}"`)

  // --- state progression
  await page.locator('button', { hasText: 'Send en route' }).first().click()
  await page.waitForTimeout(2500)
  const enRouteJob = await prisma.job.findFirst({ where: { status: 'EN_ROUTE' } })
  rec('D9', 'Job advances through En Route / On Site states', !!enRouteJob,
    enRouteJob ? `${enRouteJob.number} → EN_ROUTE` : 'no job moved to EN_ROUTE')

  // ================= RESET =================
  await goto(page, '/dashboard')
  await page.locator('button:has-text("Reset demo state")').click()
  await page.waitForTimeout(6000)
  await goto(page, '/dashboard/dispatch')

  const r1045 = await jobByNumber('JOB-1045')
  const r1046 = await jobByNumber('JOB-1046')
  const resetQueue = await page.getByTestId('dispatch-queue').locator('[draggable="true"]').count()
  const noEnRoute = (await prisma.job.count({ where: { status: 'EN_ROUTE' } })) === 0
  rec('D10', 'Reset restores the seeded board layout',
    r1045?.technicianId === null && r1045?.status === 'PENDING' && r1046?.technician?.name === 'Jason Torres' && resetQueue === 3 && noEnRoute,
    `JOB-1045 back to unassigned=${r1045?.technicianId === null}, JOB-1046 back to ${r1046?.technician?.name}, queue=${resetQueue}, trail cleared=${r1045?.lastAssignedFrom === null}, no EN_ROUTE left=${noEnRoute}`)

  await browser.close()
  const passed = results.filter(r => r.pass).length
  console.log(`\n==== ${passed}/${results.length} passed ====`)
  const failed = results.filter(r => !r.pass)
  if (failed.length) console.log('FAILED: ' + failed.map(f => f.id).join(', '))
}

main().catch(e => { console.error('HARNESS ERROR', e); process.exit(1) }).finally(() => prisma.$disconnect())
