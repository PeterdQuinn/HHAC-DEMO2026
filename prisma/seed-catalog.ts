import type { ServiceCategory } from '@prisma/client'

/**
 * Static inputs for the seed: the pricebook, the service catalog historical
 * jobs are drawn from, and name/address pools used to build a believable
 * customer base. Everything here is data only — no DB access.
 */

// ---------------------------------------------------------------------------
// Pricebook
// ---------------------------------------------------------------------------

export interface PricebookSeed {
  code: string
  name: string
  description?: string
  category: ServiceCategory
  tier?: 'bronze' | 'silver' | 'gold'
  unitPrice: number
  unitCost: number
  unit?: string
}

/**
 * Tiered items are grouped by category + tier; the quote presenter sums a
 * group to produce the Bronze / Silver / Gold options for a job. Untiered
 * items are ordinary catalog lines.
 */
export const pricebook: PricebookSeed[] = [
  // --- INSTALL: Bronze ---
  { code: 'INS-B01', name: '14.3 SEER2 Single-Stage Condenser', description: '3-ton builder-grade outdoor unit', category: 'INSTALL', tier: 'bronze', unitPrice: 3850, unitCost: 2280 },
  { code: 'INS-B02', name: 'Matched Evaporator Coil', description: 'Cased coil, R-410A compatible', category: 'INSTALL', tier: 'bronze', unitPrice: 890, unitCost: 505 },
  { code: 'INS-B03', name: 'Standard Install Labor', description: 'One-day two-tech changeout', category: 'INSTALL', tier: 'bronze', unitPrice: 1400, unitCost: 620, unit: 'job' },
  { code: 'INS-B04', name: 'Programmable Thermostat', description: '7-day programmable, non-connected', category: 'INSTALL', tier: 'bronze', unitPrice: 180, unitCost: 74 },
  { code: 'INS-B05', name: '1-Year Labor Warranty', description: 'Covers install labor for 12 months', category: 'INSTALL', tier: 'bronze', unitPrice: 220, unitCost: 40 },

  // --- INSTALL: Silver ---
  { code: 'INS-S01', name: '16 SEER2 Two-Stage Condenser', description: 'Quieter two-stage compressor, 10-yr parts', category: 'INSTALL', tier: 'silver', unitPrice: 5200, unitCost: 3010 },
  { code: 'INS-S02', name: 'Variable-Speed Air Handler', description: 'ECM blower, improved humidity control', category: 'INSTALL', tier: 'silver', unitPrice: 1650, unitCost: 940 },
  { code: 'INS-S03', name: 'Premium Install Labor + Line Set', description: 'New line set, pad, disconnect and permit', category: 'INSTALL', tier: 'silver', unitPrice: 1750, unitCost: 780, unit: 'job' },
  { code: 'INS-S04', name: 'Smart Wi-Fi Thermostat', description: 'App control, scheduling, usage reports', category: 'INSTALL', tier: 'silver', unitPrice: 320, unitCost: 148 },
  { code: 'INS-S05', name: '5-Year Parts & Labor Warranty', description: 'Full coverage, no deductible', category: 'INSTALL', tier: 'silver', unitPrice: 260, unitCost: 55 },

  // --- INSTALL: Gold ---
  { code: 'INS-G01', name: '20 SEER2 Variable-Speed Inverter System', description: 'Top-tier efficiency, near-silent operation', category: 'INSTALL', tier: 'gold', unitPrice: 7900, unitCost: 4520 },
  { code: 'INS-G02', name: 'Variable-Speed Air Handler + Cased Coil', description: 'Fully matched inverter-ready air handler', category: 'INSTALL', tier: 'gold', unitPrice: 2150, unitCost: 1220 },
  { code: 'INS-G03', name: 'Full Install Labor, Line Set & Pad', description: 'Complete changeout including electrical', category: 'INSTALL', tier: 'gold', unitPrice: 2100, unitCost: 930, unit: 'job' },
  { code: 'INS-G04', name: 'Smart Thermostat + Zoning Controller', description: 'Two-zone damper control with app access', category: 'INSTALL', tier: 'gold', unitPrice: 780, unitCost: 360 },
  { code: 'INS-G05', name: 'Whole-Home Media Air Cleaner', description: 'MERV 16 filtration cabinet', category: 'INSTALL', tier: 'gold', unitPrice: 560, unitCost: 245 },
  { code: 'INS-G06', name: '10-Year Parts & Labor Warranty', description: 'Decade of full coverage, transferable', category: 'INSTALL', tier: 'gold', unitPrice: 450, unitCost: 95 },

  // --- REPAIR: Bronze ---
  { code: 'RPR-B01', name: 'Diagnostic & System Test', description: 'Full electrical and refrigerant check', category: 'REPAIR', tier: 'bronze', unitPrice: 89, unitCost: 32 },
  { code: 'RPR-B02', name: 'Run Capacitor Replacement', description: 'OEM-spec dual run capacitor', category: 'REPAIR', tier: 'bronze', unitPrice: 165, unitCost: 48 },
  { code: 'RPR-B03', name: 'Standard Repair Labor (1 hr)', category: 'REPAIR', tier: 'bronze', unitPrice: 145, unitCost: 62, unit: 'hour' },
  { code: 'RPR-B04', name: '90-Day Repair Warranty', category: 'REPAIR', tier: 'bronze', unitPrice: 81, unitCost: 15 },

  // --- REPAIR: Silver ---
  { code: 'RPR-S01', name: 'Diagnostic & Full System Test', description: 'Includes airflow and static pressure', category: 'REPAIR', tier: 'silver', unitPrice: 89, unitCost: 32 },
  { code: 'RPR-S02', name: 'OEM Blower Motor Replacement', description: 'Factory motor with new mounting hardware', category: 'REPAIR', tier: 'silver', unitPrice: 610, unitCost: 335 },
  { code: 'RPR-S03', name: 'Repair Labor (3 hr)', category: 'REPAIR', tier: 'silver', unitPrice: 385, unitCost: 166, unit: 'hour' },
  { code: 'RPR-S04', name: 'Refrigerant Top-Off (2 lb)', description: 'R-410A with leak check', category: 'REPAIR', tier: 'silver', unitPrice: 156, unitCost: 68, unit: 'lb' },

  // --- REPAIR: Gold ---
  { code: 'RPR-G01', name: 'Diagnostic & Full System Test', category: 'REPAIR', tier: 'gold', unitPrice: 89, unitCost: 32 },
  { code: 'RPR-G02', name: 'OEM Blower Motor + Control Board', description: 'Motor, module and control board replaced', category: 'REPAIR', tier: 'gold', unitPrice: 1180, unitCost: 655 },
  { code: 'RPR-G03', name: 'Repair Labor (5 hr)', category: 'REPAIR', tier: 'gold', unitPrice: 640, unitCost: 276, unit: 'hour' },
  { code: 'RPR-G04', name: 'Refrigerant Recharge (4 lb)', description: 'R-410A with full leak search', category: 'REPAIR', tier: 'gold', unitPrice: 312, unitCost: 136, unit: 'lb' },
  { code: 'RPR-G05', name: 'Duct Seal & Airflow Balance', description: 'Mastic seal at plenum and boots', category: 'REPAIR', tier: 'gold', unitPrice: 489, unitCost: 205 },
  { code: 'RPR-G06', name: '2-Year Repair Warranty', category: 'REPAIR', tier: 'gold', unitPrice: 150, unitCost: 28 },

  // --- MAINTENANCE: Bronze ---
  { code: 'MNT-B01', name: 'Single-System Tune-Up', description: '21-point seasonal inspection', category: 'MAINTENANCE', tier: 'bronze', unitPrice: 129, unitCost: 46 },
  { code: 'MNT-B02', name: 'Standard Filter Replacement', category: 'MAINTENANCE', tier: 'bronze', unitPrice: 35, unitCost: 11 },
  { code: 'MNT-B03', name: 'Condensate Line Flush', category: 'MAINTENANCE', tier: 'bronze', unitPrice: 25, unitCost: 6 },

  // --- MAINTENANCE: Silver ---
  { code: 'MNT-S01', name: 'Bi-Annual Tune-Up (2 visits)', description: 'Spring cooling and fall heating visits', category: 'MAINTENANCE', tier: 'silver', unitPrice: 258, unitCost: 92 },
  { code: 'MNT-S02', name: 'Media Filter Replacement', description: 'MERV 11 pleated media', category: 'MAINTENANCE', tier: 'silver', unitPrice: 85, unitCost: 30 },
  { code: 'MNT-S03', name: 'Coil Clean & Condensate Treatment', category: 'MAINTENANCE', tier: 'silver', unitPrice: 95, unitCost: 34 },
  { code: 'MNT-S04', name: 'Priority Scheduling', description: 'Front-of-line booking for 12 months', category: 'MAINTENANCE', tier: 'silver', unitPrice: 30, unitCost: 0 },

  // --- MAINTENANCE: Gold ---
  { code: 'MNT-G01', name: 'Comfort Club Membership (Annual)', description: 'Full membership with all benefits', category: 'MAINTENANCE', tier: 'gold', unitPrice: 420, unitCost: 105 },
  { code: 'MNT-G02', name: 'Bi-Annual Tune-Up + Coil Deep Clean', category: 'MAINTENANCE', tier: 'gold', unitPrice: 340, unitCost: 128 },
  { code: 'MNT-G03', name: 'Whole-Home Duct Cleaning', description: 'All supply and return runs, NADCA method', category: 'MAINTENANCE', tier: 'gold', unitPrice: 280, unitCost: 112 },
  { code: 'MNT-G04', name: '15% Discount on All Repairs', description: 'Applied automatically for 12 months', category: 'MAINTENANCE', tier: 'gold', unitPrice: 0, unitCost: 0 },
  { code: 'MNT-G05', name: 'No Overtime Charges', description: 'Nights and weekends billed at day rate', category: 'MAINTENANCE', tier: 'gold', unitPrice: 100, unitCost: 20 },

  // --- EMERGENCY: Bronze ---
  { code: 'EMG-B01', name: 'After-Hours Emergency Dispatch', category: 'EMERGENCY', tier: 'bronze', unitPrice: 149, unitCost: 55 },
  { code: 'EMG-B02', name: 'Emergency Diagnostic', category: 'EMERGENCY', tier: 'bronze', unitPrice: 116, unitCost: 42 },
  { code: 'EMG-B03', name: 'Emergency Labor (1 hr)', category: 'EMERGENCY', tier: 'bronze', unitPrice: 130, unitCost: 58, unit: 'hour' },

  // --- EMERGENCY: Silver ---
  { code: 'EMG-S01', name: 'After-Hours Emergency Dispatch', category: 'EMERGENCY', tier: 'silver', unitPrice: 149, unitCost: 55 },
  { code: 'EMG-S02', name: 'Emergency Diagnostic', category: 'EMERGENCY', tier: 'silver', unitPrice: 116, unitCost: 42 },
  { code: 'EMG-S03', name: 'Emergency Labor (3 hr)', category: 'EMERGENCY', tier: 'silver', unitPrice: 390, unitCost: 174, unit: 'hour' },
  { code: 'EMG-S04', name: 'Common Failure Part Kit', description: 'Capacitor, contactor and hard-start', category: 'EMERGENCY', tier: 'silver', unitPrice: 210, unitCost: 88 },
  { code: 'EMG-S05', name: 'Portable Cooling Loaner', description: 'Drop-off unit until repair completes', category: 'EMERGENCY', tier: 'silver', unitPrice: 120, unitCost: 35 },

  // --- EMERGENCY: Gold ---
  { code: 'EMG-G01', name: 'Priority Emergency Dispatch (2-hr window)', category: 'EMERGENCY', tier: 'gold', unitPrice: 199, unitCost: 72 },
  { code: 'EMG-G02', name: 'Full System Diagnostic', category: 'EMERGENCY', tier: 'gold', unitPrice: 116, unitCost: 42 },
  { code: 'EMG-G03', name: 'Emergency Labor (6 hr, 2 techs)', category: 'EMERGENCY', tier: 'gold', unitPrice: 880, unitCost: 396, unit: 'hour' },
  { code: 'EMG-G04', name: 'Compressor Hard-Start Kit + Contactor', category: 'EMERGENCY', tier: 'gold', unitPrice: 465, unitCost: 208 },
  { code: 'EMG-G05', name: 'Refrigerant Recharge (4 lb)', category: 'EMERGENCY', tier: 'gold', unitPrice: 312, unitCost: 136, unit: 'lb' },
  { code: 'EMG-G06', name: 'Portable Cooling Loaner + Setup', category: 'EMERGENCY', tier: 'gold', unitPrice: 178, unitCost: 52 },
  { code: 'EMG-G07', name: '1-Year Emergency Priority Membership', category: 'EMERGENCY', tier: 'gold', unitPrice: 300, unitCost: 70 },

  // --- Untiered catalog items ---
  { code: 'PRT-1001', name: 'Dual Run Capacitor 45/5 MFD', category: 'REPAIR', unitPrice: 165, unitCost: 48 },
  { code: 'PRT-1002', name: 'Contactor 30A 2-Pole', category: 'REPAIR', unitPrice: 138, unitCost: 41 },
  { code: 'PRT-1003', name: 'Condenser Fan Motor 1/4 HP', category: 'REPAIR', unitPrice: 425, unitCost: 218 },
  { code: 'PRT-1004', name: 'Furnace Igniter (Hot Surface)', category: 'REPAIR', unitPrice: 195, unitCost: 62 },
  { code: 'PRT-1005', name: 'TXV Valve Replacement', category: 'REPAIR', unitPrice: 640, unitCost: 305 },
  { code: 'SVC-2001', name: 'Standard Service Call', description: 'Weekday business-hours dispatch', category: 'REPAIR', unitPrice: 89, unitCost: 30, unit: 'call' },
  { code: 'SVC-2002', name: 'Duct Cleaning — Standard Home', description: 'Up to 2,000 sq ft', category: 'MAINTENANCE', unitPrice: 380, unitCost: 152 },
  { code: 'SVC-2003', name: 'Duct Cleaning — Large Home', description: '2,000–3,500 sq ft', category: 'MAINTENANCE', unitPrice: 420, unitCost: 168 },
  { code: 'SVC-2004', name: 'Pre-Purchase Home Inspection', category: 'MAINTENANCE', unitPrice: 129, unitCost: 44 },
  { code: 'SVC-2005', name: 'Smart Thermostat Install (Labor)', category: 'INSTALL', unitPrice: 185, unitCost: 72, unit: 'job' },
]

// ---------------------------------------------------------------------------
// Service catalog used to generate historical jobs
// ---------------------------------------------------------------------------

export interface ServiceSeed {
  serviceType: string
  category: ServiceCategory
  amount: number
  /** Relative likelihood when the generator picks a job. */
  weight: number
}

export const services: ServiceSeed[] = [
  { serviceType: 'AC Tune-Up', category: 'MAINTENANCE', amount: 189, weight: 10 },
  { serviceType: 'Maintenance', category: 'MAINTENANCE', amount: 159, weight: 8 },
  { serviceType: 'Inspection', category: 'MAINTENANCE', amount: 129, weight: 6 },
  { serviceType: 'Duct Cleaning', category: 'MAINTENANCE', amount: 380, weight: 5 },
  { serviceType: 'Duct Cleaning', category: 'MAINTENANCE', amount: 420, weight: 3 },
  { serviceType: 'Furnace Repair', category: 'REPAIR', amount: 340, weight: 7 },
  { serviceType: 'AC Repair', category: 'REPAIR', amount: 385, weight: 7 },
  { serviceType: 'Thermostat Install', category: 'REPAIR', amount: 265, weight: 4 },
  { serviceType: 'Coil Replacement', category: 'REPAIR', amount: 1250, weight: 2 },
  { serviceType: 'Emergency', category: 'EMERGENCY', amount: 275, weight: 4 },
  { serviceType: 'Emergency', category: 'EMERGENCY', amount: 310, weight: 3 },
  { serviceType: 'Emergency', category: 'EMERGENCY', amount: 425, weight: 3 },
  { serviceType: 'New Install', category: 'INSTALL', amount: 4800, weight: 3 },
  { serviceType: 'New Install', category: 'INSTALL', amount: 6200, weight: 2 },
  { serviceType: 'Heat Pump Install', category: 'INSTALL', amount: 7400, weight: 1 },
]

/** Small-ticket services only — used to close in on an exact monthly target. */
export const smallServices = services.filter(s => s.amount <= 450)

// ---------------------------------------------------------------------------
// Customer name / address pools
// ---------------------------------------------------------------------------

export const firstNames = [
  'Marcus', 'Elena', 'Derek', 'Yolanda', 'Curtis', 'Nadia', 'Preston', 'Imani',
  'Roland', 'Bianca', 'Vincent', 'Talia', 'Hector', 'Simone', 'Grant', 'Rosa',
  'Damon', 'Kiara', 'Trevor', 'Maritza', 'Warren', 'Camila', 'Desmond', 'Farrah',
  'Lionel', 'Adriana', 'Sterling', 'Noelle', 'Emmett', 'Zara', 'Rafael', 'Corinne',
  'Malcolm', 'Delphine', 'Barrett', 'Anaya', 'Gustavo', 'Lorena', 'Wendell', 'Sabrina',
  'Terrence', 'Odette', 'Kendrick', 'Marisol', 'Bennett', 'Renata', 'Alonzo', 'Fiona',
  'Clifton', 'Josefina', 'Nolan', 'Beatriz', 'Sylvester', 'Winona', 'Dorian', 'Leilani',
]

export const lastNames = [
  'Whitfield', 'Cabrera', 'Ainsworth', 'Delacruz', 'Kowalski', 'Ferreira', 'Bhatt',
  'Novak', 'Oyelaran', 'Sandoval', 'Merritt', 'Vasquez', 'Lindqvist', 'Achebe',
  'Bautista', 'Thorne', 'Escamilla', 'Ravenel', 'Nakashima', 'Guerrero', 'Ellsworth',
  'Pahlavi', 'Castellanos', 'Brantley', 'Odom', 'Villanueva', 'Sinclair', 'Marchetti',
  'Duarte', 'Kingsley', 'Alvarado', 'Fairbanks', 'Montoya', 'Radcliffe', 'Sepulveda',
  'Waverly', 'Ibarra', 'Holloway', 'Quintero', 'Ashford', 'Barragan', 'Whitmore',
  'Zavala', 'Prescott', 'Rendon', 'Langford', 'Solano', 'Wexley', 'Trujillo', 'Corbin',
]

export const streets = [
  'E Thomas Rd', 'W Bell Rd', 'N 51st Ave', 'S Alma School Rd', 'E Baseline Rd',
  'W Chandler Blvd', 'N Hayden Rd', 'E Bethany Home Rd', 'W Union Hills Dr',
  'S Gilbert Rd', 'E Greenway Pkwy', 'N Litchfield Rd', 'W Northern Ave',
  'E Ray Rd', 'S Priest Dr', 'N Tatum Blvd', 'W Deer Valley Rd', 'E Guadalupe Rd',
  'N Cave Creek Rd', 'W Olive Ave', 'E Warner Rd', 'S Country Club Dr',
  'N Scottsdale Rd', 'E Chaparral Rd', 'W Peoria Ave', 'E McDowell Rd',
]

export const cities = [
  'Phoenix', 'Scottsdale', 'Tempe', 'Mesa', 'Chandler', 'Glendale',
  'Gilbert', 'Peoria', 'Surprise', 'Avondale',
]

export const areaCodes = ['602', '480', '623', '928']

// ---------------------------------------------------------------------------
// Parts purchased on jobs (money out)
// ---------------------------------------------------------------------------

export const partsCatalog = [
  { item: 'R-410A Refrigerant (25 lb cylinder)', vendor: 'Ferguson HVAC', cost: 285, category: 'Refrigerant' },
  { item: 'Dual Run Capacitor 45/5 MFD', vendor: 'Johnstone Supply', cost: 42, category: 'Parts' },
  { item: 'Contactor 30A 2-Pole', vendor: 'Johnstone Supply', cost: 38, category: 'Parts' },
  { item: 'Condenser Fan Motor 1/4 HP', vendor: 'Ferguson HVAC', cost: 218, category: 'Parts' },
  { item: 'Hot Surface Igniter', vendor: 'Johnstone Supply', cost: 58, category: 'Parts' },
  { item: 'MERV 11 Pleated Filter (case of 12)', vendor: 'Baker Distributing', cost: 96, category: 'Consumables' },
  { item: 'Copper Line Set 3/4" x 25ft', vendor: 'Ferguson HVAC', cost: 165, category: 'Materials' },
  { item: 'Condenser Pad 36" x 36"', vendor: 'Baker Distributing', cost: 74, category: 'Materials' },
  { item: '3-Ton Condensing Unit (14.3 SEER2)', vendor: 'Carrier Dealer Direct', cost: 2280, category: 'Equipment' },
  { item: '4-Ton Two-Stage Condenser', vendor: 'Carrier Dealer Direct', cost: 3010, category: 'Equipment' },
  { item: 'Variable-Speed Air Handler', vendor: 'Lennox PartsPlus', cost: 1220, category: 'Equipment' },
  { item: 'Cased Evaporator Coil', vendor: 'Lennox PartsPlus', cost: 505, category: 'Equipment' },
  { item: 'Smart Wi-Fi Thermostat', vendor: 'Johnstone Supply', cost: 148, category: 'Parts' },
  { item: 'Flexible Duct R-8 (25ft)', vendor: 'Baker Distributing', cost: 112, category: 'Materials' },
  { item: 'Compressor Hard-Start Kit', vendor: 'Johnstone Supply', cost: 64, category: 'Parts' },
]

// ---------------------------------------------------------------------------
// Missed-call queue for the Twilio walkthrough
// ---------------------------------------------------------------------------

export const missedCallQueue = [
  {
    callerName: 'Rhonda Delacroix',
    callerPhone: '(602) 555-0714',
    callerAddress: '3915 E Indian School Rd, Phoenix',
    reason: 'AC blowing warm air — upstairs unreachable',
  },
  {
    callerName: 'Wesley Amara',
    callerPhone: '(480) 555-0329',
    callerAddress: '1820 W Elliot Rd, Chandler',
    reason: 'Needs quote on full system replacement',
  },
  {
    callerName: 'Priscilla Vance',
    callerPhone: '(623) 555-0588',
    callerAddress: '9440 N 59th Ave, Glendale',
    reason: 'Thermostat blank, no cooling since morning',
  },
  {
    callerName: 'Ibrahim Toussaint',
    callerPhone: '(602) 555-0961',
    callerAddress: '2733 E Osborn Rd, Phoenix',
    reason: 'Annual tune-up scheduling',
  },
  {
    callerName: 'Georgia Lindqvist',
    callerPhone: '(480) 555-0147',
    callerAddress: '6605 S McClintock Dr, Tempe',
    reason: 'Water pooling around indoor unit',
  },
]

/** Message the auto-responder sends back on a missed call. */
export function autoTextBody(companyName: string): string {
  return (
    `Hi! This is ${companyName}. Sorry we missed your call — ` +
    `we're on a job right now. Reply here and a dispatcher will text you back in ` +
    `under 5 minutes, or we can get you on the schedule today.`
  )
}
