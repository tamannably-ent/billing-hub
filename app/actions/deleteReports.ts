// app/actions/deleteReports.ts (Optimized Safe Parallel Processing Engine)
'use server';

import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { verifyTwoFactorToken } from './twoFactor';
import { revalidatePath } from 'next/cache';

export async function deleteMonthlyRecordsAction(payload: {
  months: string[];
  activeTab: 'FTTH' | 'LEASED_LINE';
  twoFactorCode: string;
}) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== 'ADMIN') {
      return { success: false, error: 'Unauthorized administrative action access.' };
    }

    // 1. Mandatory 2FA Re-Authentication verification step-up guard
    const verify2FA = await verifyTwoFactorToken(session.user?.email || '', payload.twoFactorCode);
    if (!verify2FA.success) {
      return { success: false, error: verify2FA.error || 'Security code verification rejected.' };
    }

    const targetsSet = new Set(payload.months);
    const CHUNK_SIZE = 50; // Groups processing streams cleanly to conform to Atlas pooling bandwidth limits

    if (payload.activeTab === 'FTTH') {
      const subscribers = await prisma.subscriber.findMany({
        where: {
          billingRecords: {
            some: {
              billingMonth: { in: payload.months }
            }
          }
        },
        select: { id: true, billingRecords: true }
      });

      const updates = subscribers.map((sub) => {
        const cleanRecords = (sub.billingRecords || []).filter(
          (rec: any) => !targetsSet.has(rec.commissionMonth)
        );
        return {
          id: sub.id,
          data: { billingRecords: cleanRecords }
        };
      });

      // 🚀 2. PROCESS UPDATES CONCURRENTLY IN CONTROLLED BATCHES TO PREVENT LOCK TIMEOUTS
      for (let i = 0; i < updates.length; i += CHUNK_SIZE) {
        const chunk = updates.slice(i, i + CHUNK_SIZE);
        await Promise.all(
          chunk.map(item => prisma.subscriber.update({
            where: { id: item.id },
            data: item.data
          }))
        );
      }
    } else {
      const circuits = await prisma.leasedLine.findMany({
        where: {
          billingRecords: {
            some: {
              commissionMonth: { in: payload.months }
            }
          }
        },
        select: { id: true, billingRecords: true }
      });

      const updates = circuits.map((lc) => {
        const cleanRecords = (lc.billingRecords || []).filter(
          (rec: any) => !targetsSet.has(rec.commissionMonth)
        );
        return {
          id: lc.id,
          data: { billingRecords: cleanRecords }
        };
      });

      // 🚀 PROCESS LEASED LINE BATCH UPDATES IN PARALLEL
      for (let i = 0; i < updates.length; i += CHUNK_SIZE) {
        const chunk = updates.slice(i, i + CHUNK_SIZE);
        await Promise.all(
          chunk.map(item => prisma.leasedLine.update({
            where: { id: item.id },
            data: item.data
          }))
        );
      }
    }

    // 3. Purge empty profiles to maximize your MongoDB logical storage size limits cleanly
    await Promise.all([
      prisma.subscriber.deleteMany({ where: { billingRecords: { equals: [] } } }),
      prisma.leasedLine.deleteMany({ where: { billingRecords: { equals: [] } } })
    ]);

    revalidatePath('/dashboard');
    return { success: true, message: `Successfully purged ${payload.months.join(', ')} cycles from the database.` };
  } catch (error: any) {
    console.error('Purge transaction error:', error);
    return { success: false, error: error.message || 'Deletion operation transaction timed out.' };
  }
}
