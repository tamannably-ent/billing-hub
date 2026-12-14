// app/actions/searchLeasedLine.ts
'use server';

import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

export async function searchLeasedLineLedgerRecords(query: string) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== 'ADMIN') {
      return { success: false, error: 'Unauthorized administrative access.' };
    }

    const cleanQuery = String(query || '').trim();
    if (!cleanQuery) return { success: true, records: [] };

    // Scan the LeasedLine collection matching Circuit ID or Account Number
    const circuits = await prisma.leasedLine.findMany({
      where: {
        OR: [
          { lcId: { contains: cleanQuery, mode: 'insensitive' } },
          { billingAccountNum: { contains: cleanQuery, mode: 'insensitive' } }
        ]
      }
    });

    const results: any[] = [];

   // app/actions/searchLeasedLine.ts (Update your collection results mapper loop)

   circuits.forEach((ll) => {
    (ll.billingRecords || []).forEach((rec: any) => {
      results.push({
        account: ll.billingAccountNum,
        lcId: ll.lcId,
        customerName: 'Enterprise Circuit',
        zone: ll.zone,
        circle: ll.circle,
        ba: ll.ba,
        ssa: ll.ssa,
        startDate: ll.serviceStartDate ? new Date(ll.serviceStartDate).toLocaleDateString('en-IN') : '-',
        oltIp: ll.oltIpAddress || '-',
        maintFranchiseeCode: ll.maintFranchiseeCode || '-',
        
        // 🛠️ MAPPING REALIGNMENT: Match keys exactly with your custom schema properties
        billingMonth: rec.billingMonth || rec.commissionMonth,
        lastInvNum: rec.lastInvNum || '-',
        lastGstInvNum: rec.lastGstInvNum || '-',
        serviceSubtype: rec.serviceSubtype || '-',
        maintFranCode: rec.maintFranCode || '-',
        maintFranCat: rec.maintFranCat || '-',
        lcEnd: rec.lcEnd || '-',
        bandwidth: rec.bandwidth || '-',
        fiberLength: Number(rec.fiberLength || 0), // Prevents 'undefined' text metrics
        bwChangeFlag: rec.bwChangeFlag || '-',
        
        lastInvNetMny: Number(rec.lastInvNetMny || 0),
        lastInvTaxMny: Number(rec.lastInvTaxMny || 0),
        lastInvTotalMny: Number(rec.lastInvTotalMny || 0),
        lastInvBalanceoutMny: Number(rec.lastInvBalanceoutMny || 0),
        lastAllocatedMny: Number(rec.lastAllocatedMny || 0),
        lastBillPaidStatus: rec.lastBillPaidStatus || '-',
        
        ontAcqType: rec.ontAcqType || '-',
        ontType: rec.ontType || '-',
        ontMnyForComm: Number(rec.ontMnyForComm || 0),
        ontLicence: Number(rec.ontLicence || 0),
        ontComm: Number(rec.ontComm || 0),
        fixedAmount: Number(rec.fixedAmount || 0),
        eligibleComm: Number(rec.eligibleComm || 0),
        commAmt: Number(rec.commAmt || 0),
        remarks: rec.remarks || '-',
        revenueShare: Number(rec.revenueShareAmtGenerated || 0),
        sharePercent: Number(rec.revenueSharePercent || 50),
        finalCommAmt: Number(rec.finalCommAmt || 0) // Maps the grand total highlighted row value
      });
    });
  });


    // Chronological sorting: Newest billing month first
    results.sort((a, b) => String(b.billingMonth).localeCompare(String(a.billingMonth)));

    return { success: true, records: results };
  } catch (err: any) {
    console.error('Leased Line lookup runtime error:', err);
    return { success: false, error: err.message };
  }
}
