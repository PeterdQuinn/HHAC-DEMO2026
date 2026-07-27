import { type ClassValue, clsx } from 'clsx'

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

export function formatCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
}

export function formatCurrencyFull(n: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

function relLuminance(hex: string): number {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h
  const [r, g, b] = [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16) / 255)
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4))
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

/**
 * Avatar chip that always carries legible white initials.
 *
 * Technician colours span deep blue to lime, and the light half of that palette
 * can't hold white text at AA. Rather than flipping the initials to black —
 * which only reaches 4.2:1 on the mid-tones — the chip itself is darkened just
 * enough to clear 4.5:1, so every avatar reads the same way.
 */
export function avatarStyle(hex: string): { backgroundColor: string; color: string } {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h
  let [r, g, b] = [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16))

  for (let i = 0; i < 12; i++) {
    const bg = `#${[r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`
    if (1.05 / (relLuminance(bg) + 0.05) >= 4.5) return { backgroundColor: bg, color: '#FFFFFF' }
    r *= 0.88
    g *= 0.88
    b *= 0.88
  }
  return { backgroundColor: '#1F2937', color: '#FFFFFF' }
}
