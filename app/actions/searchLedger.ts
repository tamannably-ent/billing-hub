// app/actions/searchLedger.ts
'use server';

import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

export async function searchAllClientLedgerRecords(query: string) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== 'ADMIN') {
      return { success: false, error: 'Unauthorized administrative access.' };
    }

    const cleanQuery = String(query || '').trim();
    if (!cleanQuery) return { success: true, records: [] };

    // Scan both collections concurrently using an OR criteria lookup pass
    const [ftthMatches, llMatches] = await Promise.all([
      prisma.subscriber.findMany({
        where: {
          OR: [
            { telephoneNum: { contains: cleanQuery, mode: 'insensitive' } },
            { billingAccountNum: { contains: cleanQuery, mode: 'insensitive' } }
          ]
        }
      }),
      prisma.leasedLine.findMany({
        where: {
          OR: [
            { lcId: { contains: cleanQuery, mode: 'insensitive' } },
            { billingAccountNum: { contains: cleanQuery, mode: 'insensitive' } }
          ]
        }
      })
    ]);

    const results: any[] = [];

    // Map upgraded FTTH rows completely
    ftthMatches.forEach((sub) => {
      (sub.billingRecords || []).forEach((rec: any) => {
        results.push({
          type: 'FTTH',
          account: sub.billingAccountNum,
          phone: sub.telephoneNum,
          bbId: sub.bbUserId || '-',
          oltIp: sub.oltIpAddress || '-',
          maintFranchisee: sub.maintFranchiseeCode || '-',
          startDate: sub.serviceStartDate ? new Date(sub.serviceStartDate).toLocaleDateString('en-IN') : '-',
          // Sub-document array variables
          billingMonth: rec.billingMonth,
          billNumber: rec.billNumber || '-',
          billingCycleId: rec.billingCycleId || '-',
          commType: rec.commType || 'MONTHLY',
          franchiseeServiceCode: rec.franchiseeServiceCode || '-',
          billAmount: rec.billAmount || 0,
          paidAmount: rec.paidAmount || 0,
          settledCharge: rec.settledCharge || 0,
          ftthFmc: rec.ftthFmc || 0,
          ftthDis: rec.ftthDis || 0,
          ottFee: rec.ottFee || 0,
          ftthbbUsage: rec.ftthbbUsage || 0,
          ftthbbUsageDiscount: rec.ftthbbUsageDiscount || 0,
          ftthvUsage: rec.ftthvUsage || 0,
          ftthvUsageDiscount: rec.ftthvUsageDiscount || 0,
          ftthOntFee: rec.ftthOntFee || 0,
          ftthOntDis: rec.ftthOntDis || 0,
          ftthOntPercent: rec.ftthOntPercent || 0,
          creditNote: rec.creditNote || 0,
          paymentReversal: rec.paymentReversal || 0,
          revenueShare: rec.revenueShareAmtGenerated || 0,
          sharePercent: rec.revenueSharePercent || 0,
          otf: rec.otf || 0,
          darkFiber: rec.darkFiber || 0,
          remarks: rec.remarks || '-'
        });
      });
    });

    // Map Leased Line rows completely
    llMatches.forEach((ll) => {
      (ll.billingRecords || []).forEach((rec: any) => {
        results.push({
          type: 'LEASED LINE',
          account: ll.billingAccountNum,
          phone: ll.lcId,
          bbId: '-',
          oltIp: ll.oltIpAddress || '-',
          maintFranchisee: ll.maintFranchiseeCode || '-',
          startDate: ll.serviceStartDate ? new Date(ll.serviceStartDate).toLocaleDateString('en-IN') : '-',
          // Sub-document array variables
          billingMonth: rec.billingMonth || rec.commissionMonth,
          billNumber: rec.invoiceNum || '-',
          billingCycleId: rec.billingCycleId || '-',
          commType: rec.serviceSubtype || 'MPLS',
          franchiseeServiceCode: '-',
          billAmount: rec.totalInvoiceAmount || 0,
          paidAmount: rec.totalInvoiceAmount || 0,
          settledCharge: rec.totalInvoiceAmount || 0,
          ftthFmc: 0, ftthDis: 0, ottFee: 0, ftthbbUsage: 0, ftthbbUsageDiscount: 0, ftthvUsage: 0, ftthvUsageDiscount: 0, ftthOntFee: 0, ftthOntDis: 0, ftthOntPercent: 0, creditNote: 0, paymentReversal: 0,
          revenueShare: rec.revenueShareAmtGenerated || 0,
          sharePercent: 50,
          otf: 0, darkFiber: 0,
          remarks: rec.remarks || '-'
        });
      });
    });

    // Chronological sorting: Newest billing month first
    results.sort((a, b) => String(b.billingMonth).localeCompare(String(a.billingMonth)));

    return { success: true, records: results };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}
