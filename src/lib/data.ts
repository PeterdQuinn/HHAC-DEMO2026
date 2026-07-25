// SEED SOURCE ONLY — the dashboard reads from Postgres via Prisma, not from here.
// prisma/seed.ts loads these records into the database; nothing in src/app imports them.

export type JobStatus = 'pending' | 'dispatched' | 'in-progress' | 'completed' | 'cancelled'
export type TechStatus = 'available' | 'on-job' | 'en-route' | 'off-duty'
export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue'
export type QBStatus = 'synced' | 'pending' | 'error'

export interface Job {
  id: string
  customer: string
  phone: string
  address: string
  tech: string
  techId: number
  type: string
  status: JobStatus
  scheduledTime: string
  amount: number
  notes: string
}

export interface Technician {
  id: number
  name: string
  initials: string
  phone: string
  status: TechStatus
  currentJob: string | null
  todayJobs: number
  todayRevenue: number
  completedJobs: number
  rating: number
  specialties: string[]
  color: string
}

export interface Customer {
  id: number
  name: string
  phone: string
  email: string
  address: string
  lastService: string
  totalJobs: number
  totalSpent: number
  membership: boolean
}

export interface Invoice {
  id: string
  customer: string
  jobType: string
  amount: number
  issued: string
  due: string
  status: InvoiceStatus
  qbStatus: QBStatus
  techName: string
}

export const jobs: Job[] = [
  { id: 'JOB-1041', customer: 'Travis Hensley',    phone: '(602) 555-0182', address: '4821 E Camelback Rd, Scottsdale',  tech: 'Mike Reyes',    techId: 1, type: 'AC Tune-Up',     status: 'completed',  scheduledTime: '8:00 AM',  amount: 189,  notes: 'Annual maintenance, filter replaced' },
  { id: 'JOB-1042', customer: 'Sandra Okafor',     phone: '(480) 555-0213', address: '2204 W Southern Ave, Tempe',       tech: 'Jason Torres',  techId: 2, type: 'Furnace Repair', status: 'in-progress',scheduledTime: '9:30 AM',  amount: 340,  notes: 'Blower motor issue' },
  { id: 'JOB-1043', customer: 'Daniel Marsh',      phone: '(623) 555-0147', address: '1103 N Dobson Rd, Mesa',           tech: 'Dana Lee',      techId: 3, type: 'New Install',    status: 'in-progress',scheduledTime: '10:00 AM', amount: 4800, notes: '5-ton Carrier unit, full install' },
  { id: 'JOB-1044', customer: 'Priya Nambiar',     phone: '(480) 555-0381', address: '5567 S Rural Rd, Chandler',        tech: 'Carlos Mendez', techId: 4, type: 'Duct Cleaning',  status: 'dispatched', scheduledTime: '11:00 AM', amount: 420,  notes: '2,200 sq ft home' },
  { id: 'JOB-1045', customer: 'Kevin Walsh',        phone: '(602) 555-0094', address: '777 E Van Buren St, Phoenix',      tech: 'Mike Reyes',    techId: 1, type: 'Emergency',      status: 'pending',    scheduledTime: '12:30 PM', amount: 275,  notes: 'AC not cooling — 108°F outside' },
  { id: 'JOB-1046', customer: 'Alicia Drummond',   phone: '(480) 555-0562', address: '9021 E Shea Blvd, Scottsdale',    tech: 'Jason Torres',  techId: 2, type: 'Inspection',     status: 'pending',    scheduledTime: '1:00 PM',  amount: 129,  notes: 'Pre-purchase home inspection' },
  { id: 'JOB-1047', customer: 'Ben Alvarez',        phone: '(623) 555-0743', address: '3318 W Glendale Ave, Glendale',   tech: 'Rachel Kim',    techId: 5, type: 'Maintenance',    status: 'completed',  scheduledTime: '8:30 AM',  amount: 159,  notes: 'Bi-annual membership service' },
  { id: 'JOB-1048', customer: 'Tanya Foss',         phone: '(602) 555-0827', address: '1450 E Buckeye Rd, Phoenix',      tech: 'Dana Lee',      techId: 3, type: 'AC Tune-Up',     status: 'completed',  scheduledTime: '9:00 AM',  amount: 189,  notes: '' },
  { id: 'JOB-1049', customer: 'Omar Shabazz',       phone: '(480) 555-0619', address: '6740 S McClintock Dr, Tempe',     tech: 'Carlos Mendez', techId: 4, type: 'Furnace Repair', status: 'cancelled',  scheduledTime: '2:00 PM',  amount: 0,    notes: 'Customer rescheduled' },
  { id: 'JOB-1050', customer: 'Lisa Beaumont',      phone: '(623) 555-0334', address: '2890 N 75th Ave, Phoenix',        tech: 'Tom Briggs',    techId: 6, type: 'New Install',    status: 'pending',    scheduledTime: '3:00 PM',  amount: 6200, notes: '3-ton Lennox unit + smart thermostat' },
  { id: 'JOB-1051', customer: 'Frank Castillo',     phone: '(602) 555-0451', address: '815 N Power Rd, Mesa',            tech: 'Rachel Kim',    techId: 5, type: 'Duct Cleaning',  status: 'completed',  scheduledTime: '7:30 AM',  amount: 380,  notes: '' },
  { id: 'JOB-1052', customer: 'Natalie Hurst',      phone: '(480) 555-0773', address: '4100 N Scottsdale Rd, Scottsdale',tech: 'Tom Briggs',    techId: 6, type: 'Emergency',      status: 'in-progress',scheduledTime: '2:30 PM',  amount: 310,  notes: 'Compressor issue — HVAC down' },
  { id: 'JOB-1053', customer: 'Greg Tanaka',        phone: '(623) 555-0182', address: '5555 W Peoria Ave, Glendale',     tech: 'Mike Reyes',    techId: 1, type: 'Inspection',     status: 'completed',  scheduledTime: '11:30 AM', amount: 129,  notes: '' },
  { id: 'JOB-1054', customer: 'Diane Nguyen',       phone: '(602) 555-0905', address: '1234 E Indian School Rd, Phoenix',tech: 'Jason Torres',  techId: 2, type: 'Maintenance',    status: 'pending',    scheduledTime: '4:00 PM',  amount: 159,  notes: 'Membership renewal + service' },
  { id: 'JOB-1055', customer: 'Marcus Webb',        phone: '(480) 555-0234', address: '7788 E Camelback Rd, Scottsdale', tech: 'Dana Lee',      techId: 3, type: 'AC Tune-Up',     status: 'dispatched', scheduledTime: '3:30 PM',  amount: 189,  notes: '' },
]

export const technicians: Technician[] = [
  { id: 1, name: 'Mike Reyes',    initials: 'MR', phone: '(602) 555-9001', status: 'on-job',   currentJob: 'JOB-1045 — Emergency at 777 E Van Buren', todayJobs: 3, todayRevenue: 593,  completedJobs: 847, rating: 4.9, specialties: ['Emergency', 'AC Tune-Up', 'Inspection'], color: '#3B82F6' },
  { id: 2, name: 'Jason Torres',  initials: 'JT', phone: '(602) 555-9002', status: 'on-job',   currentJob: 'JOB-1042 — Furnace at 2204 W Southern',   todayJobs: 3, todayRevenue: 628,  completedJobs: 612, rating: 4.8, specialties: ['Furnace Repair', 'New Install'],          color: '#8B5CF6' },
  { id: 3, name: 'Dana Lee',      initials: 'DL', phone: '(602) 555-9003', status: 'on-job',   currentJob: 'JOB-1043 — New Install at 1103 N Dobson',  todayJobs: 3, todayRevenue: 5178, completedJobs: 524, rating: 4.9, specialties: ['New Install', 'AC Tune-Up'],              color: '#10B981' },
  { id: 4, name: 'Carlos Mendez', initials: 'CM', phone: '(602) 555-9004', status: 'en-route', currentJob: 'JOB-1044 — Duct Cleaning at 5567 S Rural', todayJobs: 2, todayRevenue: 420,  completedJobs: 431, rating: 4.7, specialties: ['Duct Cleaning', 'Maintenance'],           color: '#F59E0B' },
  { id: 5, name: 'Rachel Kim',    initials: 'RK', phone: '(602) 555-9005', status: 'available',currentJob: null,                                         todayJobs: 2, todayRevenue: 539,  completedJobs: 389, rating: 4.8, specialties: ['Maintenance', 'Duct Cleaning'],           color: '#EC4899' },
  { id: 6, name: 'Tom Briggs',    initials: 'TB', phone: '(602) 555-9006', status: 'on-job',   currentJob: 'JOB-1052 — Emergency at 4100 N Scottsdale', todayJobs: 2, todayRevenue: 6510, completedJobs: 755, rating: 4.6, specialties: ['New Install', 'Emergency'],               color: '#EF4444' },
  { id: 7, name: 'Jess Park',     initials: 'JP', phone: '(602) 555-9007', status: 'off-duty', currentJob: null,                                         todayJobs: 0, todayRevenue: 0,    completedJobs: 210, rating: 4.7, specialties: ['Inspection', 'AC Tune-Up'],               color: '#06B6D4' },
  { id: 8, name: 'Aaron Silva',   initials: 'AS', phone: '(602) 555-9008', status: 'available',currentJob: null,                                         todayJobs: 1, todayRevenue: 189,  completedJobs: 178, rating: 4.5, specialties: ['AC Tune-Up', 'Maintenance'],              color: '#84CC16' },
]

export const customers: Customer[] = [
  { id: 1,  name: 'Travis Hensley',  phone: '(602) 555-0182', email: 'travis.h@email.com',   address: '4821 E Camelback Rd, Scottsdale',  lastService: 'May 15, 2025',  totalJobs: 7,  totalSpent: 2340, membership: true  },
  { id: 2,  name: 'Sandra Okafor',   phone: '(480) 555-0213', email: 'sandra.o@email.com',   address: '2204 W Southern Ave, Tempe',       lastService: 'May 15, 2025',  totalJobs: 3,  totalSpent: 890,  membership: false },
  { id: 3,  name: 'Daniel Marsh',    phone: '(623) 555-0147', email: 'daniel.m@email.com',   address: '1103 N Dobson Rd, Mesa',           lastService: 'May 15, 2025',  totalJobs: 1,  totalSpent: 4800, membership: false },
  { id: 4,  name: 'Priya Nambiar',   phone: '(480) 555-0381', email: 'priya.n@email.com',    address: '5567 S Rural Rd, Chandler',        lastService: 'May 15, 2025',  totalJobs: 5,  totalSpent: 1680, membership: true  },
  { id: 5,  name: 'Kevin Walsh',     phone: '(602) 555-0094', email: 'kevin.w@email.com',    address: '777 E Van Buren St, Phoenix',      lastService: 'May 15, 2025',  totalJobs: 2,  totalSpent: 560,  membership: false },
  { id: 6,  name: 'Alicia Drummond', phone: '(480) 555-0562', email: 'alicia.d@email.com',   address: '9021 E Shea Blvd, Scottsdale',    lastService: 'Apr 28, 2025',  totalJobs: 9,  totalSpent: 3120, membership: true  },
  { id: 7,  name: 'Ben Alvarez',     phone: '(623) 555-0743', email: 'ben.a@email.com',      address: '3318 W Glendale Ave, Glendale',   lastService: 'May 15, 2025',  totalJobs: 4,  totalSpent: 890,  membership: true  },
  { id: 8,  name: 'Tanya Foss',      phone: '(602) 555-0827', email: 'tanya.f@email.com',    address: '1450 E Buckeye Rd, Phoenix',      lastService: 'May 15, 2025',  totalJobs: 2,  totalSpent: 378,  membership: false },
  { id: 9,  name: 'Lisa Beaumont',   phone: '(623) 555-0334', email: 'lisa.b@email.com',     address: '2890 N 75th Ave, Phoenix',        lastService: 'Mar 12, 2025',  totalJobs: 1,  totalSpent: 6200, membership: false },
  { id: 10, name: 'Frank Castillo',  phone: '(602) 555-0451', email: 'frank.c@email.com',    address: '815 N Power Rd, Mesa',            lastService: 'May 15, 2025',  totalJobs: 6,  totalSpent: 1950, membership: true  },
  { id: 11, name: 'Natalie Hurst',   phone: '(480) 555-0773', email: 'natalie.h@email.com',  address: '4100 N Scottsdale Rd, Scottsdale',lastService: 'May 15, 2025',  totalJobs: 3,  totalSpent: 970,  membership: false },
  { id: 12, name: 'Greg Tanaka',     phone: '(623) 555-0182', email: 'greg.t@email.com',     address: '5555 W Peoria Ave, Glendale',     lastService: 'May 15, 2025',  totalJobs: 4,  totalSpent: 780,  membership: false },
  { id: 13, name: 'Diane Nguyen',    phone: '(602) 555-0905', email: 'diane.n@email.com',    address: '1234 E Indian School Rd, Phoenix', lastService: 'Feb 20, 2025', totalJobs: 8,  totalSpent: 2680, membership: true  },
  { id: 14, name: 'Marcus Webb',     phone: '(480) 555-0234', email: 'marcus.w@email.com',   address: '7788 E Camelback Rd, Scottsdale', lastService: 'May 15, 2025',  totalJobs: 2,  totalSpent: 378,  membership: false },
  { id: 15, name: 'Carmen Rivera',   phone: '(623) 555-0881', email: 'carmen.r@email.com',   address: '3300 W Camelback Rd, Phoenix',    lastService: 'Apr 5, 2025',   totalJobs: 5,  totalSpent: 1340, membership: true  },
]

export const invoices: Invoice[] = [
  { id: 'INV-2041', customer: 'Travis Hensley',  jobType: 'AC Tune-Up',     amount: 189,  issued: 'May 15, 2025', due: 'May 15, 2025', status: 'paid',    qbStatus: 'synced',  techName: 'Mike Reyes'    },
  { id: 'INV-2042', customer: 'Ben Alvarez',     jobType: 'Maintenance',    amount: 159,  issued: 'May 15, 2025', due: 'May 15, 2025', status: 'paid',    qbStatus: 'synced',  techName: 'Rachel Kim'    },
  { id: 'INV-2043', customer: 'Tanya Foss',      jobType: 'AC Tune-Up',     amount: 189,  issued: 'May 15, 2025', due: 'May 15, 2025', status: 'paid',    qbStatus: 'synced',  techName: 'Dana Lee'      },
  { id: 'INV-2044', customer: 'Frank Castillo',  jobType: 'Duct Cleaning',  amount: 380,  issued: 'May 15, 2025', due: 'May 15, 2025', status: 'paid',    qbStatus: 'synced',  techName: 'Rachel Kim'    },
  { id: 'INV-2045', customer: 'Greg Tanaka',     jobType: 'Inspection',     amount: 129,  issued: 'May 15, 2025', due: 'May 15, 2025', status: 'paid',    qbStatus: 'synced',  techName: 'Mike Reyes'    },
  { id: 'INV-2046', customer: 'Sandra Okafor',   jobType: 'Furnace Repair', amount: 340,  issued: 'May 15, 2025', due: 'May 22, 2025', status: 'sent',    qbStatus: 'pending', techName: 'Jason Torres'  },
  { id: 'INV-2047', customer: 'Daniel Marsh',    jobType: 'New Install',    amount: 4800, issued: 'May 15, 2025', due: 'May 22, 2025', status: 'sent',    qbStatus: 'pending', techName: 'Dana Lee'      },
  { id: 'INV-2048', customer: 'Natalie Hurst',   jobType: 'Emergency',      amount: 310,  issued: 'May 15, 2025', due: 'May 22, 2025', status: 'draft',   qbStatus: 'pending', techName: 'Tom Briggs'    },
  { id: 'INV-2049', customer: 'Alicia Drummond', jobType: 'Maintenance',    amount: 159,  issued: 'Apr 28, 2025', due: 'May 12, 2025', status: 'overdue', qbStatus: 'synced',  techName: 'Rachel Kim'    },
  { id: 'INV-2050', customer: 'Carmen Rivera',   jobType: 'AC Tune-Up',     amount: 189,  issued: 'Apr 5, 2025',  due: 'Apr 20, 2025', status: 'paid',    qbStatus: 'synced',  techName: 'Mike Reyes'    },
  { id: 'INV-2051', customer: 'Diane Nguyen',    jobType: 'Emergency',      amount: 425,  issued: 'Feb 20, 2025', due: 'Mar 6, 2025',  status: 'paid',    qbStatus: 'synced',  techName: 'Tom Briggs'    },
  { id: 'INV-2052', customer: 'Lisa Beaumont',   jobType: 'New Install',    amount: 6200, issued: 'Mar 12, 2025', due: 'Mar 26, 2025', status: 'paid',    qbStatus: 'synced',  techName: 'Tom Briggs'    },
]

export const revenueWeekly = [
  { day: 'Mon', revenue: 4820, jobs: 9  },
  { day: 'Tue', revenue: 6340, jobs: 12 },
  { day: 'Wed', revenue: 5910, jobs: 11 },
  { day: 'Thu', revenue: 7280, jobs: 14 },
  { day: 'Fri', revenue: 8420, jobs: 15 },
  { day: 'Sat', revenue: 3200, jobs: 6  },
  { day: 'Sun', revenue: 1800, jobs: 3  },
]

export const revenueMonthly = [
  { month: 'Jun',  revenue: 48200 },
  { month: 'Jul',  revenue: 61400 },
  { month: 'Aug',  revenue: 74800 },
  { month: 'Sep',  revenue: 58300 },
  { month: 'Oct',  revenue: 42100 },
  { month: 'Nov',  revenue: 38600 },
  { month: 'Dec',  revenue: 31200 },
  { month: 'Jan',  revenue: 29400 },
  { month: 'Feb',  revenue: 35700 },
  { month: 'Mar',  revenue: 49800 },
  { month: 'Apr',  revenue: 63200 },
  { month: 'May',  revenue: 71400 },
]

export const jobTypeBreakdown = [
  { name: 'AC Tune-Up',     value: 32, color: '#3B82F6' },
  { name: 'Furnace Repair', value: 18, color: '#8B5CF6' },
  { name: 'New Install',    value: 14, color: '#10B981' },
  { name: 'Duct Cleaning',  value: 16, color: '#F59E0B' },
  { name: 'Emergency',      value: 12, color: '#EF4444' },
  { name: 'Maintenance',    value: 8,  color: '#E8581A' },
]
