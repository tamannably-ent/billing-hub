// app/dashboard/search-lc/page.tsx
'use client';

import React, { useState } from 'react';
import { searchLeasedLineLedgerRecords } from '@/app/actions/searchLeasedLine';

export default function SearchLeasedLinePage() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [records, setRecords] = useState<any[]>([]);
  const [searched, setSearched] = useState(false);

  const handleSearchExecute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    
    const res = await searchLeasedLineLedgerRecords(query);
    if (res.success && res.records) {
      setRecords(res.records);
    }
    setSearched(true);
    setLoading(false);
  };

  // 🛠️ Statically ordered row variables matching your BSNL enterprise statements layout metrics
  const lcRowsConfig = [
    { key: 'lastInvNum', label: 'Last Invoice Number', isText: true },
    { key: 'lastGstInvNum', label: 'Last GST Invoice Number', isText: true },
    { key: 'serviceSubtype', label: 'Service Subtype', isText: true },
    { key: 'maintFranCode', label: 'Maint Fran Code', isText: true },
    { key: 'maintFranCat', label: 'Maint Fran Cat', isText: true },
    { key: 'lcEnd', label: 'LC End (Endpoint Designation)', isText: true },
    { key: 'bandwidth', label: 'Configured Bandwidth Cap', isText: true },
    { key: 'fiberLength', label: 'Fiber Length (Meters)', isSuffix: ' m' },
    { key: 'bwChangeFlag', label: 'BW Change Flag', isText: true },
    { key: 'lastInvNetMny', label: 'Last Inv Net Money', isCurrency: true },
    { key: 'lastInvTaxMny', label: 'Last Inv Tax Money', isCurrency: true },
    { key: 'lastInvTotalMny', label: 'Last Inv Total Money', isCurrency: true },
    { key: 'lastInvBalanceoutMny', label: 'Last Inv Balanceout Money', isCurrency: true },
    { key: 'lastAllocatedMny', label: 'Last Allocated Money', isCurrency: true },
    { key: 'lastBillPaidStatus', label: 'Last Bill Paid Status', isText: true },
    { key: 'ontAcqType', label: 'ONT Acquisition Type', isText: true },
    { key: 'ontType', label: 'ONT Hardware Type', isText: true },
    { key: 'ontMnyForComm', label: 'ONT Money For Comm', isCurrency: true },
    { key: 'ontLicence', label: 'ONT Licence Fee', isCurrency: true },
    { key: 'ontComm', label: 'ONT Commission Amount', isCurrency: true },
    { key: 'fixedAmount', label: 'Fixed Base Amount', isCurrency: true },
    { key: 'eligibleComm', label: 'Eligible Commission', isCurrency: true },
    { key: 'commAmt', label: 'Base Commission Amt', isCurrency: true },
    { key: 'remarks', label: 'Internal Audit Remarks', isText: true },
    { key: 'finalCommAmt', label: 'FINAL COMMISSION PAYOUT', isCurrency: true, isGrandTotal: true },
  ];

  const baseCircuitProfile = records[0] || null;

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-2">
      {/* Search Header Brand Title */}
      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
        <h1 className="text-2xl font-black text-gray-900 tracking-tight">⚡ Leased Circuit Matrix Lookup</h1>
        <p className="text-xs text-gray-500 mt-1">
          Input an Enterprise Circuit LC ID or Customer Account Token to generate side-by-side comparative ledger sheets.
        </p>
      </div>

      {/* Main Bar Search Form */}
      <form onSubmit={handleSearchExecute} className="flex gap-3 bg-white p-4 rounded-xl border shadow-sm">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by Circuit LC ID (e.g., 1000168320) or Account number..."
          className="flex-1 rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-slate-950 hover:bg-slate-800 text-white font-bold text-sm px-6 py-3 transition-colors shadow-sm"
        >
          {loading ? 'Querying...' : 'Generate LC Matrix'}
        </button>
      </form>

      {/* SEARCH TIMELINE MATRIX VIEWPORT */}
      {loading ? (
        <div className="py-20 text-center text-sm font-bold text-gray-400 animate-pulse uppercase tracking-wider">
          🔄 Constructing Transposed Enterprise Grids...
        </div>
      ) : records.length > 0 && baseCircuitProfile ? (
        <div className="space-y-4 animate-fadeIn">
          
          {/* Circuit Profile Metadata Header Ribbon Strip */}
          <div className="bg-slate-900 text-white p-5 rounded-xl flex flex-wrap items-center justify-between gap-4 shadow-sm border border-slate-800">
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 block">Verified Circuit Identity</span>
              <h2 className="text-base font-black tracking-tight">
                Customer Name: <span className="text-slate-100">{baseCircuitProfile.customerName}</span>
              </h2>
              <p className="text-xs text-slate-400 font-mono">
                Account ID: {baseCircuitProfile.account} • Circuit LC ID: <span className="text-emerald-400">{baseCircuitProfile.lcId}</span>
              </p>
            </div>
            <div className="flex gap-6 text-left font-mono text-xs border-l border-slate-800 pl-6 hidden md:flex">
              <div><span className="text-[9px] uppercase font-bold text-slate-500 block">OLT Gateway IP</span><span className="font-bold text-slate-200">{baseCircuitProfile.oltIp}</span></div>
              <div><span className="text-[9px] uppercase font-bold text-slate-500 block">Org Code</span><span className="font-bold text-slate-200">{baseCircuitProfile.maintFranchiseeCode}</span></div>
              <div><span className="text-[9px] uppercase font-bold text-slate-500 block">Commence Date</span><span className="font-bold text-slate-200">{baseCircuitProfile.startDate}</span></div>
            </div>
          </div>

          {/* THE VERTICAL TRANSPOSED MATRIX LEDGER SHEET TABLE */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xl overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs whitespace-nowrap">
              <thead>
                <tr className="bg-gray-100 text-gray-700 font-black uppercase text-[11px] tracking-wider border-b border-gray-200">
                  <th className="px-6 py-4 font-black bg-gray-100 sticky left-0 z-10 border-r shadow-[2px_0_5px_rgba(0,0,0,0.02)]">
                    Circuit Components
                  </th>
                  {records.map((rec, rIdx) => (
                    <th key={rIdx} className="px-6 py-4 text-center font-mono font-black text-blue-700 bg-blue-50/40 border-r border-gray-200 min-w-[160px]">
                      📅 {rec.billingMonth}
                    </th>
                  ))}
                </tr>
              </thead>
              
              <tbody className="divide-y divide-gray-200 font-medium">
                {lcRowsConfig.map((rowCfg) => {
                  return (
                    <tr 
                      key={rowCfg.key}
                      className={`transition-colors ${
                        rowCfg.isGrandTotal 
                          ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black text-[13px] border-t-2 border-emerald-700 shadow-inner' 
                          : 'hover:bg-gray-50/50'
                      }`}
                    >
                      {/* Left Header Component Label Cell */}
                      <td className={`px-6 py-3.5 font-bold sticky left-0 z-10 border-r shadow-[2px_0_5px_rgba(0,0,0,0.01)] ${
                        rowCfg.isGrandTotal 
                          ? 'bg-emerald-700 text-white font-black uppercase' 
                          : 'bg-white text-gray-600'
                      }`}>
                        {rowCfg.label}
                      </td>

                      {/* Transposed Monthly Horizontal Value Output Cells */}
                      {records.map((rec, cIdx) => {
                        const rawVal = rec[rowCfg.key];
                        
                        // 🛠️ HIGHLIGHT ENGINE CONDITION: Detect if the value is non-zero, non-dash, and active
                        const isNonZeroValue = 
                          !rowCfg.isGrandTotal && 
                          rawVal !== undefined && 
                          rawVal !== null && 
                          rawVal !== '-' && 
                          rawVal !== '' && 
                          rawVal !== 0 && 
                          rawVal !== '0' && 
                          rawVal !== '0.00';

                        return (
                          <td 
                            key={cIdx} 
                            className={`px-6 py-3.5 border-r border-gray-200 text-center font-mono ${
                              rowCfg.isGrandTotal 
                                ? 'text-white text-base font-black tracking-tight bg-emerald-600/20' 
                                // 🛠️ Apply soft blue highlighting with deep indigo text if the row contains real data
                                : isNonZeroValue 
                                ? 'bg-blue-50/70 text-blue-900 font-black border-y border-blue-100/40' 
                                : 'text-gray-400 font-normal'
                            }`}
                          >
                            {/* Formatting Conditional Interceptor Pipeline */}
                            {rowCfg.isCurrency && typeof rawVal === 'number' ? (
                              <span>
                                ₹{rawVal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </span>
                            ) : rowCfg.isSuffix ? (
                              `${rawVal}${rowCfg.isSuffix}`
                            ) : (
                              String(rawVal ?? '-')
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

        </div>
      ) : searched ? (
        <div className="bg-white rounded-xl border p-12 text-center text-sm font-bold text-gray-400 shadow-sm">
          ❌ No active enterprise circuit records found matching that ID or Account query.
        </div>
      ) : (
        <div className="bg-slate-900/5 rounded-xl border-2 border-dashed border-gray-200 p-16 text-center text-sm font-bold text-gray-400 select-none">
          🎯 Enter a Circuit LC ID above to generate your transposed comparative ledger sheet.
        </div>
      )}
    </div>
  );
}
