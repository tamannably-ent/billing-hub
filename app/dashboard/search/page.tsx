// app/dashboard/search/page.tsx
'use client';

import React, { useState } from 'react';
import { searchAllClientLedgerRecords } from '@/app/actions/searchLedger';

export default function SearchLedgerPage() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [records, setRecords] = useState<any[]>([]);
  const [searched, setSearched] = useState(false);

  const handleSearchExecute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    
    const res = await searchAllClientLedgerRecords(query);
    if (res.success && res.records) {
      setRecords(res.records);
    }
    setSearched(true);
    setLoading(false);
  };

  // 🛠️ Define the explicit order of row components exactly as represented in your statements
  const ledgerRowsConfig = [
    { key: 'billNumber', label: 'Bill Number', isText: true },
    { key: 'billingCycleId', label: 'Billing Cycle ID', isText: true },
    { key: 'commType', label: 'Comm Type / Subtype', isText: true },
    { key: 'franchiseeServiceCode', label: 'Franchisee Service Code', isText: true },
    { key: 'billAmount', label: 'Gross Bill Amount', isCurrency: true },
    { key: 'paidAmount', label: 'Paid Amount', isCurrency: true },
    { key: 'settledCharge', label: 'Settled Charge', isCurrency: true },
    { key: 'ftthFmc', label: 'FTTH FMC Cost', isCurrency: true },
    { key: 'ftthDis', label: 'FTTH Discount Log', isCurrency: true, isDiscount: true },
    { key: 'ottFee', label: 'OTT Fee Log', isCurrency: true },
    { key: 'ftthbbUsage', label: 'BB Usage Volume', isCurrency: true },
    { key: 'ftthbbUsageDiscount', label: 'BB Usage Discount', isCurrency: true, isDiscount: true },
    { key: 'ftthvUsage', label: 'Voice (V) Usage', isCurrency: true },
    { key: 'ftthvUsageDiscount', label: 'Voice Discount Log', isCurrency: true, isDiscount: true },
    { key: 'ftthOntFee', label: 'FTTH ONT Rental Fee', isCurrency: true },
    { key: 'ftthOntDis', label: 'ONT Discount Log', isCurrency: true, isDiscount: true },
    { key: 'ftthOntPercent', label: 'ONT Percent Rent', isSuffix: '%' },
    { key: 'creditNote', label: 'Credit Note Adj', isCurrency: true },
    { key: 'paymentReversal', label: 'Payment Reversal', isCurrency: true },
    { key: 'darkFiber', label: 'Dark Fiber Loop', isCurrency: true },
    { key: 'remarks', label: 'Audit Remarks Note', isText: true },
    { key: 'sharePercent', label: 'Share Ratio Factor', isSuffix: '%' },
    { key: 'revenueShare', label: 'FINAL REVENUE SHARE', isCurrency: true, isGrandTotal: true },
  ];

  // Extract shared profile parameters for metadata badges header display
  const baseProfile = records[0] || null;

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-2">
      {/* Search Header Brand Title */}
      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
        <h1 className="text-2xl font-black text-gray-900 tracking-tight">🔎 Comparative Month-Wise Matrix</h1>
        <p className="text-xs text-gray-500 mt-1">
          Input an account token to generate a side-by-side ledger sheet comparing structural billing components across historical timelines.
        </p>
      </div>

      {/* Main Bar Search Form */}
      <form onSubmit={handleSearchExecute} className="flex gap-3 bg-white p-4 rounded-xl border shadow-sm">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by Telephone number (e.g., 08392-200123) or Account number..."
          className="flex-1 rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-slate-950 hover:bg-slate-800 text-white font-bold text-sm px-6 py-3 transition-colors shadow-sm"
        >
          {loading ? 'Processing...' : 'Generate Matrix'}
        </button>
      </form>

      {/* SEARCH TIMELINE MATRIX VIEWPORT */}
      {loading ? (
        <div className="py-20 text-center text-sm font-bold text-gray-400 animate-pulse uppercase tracking-wider">
          🔄 Constructing Transposed Database Grids...
        </div>
      ) : records.length > 0 && baseProfile ? (
        <div className="space-y-4 animate-fadeIn">
          
          {/* Subscriber Profile Info Panel Strip */}
          <div className="bg-slate-900 text-white p-5 rounded-xl flex flex-wrap items-center justify-between gap-4 shadow-sm border border-slate-800">
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-blue-400 block">Active Target Identity</span>
              <h2 className="text-base font-black tracking-tight">
                Account ID: <span className="font-mono text-white">{baseProfile.account}</span> • Phone/Circuit Key: <span className="font-mono text-emerald-400">{baseProfile.phone}</span>
              </h2>
            </div>
            <div className="flex gap-6 text-left font-mono text-xs border-l border-slate-800 pl-6 hidden md:flex">
              <div><span className="text-[9px] uppercase font-bold text-slate-500 block">Network Type</span><span className="font-bold text-slate-200">{baseProfile.type}</span></div>
              <div><span className="text-[9px] uppercase font-bold text-slate-500 block">BB User ID</span><span className="font-bold text-slate-200">{baseProfile.bbId}</span></div>
              <div><span className="text-[9px] uppercase font-bold text-slate-500 block">Commence Date</span><span className="font-bold text-slate-200">{baseProfile.startDate}</span></div>
            </div>
          </div>

          {/* 🛠️ THE VERTICAL TRANSPOSED MATRIX LEDGER SHEET TABLE */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xl overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs whitespace-nowrap">
              <thead>
                <tr className="bg-gray-100 text-gray-700 font-black uppercase text-[11px] tracking-wider border-b border-gray-200">
                  {/* Left Column: Fixed space for Statement Components */}
                  <th className="px-6 py-4 font-black bg-gray-100 sticky left-0 z-10 border-r shadow-[2px_0_5px_rgba(0,0,0,0.02)]">
                    Statement Components
                  </th>
                  {/* Dynamic Right Columns: One column per Month-Year discovered */}
                  {records.map((rec, rIdx) => (
                    <th key={rIdx} className="px-6 py-4 text-center font-mono font-black text-blue-700 bg-blue-50/40 border-r border-gray-200 min-w-[150px]">
                      📅 {rec.billingMonth}
                    </th>
                  ))}
                </tr>
              </thead>
              
              <tbody className="divide-y divide-gray-200 font-medium">
  {ledgerRowsConfig.map((rowCfg) => {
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
          
          // 🛠️ HIGHLIGHT ENGINE CONDITION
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
                <span className={rowCfg.isDiscount && rawVal > 0 ? 'text-red-600 font-black' : ''}>
                  {rowCfg.isDiscount && rawVal > 0 ? '-' : ''}₹{rawVal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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
          ❌ No active billing records discovered matching the search identity query criteria.
        </div>
      ) : (
        <div className="bg-slate-900/5 rounded-xl border-2 border-dashed border-gray-200 p-16 text-center text-sm font-bold text-gray-400 select-none">
          🎯 Enter an identity query above to construct your transposed comparative ledger sheet.
        </div>
      )}
    </div>
  );
}
