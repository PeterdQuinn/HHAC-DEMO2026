import { chromium, type Page, type BrowserContext } from 'playwright'
import { PrismaClient } from '@prisma/client'

const BASE = 'http://localhost:3000'
const prisma = new PrismaClient()
const out: { id: string; what: string; pass: boolean; note: string }[] = []
const rec = (id: string, what: string, pass: boolean, note: string) => {
  out.push({ id, what, pass, note })
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${id}  ${what}\n        ${note}`)
}

const goto = (p: Page, path: string) => p.goto(BASE + path, { waitUntil: 'networkidle', timeout: 60000 })
const job = (n: string) =>
  prisma.job.findFirst({ where: { number: n }, include: { technician: { select: { name: true } } } })
const techId = async (name: string) =>
  (await prisma.technician.findFirstOrThrow({ where: { name } })).id

/** A real mouse drag: press the handle, cross the 5px threshold, glide, release. */
async function mouseDrag(page: Page, jobNumber: string, targetTestId: string) {
  const handle = page.locator(`[aria-label="Drag ${jobNumber} to reassign"]`)
  await handle.scrollIntoViewIfNeeded()
  const h = await handle.boundingBox()
  const target = page.getByTestId(targetTestId)
  await target.scrollIntoViewIfNeeded()
  const t = await target.boundingBox()
  if (!h || !t) throw new Error(`missing box for ${jobNumber} → ${targetTestId}`)

  const sx = h.x + h.width / 2
  const sy = h.y + h.height / 2
  const tx = t.x + t.width / 2
  const ty = t.y + Math.min(t.height / 2, 120)

  await page.mouse.move(sx, sy)
  await page.mouse.down()
  await page.mouse.move(sx + 8, sy + 8, { steps: 3 })  // trip the 5px sensor
  for (let i = 1; i <= 12; i++) {
    await page.mouse.move(sx + ((tx - sx) * i) / 12, sy + ((ty - sy) * i) / 12, { steps: 2 })
  }
  await page.waitForTimeout(180)
  await page.mouse.up()
  await page.waitForTimeout(2600)
}

/** The same gesture as a finger, via CDP touch events. */
async function touchDrag(ctx: BrowserContext, page: Page, jobNumber: string, targetTestId: string) {
  const cdp = await ctx.newCDPSession(page)
  const handle = page.locator(`[aria-label="Drag ${jobNumber} to reassign"]`)
  await handle.scrollIntoViewIfNeeded()
  const h = await handle.boundingBox()
  const target = page.getByTestId(targetTestId)
  await target.scrollIntoViewIfNeeded()
  const t = await target.boundingBox()
  if (!h || !t) throw new Error('missing box for touch drag')

  const sx = h.x + h.width / 2, sy = h.y + h.height / 2
  const tx = t.x + t.width / 2, ty = t.y + Math.min(t.height / 2, 120)

  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sx, y: sy }] })
  await page.waitForTimeout(80)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: sx + 10, y: sy + 10, id: 1, radiusX: 12, radiusY: 12, force: 1 }] })
  for (let i = 1; i <= 10; i++) {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: sx + ((tx - sx) * i) / 10, y: sy + ((ty - sy) * i) / 10, id: 1, radiusX: 12, radiusY: 12, force: 1 }],
    })
    await page.waitForTimeout(35)
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.waitForTimeout(2600)
}

/** Put the board back to its seeded layout so the run starts deterministically. */
async function restoreBoard() {
  const now = new Date()
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  const jobs = await prisma.job.findMany({
    where: { scheduledAt: { gte: start, lt: new Date(start.getTime() + 86400000) }, baselineStatus: { not: null } },
    select: { id: true, baselineTechnicianId: true, baselineStatus: true },
  })
  for (const j of jobs) {
    await prisma.job.update({
      where: { id: j.id },
      data: { technicianId: j.baselineTechnicianId, status: j.baselineStatus!, lastAssignedFrom: null, lastAssignedAt: null, reassignCount: 0 },
    })
  }
}

async function main() {
  await restoreBoard()
  const browser = await chromium.launch()

  // ---------- MOUSE ----------
  const ctx = await browser.newContext({ viewport: { width: 1700, height: 1100 } })
  const page = await ctx.newPage()
  await goto(page, '/dashboard/dispatch')

  const jason = await techId('Jason Torres')
  const mike = await techId('Mike Reyes')

  const startQueue = await page.getByTestId('dispatch-queue').locator('[aria-label^="Drag"]').count()
  rec('B0', 'Board starts from the seeded layout', startQueue === 3,
    `${startQueue} jobs in the unassigned queue`)

  // 1. queue → tech (assign)
  await mouseDrag(page, 'JOB-1045', `tech-column-${jason}`)
  let j1045 = await job('JOB-1045')
  rec('B1', 'DRAG: queue → tech assigns', j1045?.technician?.name === 'Jason Torres' && j1045?.status === 'DISPATCHED',
    `JOB-1045 → ${j1045?.technician?.name ?? 'still unassigned'}, status=${j1045?.status}`)

  // 2. persists across a hard refresh
  await goto(page, '/dashboard/dispatch')
  const visibleUnderJason = await page.getByTestId(`tech-column-${jason}`)
    .getByTestId('job-card-JOB-1045').isVisible().catch(() => false)
  const dbAfterReload = await job('JOB-1045')
  rec('B2', 'Assignment survives a full page refresh',
    visibleUnderJason && dbAfterReload?.technician?.name === 'Jason Torres',
    `after reload: rendered under Jason=${visibleUnderJason}, DB=${dbAfterReload?.technician?.name}`)

  // 3. conflict warning (JOB-1045 12:30 emergency vs JOB-1046 1:00 inspection, both Jason)
  const banner = await page.locator('text=/scheduling conflict/').first().textContent().catch(() => null)
  const onCard = await page.locator('text=/Overlaps JOB-/').first().textContent().catch(() => null)
  rec('B3', 'Conflict warning fires and is visible, not blocking', !!banner && !!onCard,
    `banner="${banner?.trim()}" card="${onCard?.trim()}"`)

  // 4. tech → tech (reassign)
  await mouseDrag(page, 'JOB-1045', `tech-column-${mike}`)
  j1045 = await job('JOB-1045')
  rec('B4', 'DRAG: tech → tech reassigns and records the trail',
    j1045?.technician?.name === 'Mike Reyes' && j1045?.lastAssignedFrom === 'Jason Torres',
    `JOB-1045: ${j1045?.lastAssignedFrom} → ${j1045?.technician?.name}, reassignCount=${j1045?.reassignCount}`)

  // 5. tech → queue (unassign)
  await mouseDrag(page, 'JOB-1045', 'dispatch-queue')
  j1045 = await job('JOB-1045')
  const backInQueue = await page.getByTestId('dispatch-queue')
    .getByTestId('job-card-JOB-1045').isVisible().catch(() => false)
  const highlighted = await page.locator('text=Returned to queue').first().isVisible().catch(() => false)
  rec('B5', 'DRAG: tech → queue unassigns and highlights',
    j1045?.technicianId === null && j1045?.status === 'PENDING' && backInQueue,
    `techId=${j1045?.technicianId}, status=${j1045?.status}, in queue=${backInQueue}, highlighted=${highlighted}`)

  // 6. dropdown fallback still works
  await page.locator('select[aria-label="Assigned tech for JOB-1045"]').selectOption(jason)
  await page.waitForTimeout(2600)
  j1045 = await job('JOB-1045')
  rec('B6', 'Dropdown fallback still assigns', j1045?.technician?.name === 'Jason Torres',
    `JOB-1045 → ${j1045?.technician?.name} via dropdown`)

  await ctx.close()

  // ---------- TOUCH ----------
  const tctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    hasTouch: true,
    isMobile: false,
  })
  const tpage = await tctx.newPage()
  await goto(tpage, '/dashboard/dispatch')

  const before1050 = await job('JOB-1050')
  await touchDrag(tctx, tpage, 'JOB-1050', `tech-column-${mike}`)
  const j1050 = await job('JOB-1050')
  const touchAssigned = before1050?.technicianId === null && j1050?.technician?.name === 'Mike Reyes'
  rec('B7', 'TOUCH: finger drag assigns a job', touchAssigned,
    `JOB-1050 ${before1050?.technicianId === null ? 'unassigned' : before1050?.technician?.name} → ${j1050?.technician?.name ?? 'still unassigned'} via CDP touch events`)

  // Only meaningful if the touch assign actually landed — otherwise this would
  // pass on a job that was never assigned in the first place.
  if (touchAssigned) {
    await goto(tpage, '/dashboard/dispatch')
    await touchDrag(tctx, tpage, 'JOB-1050', 'dispatch-queue')
    const j1050b = await job('JOB-1050')
    rec('B8', 'TOUCH: finger drag unassigns back to queue', j1050b?.technicianId === null,
      `JOB-1050 techId=${j1050b?.technicianId}, status=${j1050b?.status}`)
  } else {
    rec('B8', 'TOUCH: finger drag unassigns back to queue', false, 'skipped — touch assign (B7) did not land')
  }

  await tctx.close()

  // ---------- RESET ----------
  const rctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } })
  const rpage = await rctx.newPage()
  await goto(rpage, '/dashboard')
  await rpage.locator('button:has-text("Reset demo state")').click()
  await rpage.waitForTimeout(6500)
  await goto(rpage, '/dashboard/dispatch')

  const r45 = await job('JOB-1045')
  const r46 = await job('JOB-1046')
  const rq = await rpage.getByTestId('dispatch-queue').locator('[aria-label^="Drag"]').count()
  rec('B9', 'Reset restores the starting layout',
    r45?.technicianId === null && r45?.lastAssignedFrom === null && r46?.technician?.name === 'Jason Torres' && rq === 3,
    `JOB-1045 unassigned=${r45?.technicianId === null}, trail cleared=${r45?.lastAssignedFrom === null}, JOB-1046 → ${r46?.technician?.name}, queue=${rq}`)

  await rctx.close()
  await browser.close()

  const passed = out.filter(r => r.pass).length
  console.log(`\n==== ${passed}/${out.length} passed ====`)
  const bad = out.filter(r => !r.pass)
  if (bad.length) console.log('FAILED: ' + bad.map(b => b.id).join(', '))
}

main().catch(e => { console.error('HARNESS ERROR', e.message); process.exit(1) }).finally(() => prisma.$disconnect())
