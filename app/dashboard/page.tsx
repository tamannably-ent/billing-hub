// app/dashboard/page.tsx
import React, { Suspense } from 'react';
import { prisma } from '@/lib/prisma';
import DashboardClient from '@/components/DashboardClient2';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';

// export const revalidate = 0;
export const maxDuration = 60;
export const instant = false;

function formatToShortDate(dateInput: any): string {
  if (!dateInput) return '-';
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(date.getTime())) return '-';
  const day = String(date.getDate()).padStart(2, '0');
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  return `${day}-${months[date.getMonth()]}-${date.getFullYear()}`;
}

async function loadSegregatedLogs() { 
 
  console.log('Loading segregated logs...');

  try {
    const [ftthCollection, leasedLineCollection] = await Promise.all([
      prisma.subscriber.findMany(),
      prisma.leasedLine.findMany()
    ]);

    const ftthInitial = ftthCollection.flatMap(sub => 
      (sub.billingRecords || [])
        // 🛠️ FIX: Only load records where billingMonth matches your explicit file-extracted standard format
        .filter((rec: any) => rec.billingMonth && rec.billingMonth !== 'UNKNOWN-CYCLE') 
        .map(rec => ({
          billingMonth: rec.billingMonth, // Binds securely to JUN-2026
          billingCycleId: rec.billingCycleId || '-',
          account: sub.billingAccountNum,
          phone: sub.telephoneNum, 
          bbId: sub.bbUserId || '-', 
          serviceStartDate: sub.serviceStartDate ? formatToShortDate(sub.serviceStartDate) : '-',
          invoice: rec.billAmount, 
          share: rec.revenueShareAmtGenerated || 0,
          ftthOntFee: Number(rec.ftthOntFee || 0),
          ftthFmc: rec.ftthFmc || 0,
          ottFee: rec.ottFee || 0,
          darkFiber: rec.darkFiber || 0,
          ftthDis: rec.ftthDis || 0,
          otf: rec.otf || 0,
          revenueSharePercent: Number(rec.revenueSharePercent || 50),
        }))
    );

    const llInitial = leasedLineCollection.flatMap(ll => 
      (ll.billingRecords || [])
        .map(rec => ({
          // 🛠️ FIX 2: Change property key from 'month' to 'billingMonth' here as well
          billingMonth: String(rec.billingMonth || rec.commissionMonth), 
          
          month: String(rec.billingMonth || rec.commissionMonth), 
          account: ll.billingAccountNum,
          phone: ll.lcId, 
          bbId: ll.lcId && ll.lcId.trim() !== "" ? ll.lcId : `${rec.serviceSubtype || 'LEASING'} CIRCUIT`, 
          serviceStartDate: ll.serviceStartDate ? formatToShortDate(ll.serviceStartDate) : '-',
          invoice: rec.totalInvoiceAmount, 
          share: rec.revenueShareAmtGenerated || 0,
          ontComm: Number(rec.ontComm),
          remarks: rec.remarks || ''
        }))
    );

    console.log(llInitial);
    return { ftthInitial, llInitial };
  } catch (err) {
    console.error('Server extraction broke:', err);
    return { ftthInitial: [], llInitial: [] };
  }
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  console.log('Session:', session);
  const email = session?.user?.email || 'admin@telecom.com';
  console.log('Email:', email);

  const superAdminEmail = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const isSuperAdmin = Boolean(superAdminEmail && email.toLowerCase() === superAdminEmail);

  // if (!session || (session.user as any)?.role !== 'ADMIN') {
  //   return { success: false, error: 'Unauthorized administrative action access.' };
  // }
  const { ftthInitial, llInitial } = await loadSegregatedLogs();

  return (
    <div className="min-h-screen bg-gray-50 p-6 text-gray-900 font-sans">
      <header className="mb-6 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">Revenue Share Reports</h1>
        <p className="text-sm text-gray-500 mt-1">Isolated database tab ledgers powered by MongoDB Atlas connection pools.</p>
      </header>

      <Suspense fallback={<div className="p-10 text-center animate-pulse text-gray-400">Loading isolated ledger contexts...</div>}>
        <DashboardClient 
          ftthInitial={ftthInitial} 
          llInitial={llInitial} 
          email={email} 
          isSuperAdmin={isSuperAdmin}
        />
      </Suspense>
    </div>
  );
}
