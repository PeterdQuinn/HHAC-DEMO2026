import { PrismaClient } from '@prisma/client'

// Next dev-mode hot reload re-evaluates modules; without the global cache each
// reload would open a new pool and exhaust Supabase's connection limit.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
