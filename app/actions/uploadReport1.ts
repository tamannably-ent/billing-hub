// app/actions/uploadReport.ts (Part 1 - Bulk Initialization)
'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import crypto from 'crypto';

// Reconstructs string variations like '202602' or standard formatting into clear display values
function parseLeasedLineMonth(chargeMonth: any): string {
    const str = String(chargeMonth || '').trim();
    if (str.length === 6) {
      const year = str.substring(0, 4);
      const monthNum = parseInt(str.substring(4, 6), 10);
      const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
      return `${months[monthNum - 1]}-${year}`; // Returns perfectly structured format e.g., 'FEB-2026'
    }
    return str || 'UNKNOWN';
}



export async function uploadBothData(jsonData: any[], fileName: string = '') {
    try {
      if (!jsonData || jsonData.length === 0) return { success: false, error: 'Empty payload context.' };

      // 🛠️ Convert filename explicitly to uppercase to prevent case matching drops
    const filenameClean = String(fileName || '').toUpperCase().trim();
    console.log(`📂 Backend received filename transmission channel: "${filenameClean}" with ${jsonData.length} rows.`);

    // 🛠️ MULTI-TOKEN CHECKER: Catches 'LC' in "Tamanna_LC_Jun2026.xlsx" perfectly!
    const isLeasedLineReport = filenameClean.includes('LC') || filenameClean.includes('_LC_') || filenameClean.includes('LEASED');
    console.log(`🔍 Routing Target Determined -> Is Leased Line: ${isLeasedLineReport}`);

    if (isLeasedLineReport) {
      try {
        let matchedCount = 0;
        let upsertedCount = 0;

        let extractedMonthYear = 'UNKNOWN-CYCLE';
        const filenameClean = String(fileName || '').toUpperCase().trim();
        const dateMatch = filenameClean.match(/(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[_|-]?(\d{4})/);
        if (dateMatch && dateMatch[1] && dateMatch[2]) {
          extractedMonthYear = `${dateMatch[1].toUpperCase()}-${dateMatch[2]}`;
        }

        const llSpreadsheetMap = new Map<string, { baseRow: any; newRecords: any[] }>();

        for (const row of jsonData) {
          const lcId = String(row['LC ID'] || '').trim();
          if (!lcId || lcId === '-' || lcId === 'undefined') continue;

          const parseDateSafe = (val: any) => {
            if (!val || val === '-') return null;
            const d = new Date(val);
            return isNaN(d.getTime()) ? null : d;
          };

          const newBillingRecord = {
            commissionMonth: extractedMonthYear, 
            billingMonth: extractedMonthYear,    
            serviceSubtype: String(row['SERVICE SUBTYPE'] || 'LEASING'),
            maintFranCode: String(row['MAINT FRAN CODE'] || ''),
            maintFranCat: String(row['MAINT FRAN CAT'] || ''),
            billingStartDat: parseDateSafe(row['BILLING START DAT']),
            billingEndDat: parseDateSafe(row['BILLING END DAT']),
            lcEnd: String(row['LC END'] || ''),
            bandwidth: String(row['BANDWIDTH'] || '-'),
            fiberLength: parseFloat(row['FIBER LENGTH']) || 0,
            bwChangeFlag: String(row['BW CHANGE FLAG'] || 'N'),
            lastBillDate: parseDateSafe(row['LAST BILL DATE']),
            lastInvDate: parseDateSafe(row['LAST INV DATE']),
            lastInvNum: String(row['LAST INV NUM'] || '-'),
            lastGstInvNum: String(row['LAST GST INV NUM'] || '-'),
            lastInvNetMny: parseFloat(row['LAST INV NET MNY']) || 0,
            lastInvTaxMny: parseFloat(row['LAST INV TAX MNY']) || 0,
            lastInvTotalMny: parseFloat(row['LAST INV TOTAL MNY']) || 0,
            lastInvBalanceoutMny: parseFloat(row['LAST INV BALANCEOUT MNY']) || 0,
            lastAllocatedMny: parseFloat(row['LAST ALLOCATED MNY']) || 0,
            lastBillPaidStatus: String(row['LAST BILL PAID STATUS'] || ''),
            chargeMonth: String(row['CHARGE MONTH'] || ''),
            commStartDat: parseDateSafe(row['COMM START DAT']),
            commEndDat: parseDateSafe(row['COMM END DAT']),
            ontAcqType: String(row['ONT ACQ TYPE'] || ''),
            ontType: String(row['ONT TYPE'] || ''),
            ontMnyForComm: parseFloat(row['ONT MNY FOR COMM']) || 0,
            ontLicence: parseFloat(row['ONT LICENCE']) || 0,
            ontComm: parseFloat(row['ONT COMM']) || 0,
            fixedAmount: parseFloat(row['FIXED AMOUNT']) || 0,
            eligibleComm: parseFloat(row['ELIGIBLE COMM']) || 0,
            commAmt: parseFloat(row['COMM AMT']) || 0,
            finalCommAmt: parseFloat(row['FINAL COMM AMT']) || 0,
            insertDate: parseDateSafe(row['INSERT DATE']),
            processDate: parseDateSafe(row['PROCESS DATE']),
            orgName: String(row['ORG NAME'] || ''),
            orgCode: String(row['ORG CODE'] || ''),
            totalInvoiceAmount: parseFloat(row['LAST INV TOTAL MNY']) || 0,
            paymentStatus: String(row['LAST BILL PAID STATUS'] || 'FULLY PAID'),
            revenueShareAmtGenerated: parseFloat(row['FINAL COMM AMT']) || 0,
            // revenueSharePercent: 50,
            remarks: String(row['REMARKS'] || '-'),
          };

          if (!llSpreadsheetMap.has(lcId)) {
            llSpreadsheetMap.set(lcId, { baseRow: row, newRecords: [] });
          }
          llSpreadsheetMap.get(lcId)!.newRecords.push(newBillingRecord);
        }

        const allLcIds = Array.from(llSpreadsheetMap.keys());
        const existingCircuits = await prisma.leasedLine.findMany({
          where: { lcId: { in: allLcIds } }
        });
        const circuitMap = new Map(existingCircuits.map(c => [c.lcId, c]));

        const creates = [];
        const updates = [];

        for (const [lcId, group] of llSpreadsheetMap.entries()) {
          const row = group.baseRow;
          const existingCircuit = circuitMap.get(lcId);

          const parseDateSafe = (val: any) => {
            if (!val || val === '-') return null;
            const d = new Date(val);
            return isNaN(d.getTime()) ? null : d;
          };

          if (existingCircuit) {
            matchedCount++;
            const currentRecordsMap = new Map<string, any>(
              (existingCircuit.billingRecords || []).map((rec: any) => [`${rec.billingMonth}_${rec.lastInvNum}_${lcId}`, rec])
            );

            group.newRecords.forEach((freshRec) => {
              const uniqueKey = `${freshRec.billingMonth}_${freshRec.lastInvNum}_${lcId}`;
              currentRecordsMap.set(uniqueKey, freshRec);
            });

            updates.push({
              id: existingCircuit.id,
              lcId,
              billingAccountNum: String(row['ACC NUM'] || '-'),
              customerAcc: String(row['CUSTOMER ACC'] || ''),
              oltIpAddress: String(row['OLT_IP'] || ''),
              maintFranchiseeCode: String(row['ORG CODE'] || ''),
              billingRecords: Array.from(currentRecordsMap.values()).map((rec: any) => ({ ...rec }))
            });
          } else {
            upsertedCount++;
            creates.push({
              id: crypto.randomBytes(12).toString('hex'),
              lcId,
              billingAccountNum: String(row['ACC NUM'] || '-'),
              customerAcc: String(row['CUSTOMER ACC'] || ''),
              serviceStartDate: parseDateSafe(row['BILLING START DAT']),
              zone: String(row['ZONE'] || 'SZ'),
              circle: String(row['CIRCLE'] || 'KT'),
              ba: String(row['BA'] || 'BLY'),
              ssa: String(row['SSA'] || 'BLY'),
              oltIpAddress: String(row['OLT_IP'] || ''),
              maintFranchiseeCode: String(row['ORG CODE'] || ''),
              billingRecords: group.newRecords
            });
          }
        }

        const CHUNK_SIZE = 100;
        for (let i = 0; i < creates.length; i += CHUNK_SIZE) {
          await Promise.all(creates.slice(i, i + CHUNK_SIZE).map(data => prisma.leasedLine.create({ data })));
        }
        for (let i = 0; i < updates.length; i += CHUNK_SIZE) {
          await Promise.all(updates.slice(i, i + CHUNK_SIZE).map(item => prisma.leasedLine.update({
            where: { id: item.id },
            data: {
              billingAccountNum: item.billingAccountNum,
              customerAcc: item.customerAcc,
              oltIpAddress: item.oltIpAddress,
              maintFranchiseeCode: item.maintFranchiseeCode,
              billingRecords: item.billingRecords
            }
          })));
        }

        revalidatePath('/dashboard');
        return { success: true, message: `Successfully parsed ${jsonData.length} Enterprise Leased Line records!` };
      } catch (error: any) {
        console.error('Leased Line Engine Failure:', error);
        return { success: false, error: error.message };
      }
      
    } else {
       // ----------------------------------------------------
      // 📊 TARGET: UPGRADED FTTH STATEMENT STORAGE INGESTION ENGINE (FIXED)
      // ----------------------------------------------------
      try {
        let matchedCount = 0;
        let upsertedCount = 0;

        // 🛠️ FIX: Force filename uppercase BEFORE executing regex match string lookup operations
        let extractedMonthYear = 'UNKNOWN-CYCLE';
        const filenameClean = String(fileName || '').toUpperCase().trim(); // Moved .toUpperCase() right here!
        
        // This regex now checks the fully capitalized filename string cleanly across all structures
        const dateMatch = filenameClean.match(/(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[_|-]?(\d{4})/);
        
        if (dateMatch && dateMatch[1] && dateMatch[2]) {
          const rawMonth = dateMatch[1].toUpperCase();
          const rawYear = dateMatch[2];
          
          // Uniformly combines tokens to match your front-end filters ("JUN-2026")
          extractedMonthYear = `${rawMonth}-${rawYear}`;
          console.log(`🎯 Successfully isolated MonthYear cycle token: ${extractedMonthYear}`);
        } else {
          console.warn(`⚠️ Could not parse a clean MonthYear pattern from filename "${fileName}".`);
        }

        const ftthSpreadsheetMap = new Map<string, { baseRow: any; newRecords: any[] }>();
        
        for (const row of jsonData) {
          const telephoneNum = String(row['SERVICE NO'] || row['SERVICE NO '] || '').trim();
          if (!telephoneNum) continue;

          const billingCycleId = String(row['BILLING CYCLE ID'] || '-');
          const billNumber = String(row['BILL NBR'] || '-');

          // 🛠️ FIX: Force EVERY row to use the filename token ("JUN-2026"). 
          // Completely remove any row-level date extraction that generates alternative months!
          const newBillingRecord = {
            commissionMonth: extractedMonthYear, // Enforced globally from filename
            billingMonth: extractedMonthYear,    // Enforced globally from filename
            billingCycleId,
            billNumber,
            paidDate: row['PAID DATE'] ? new Date(row['PAID DATE']) : null,
            cycleBeginDate: row['CYCLE BEGIN DATE'] ? new Date(row['CYCLE BEGIN DATE']) : null,
            cycleEndDate: row['CYCLE END DATE'] ? new Date(row['CYCLE END DATE']) : null,
            commType: String(row['COMM TYPE'] || '-'),
            franchiseeServiceCode: String(row['Franchisee Service Code'] || '-'),
            billAmount: parseFloat(row['BILL AMOUNT']) || 0,
            paidAmount: parseFloat(row['PAID AMOUNT']) || 0,
            settledCharge: parseFloat(row['SETTLED CHARGE']) || 0,
            ftthFmc: parseFloat(row['FTTH FMC']) || 0,
            ftthDis: parseFloat(row['FTTH DIS']) || 0,
            ottFee: parseFloat(row['OTT FEE']) || 0,
            ftthbbUsage: parseFloat(row['FTTHBB USAGE']) || 0,
            ftthbbUsageDiscount: parseFloat(row['FTTHBB USAGE DISCOUNT']) || 0,
            ftthvUsage: parseFloat(row['FTTHV USAGE']) || 0,
            ftthvUsageDiscount: parseFloat(row['FTTHV USAGE DISCOUNT']) || 0,
            ftthOntFee: parseFloat(row['FTTH ONT FEE']) || 0,
            ftthOntDis: parseFloat(row['FTTH ONT DIS']) || 0,
            ftthOntPercent: parseFloat(row['FTTH ONT PERCENT']) || 0,
            creditNote: parseFloat(row['CREDIT NOTE']) || 0,
            paymentReversal: parseFloat(row['PAYMENT REVERSAL']) || 0,
            totalInvoiceAmount: parseFloat(row['BILL AMOUNT']) || 0,
            paymentStatus: String(row['REMARKS'] || 'FULLY PAID'),
            revenueShareAmtGenerated: parseFloat(row['REVENUE_SHARE']) || 0,
            revenueSharePercent: parseFloat(row['REVENUE SHARE PERCENT']) || 0,
            otf: parseFloat(row['OTF']) || 0,
            darkFiber: parseFloat(row['DARK FIBER']) || 0,
            remarks: String(row['REMARKS'] || '-'),
          };

          if (!ftthSpreadsheetMap.has(telephoneNum)) {
            ftthSpreadsheetMap.set(telephoneNum, { baseRow: row, newRecords: [] });
          }
          ftthSpreadsheetMap.get(telephoneNum)!.newRecords.push(newBillingRecord);
        }

        const allTelephoneNums = Array.from(ftthSpreadsheetMap.keys());
        const existingSubscribers = await prisma.subscriber.findMany({
          where: { telephoneNum: { in: allTelephoneNums } }
        });
        const subscriberMap = new Map(existingSubscribers.map(s => [s.telephoneNum, s]));

        const creates = [];
        const updates = [];

        for (const [telephoneNum, group] of ftthSpreadsheetMap.entries()) {
          const row = group.baseRow;
          const existingSub = subscriberMap.get(telephoneNum);

          if (existingSub) {
            matchedCount++;
            
            // 🛠️ ALIGNMENT FIX 1: Enhanced multi-composite key tracker prevent blank billing number collection collisions!
            const currentRecordsMap = new Map<string, any>(
              (existingSub.billingRecords || []).map((rec: any) => [`${rec.billingMonth}_${rec.billNumber}_${telephoneNum}`, rec])
            );
            
            group.newRecords.forEach((freshRec) => {
              const uniqueKey = `${freshRec.billingMonth}_${freshRec.billNumber}_${telephoneNum}`;
              currentRecordsMap.set(uniqueKey, freshRec);
            });

            updates.push({
              id: existingSub.id,
              telephoneNum,
              billingAccountNum: String(row['ACCT ID'] || row['BILL NBR'] || '-'),
              bbUserId: String(row['SERVICE NO'] || '-'),
              oltIpAddress: String(row['OLT IP'] || ''),
              maintFranchiseeCode: String(row['ORG CODE'] || ''),
              // 🛠️ ALIGNMENT FIX 2: Explicit map serialization layer satisfies Prisma Client model specifications!
              billingRecords: Array.from(currentRecordsMap.values()).map((rec: any) => ({
                commissionMonth: String(rec.commissionMonth || ''),
                billingMonth: String(rec.billingMonth || ''),
                billingCycleId: String(rec.billingCycleId || ''),
                billNumber: String(rec.billNumber || ''),
                paidDate: rec.paidDate ? new Date(rec.paidDate) : null,
                cycleBeginDate: rec.cycleBeginDate ? new Date(rec.cycleBeginDate) : null,
                cycleEndDate: rec.cycleEndDate ? new Date(rec.cycleEndDate) : null,
                commType: String(rec.commType || ''),
                franchiseeServiceCode: String(rec.franchiseeServiceCode || ''),
                billAmount: Number(rec.billAmount || 0),
                paidAmount: Number(rec.paidAmount || 0),
                settledCharge: Number(rec.settledCharge || 0),
                ftthFmc: Number(rec.ftthFmc || 0),
                ftthDis: Number(rec.ftthDis || 0),
                ottFee: Number(rec.ottFee || 0),
                ftthbbUsage: Number(rec.ftthbbUsage || 0),
                ftthbbUsageDiscount: Number(rec.ftthbbUsageDiscount || 0),
                ftthvUsage: Number(rec.ftthvUsage || 0),
                ftthvUsageDiscount: Number(rec.ftthvUsageDiscount || 0),
                ftthOntFee: Number(rec.ftthOntFee || 0),
                ftthOntDis: Number(rec.ftthOntDis || 0),
                ftthOntPercent: Number(rec.ftthOntPercent || 0),
                creditNote: Number(rec.creditNote || 0),
                paymentReversal: Number(rec.paymentReversal || 0),
                totalInvoiceAmount: Number(rec.totalInvoiceAmount || 0),
                paymentStatus: String(rec.paymentStatus || ''),
                revenueShareAmtGenerated: Number(rec.revenueShareAmtGenerated || 0),
                revenueSharePercent: Number(rec.revenueSharePercent || 0),
                otf: Number(rec.otf || 0),
                darkFiber: Number(rec.darkFiber || 0),
                remarks: String(rec.remarks || '')
              }))
            });
          } else {
            upsertedCount++;
            creates.push({
              id: crypto.randomBytes(12).toString('hex'),
              telephoneNum,
              billingAccountNum: String(row['ACCT ID'] || row['BILL NBR'] || '-'),
              bbUserId: String(row['SERVICE NO'] || '-'),
              serviceStartDate: row['CONTR EFF DATE'] ? new Date(row['CONTR EFF DATE']) : null,
              zone: String(row['ZONE'] || 'SZ'),
              circle: String(row['CIRCLE'] || 'KT'),
              ba: String(row['BA'] || 'BLY'),
              ssa: String(row['SSA'] || 'BLY'),
              oltIpAddress: String(row['OLT IP'] || ''),
              maintFranchiseeCode: String(row['ORG CODE'] || ''),
              billingRecords: group.newRecords
            });
          }
        }

        // Parallel chunk saver
        const CHUNK_SIZE = 100;
        for (let i = 0; i < creates.length; i += CHUNK_SIZE) {
          await Promise.all(creates.slice(i, i + CHUNK_SIZE).map(data => prisma.subscriber.create({ data })));
        }
        for (let i = 0; i < updates.length; i += CHUNK_SIZE) {
          await Promise.all(updates.slice(i, i + CHUNK_SIZE).map(item => prisma.subscriber.update({
            where: { id: item.id },
            data: {
              billingAccountNum: item.billingAccountNum,
              bbUserId: item.bbUserId,
              oltIpAddress: item.oltIpAddress,
              maintFranchiseeCode: item.maintFranchiseeCode,
              billingRecords: item.billingRecords
            }
          })));
        }
      }
     catch (error: any) {
      console.error('Ingestion Core Crash:', error);
      return { success: false, error: error.message };
    }
  }
  revalidatePath('/dashboard');
  return { success: true, message: `Processed ${jsonData.length} rows safely into upgraded schema channels.` };
  } catch (error: any) {
    console.error('Ingestion Core Crash:', error);
    return { success: false, error: error.message };
  }
}

