// app/page.tsx (Part 1 - Session-Protected Data Fetcher & Top Header)
import React from 'react';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import Image from 'next/image';

// export const revalidate = 0;
export const instant = false;
// export const dynamic = 'force-dynamic';

async function getLiveDashboardMetrics() {
  try {
    const [ftthSubscribers, leasedLines] = await Promise.all([
      prisma.subscriber.findMany({
        select: { billingRecords: true }
      }),
      prisma.leasedLine.findMany({
        select: { billingRecords: true }
      })
    ]);

    let ftthTotalShare = 0;
    ftthSubscribers.forEach((sub) => {
      (sub.billingRecords || []).forEach((rec) => {
        ftthTotalShare += rec.revenueShareAmtGenerated || 0;
      });
    });

    let llTotalShare = 0;
    leasedLines.forEach((ll) => {
      (ll.billingRecords || []).forEach((rec) => {
        llTotalShare += rec.revenueShareAmtGenerated || 0;
      });
    });

    return {
      ftthCount: ftthSubscribers.length,
      llCount: leasedLines.length,
      ftthTotalShare,
      llTotalShare,
      combinedRevenueShare: ftthTotalShare + llTotalShare,
    };
  } catch (error) {
    console.error('Failed to fetch live welcome page KPIs:', error);
    return {
      ftthCount: 0,
      llCount: 0,
      ftthTotalShare: 0,
      llTotalShare: 0,
      combinedRevenueShare: 0,
    };
  }
}

export default async function HomePage() {
  // 🛠️ 1. Verify active server session before fetching sensitive financial data
  const session = await getServerSession(authOptions);
  const isAuthorizedAdmin = Boolean(session && (session.user as any)?.role === 'ADMIN');

  // 🛠️ 2. Only query MongoDB if the user is an authenticated Admin
  const metrics = isAuthorizedAdmin ? await getLiveDashboardMetrics() : null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased flex flex-col justify-between selection:bg-blue-600 selection:text-white">
      
      {/* TOP NAVIGATION BAR */}
      <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-600/5 flex items-center justify-center font-black text-white text-lg shadow-lg shadow-blue-600/30">
                <Image src={'/images/logo_transparent.png'} alt='logo' width={40} height={40} className="object-contain" />
            </div>
            <div>
              <span className="text-base font-extrabold tracking-wide text-white block leading-none">
                THAMANNA ENTERPRISES
              </span>
              <span className="text-[11px] font-semibold tracking-widest text-blue-400 uppercase mt-1 block">
                Franchisee Billing & Revenue Hub
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {!isAuthorizedAdmin ? (
              <>
                <Link
                  href="/login"
                  className="text-xs font-bold text-slate-300 hover:text-white transition-colors px-3 py-2"
                >
                  Admin Sign In
                </Link>
                <Link
                  href="/dashboard" // 🛠️ FIX 1: Send to login first if not authenticated yet
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/25 hover:bg-blue-500 transition-all active:scale-95"
                >
                  Access Dashboard →
                </Link>
              </>
            ) : (
              <>
                <span className="text-xs font-semibold text-emerald-400 hidden sm:inline">
                  ● {session?.user?.name || session?.user?.email}
                </span>
                <Link
                  href="/dashboard" // 🛠️ FIX 2: Route directly to dashboard since session is already verified on server!
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-500 transition-all active:scale-95"
                >
                  Enter Admin Panel →
                </Link>
              </>
            )}
            {/* <Link
              href="/dashboard"
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/25 hover:bg-blue-500 transition-all active:scale-95"
            >
              Access Dashboard →
            </Link> */}
          </div>
        </div>
      </header>

      {/* app/page.tsx (Part 2 - Hero Banner & Live KPI Cards) */}
      <main className="max-w-7xl mx-auto px-6 py-14 md:py-20 w-full space-y-16">
        
        {/* Hero Banner */}
        <div className="max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-slate-900 border border-slate-800 px-4 py-1.5 text-xs font-semibold text-blue-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Partner Code: SKTBLY_TAMANNA • Ballari (BLY) SSA</span>
          </div>

          <h1 className="text-4xl md:text-7xl font-black tracking-tight text-white leading-[1.1]">
            Revenue Share & <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">Commission Ledger</span>
          </h1>

          <p className="text-base md:text-lg text-slate-400 leading-relaxed max-w-2xl">
            Centralized administrative portal for tracking monthly BSNL franchisee payouts, reconciling invoice collections, and auditing multi-endpoint circuit shares across FTTH and Leased Line networks.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4">
            <Link
              href={isAuthorizedAdmin ? "/dashboard" : "/login"}
              className="rounded-xl bg-blue-600 px-7 py-4 text-sm font-bold text-white shadow-xl shadow-blue-600/20 hover:bg-blue-500 transition-all inline-flex items-center gap-2"
            >
              <span>Launch Revenue Dashboard</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </Link>
            {!isAuthorizedAdmin && (
              
              <Link
                href="/register"
                className="rounded-xl bg-slate-900 border border-slate-800 px-7 py-4 text-sm font-bold text-slate-300 hover:bg-slate-800 hover:text-white transition-all"
              >
                Provision Admin Access
              </Link>
            )}
          </div>
        </div>

        {/* LIVE DATABASE SUMMARY KPI CARDS (VISIBLE ONLY TO LOGGED-IN ADMINS) */}
        {isAuthorizedAdmin && metrics ? (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400">
                Live - Network Summary
              </h2>
              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
                ● Live Sync (Admin Verified)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
              {/* KPI 1: Active FTTH Profiles */}
              <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-6 space-y-2">
                <span className="text-xs font-semibold text-slate-400 block">FTTH Profiles Tracked</span>
                <p className="text-xl font-black text-white font-mono text-right">
                  ({metrics.ftthCount.toLocaleString('en-IN')})
                </p>
                <p className="text-3xl font-black text-emerald-400 font-mono">
                  ₹{Math.round(metrics.ftthTotalShare).toLocaleString('en-IN')} 
                </p>
                <span className="text-[11px] text-blue-400 font-medium block">
                  Broadband & Voice Lines
                </span>
              </div>

              <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-6 space-y-2">
                <span className="text-xs font-semibold text-slate-400 block">
                  {/* FTTH Profiles Tracked */}&nbsp;
                </span>
                <p className="text-3xl font-black text-white font-mono">
                  &nbsp;{/* {metrics.ftthCount.toLocaleString('en-IN')} */}
                </p>
                <p className="text-xl text-center font-black text-amber-400 font-mono">
                  + {/* ₹{Math.round(metrics.ftthTotalShare).toLocaleString('en-IN')} */}
                </p>
                <span className="text-[11px] text-blue-400 font-medium block">
                  {/* Broadband & Voice Lines */}
                </span>
              </div>
              

              {/* KPI 2: Active Leased Circuits */}
              <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-6 space-y-2">
                <span className="text-xs font-semibold text-slate-400 block">Leased Circuits (LC IDs)</span>
                <p className="text-xl font-black text-white font-mono text-right">
                  ({metrics.llCount.toLocaleString('en-IN')})
                </p>
                <p className="text-3xl font-black text-blue-300 font-mono">
                  ₹{Math.round(metrics.llTotalShare).toLocaleString('en-IN')}
                </p>
                <span className="text-[11px] text-indigo-400 font-medium block">
                  MPLS VPN & P2P Circuits
                </span>
              </div>

              <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-6 space-y-2">
                <span className="text-xs font-semibold text-slate-400 block">
                  {/* FTTH Profiles Tracked */}&nbsp;
                </span>
                <p className="text-3xl font-black text-white font-mono">
                  &nbsp;{/* {metrics.ftthCount.toLocaleString('en-IN')} */}
                </p>
                <p className="text-xl text-center font-black text-amber-400 font-mono">
                  = {/* ₹{Math.round(metrics.ftthTotalShare).toLocaleString('en-IN')} */}
                </p>
                <span className="text-[11px] text-blue-400 font-medium block">
                  {/* Broadband & Voice Lines */}
                </span>
              </div>

              {/* KPI 4: Combined Network Share */}
              <div className="rounded-2xl bg-gradient-to-br from-blue-950/60 to-slate-900 border border-blue-800/40 p-6 space-y-2">
                <span className="text-xs font-semibold text-blue-300 block">
                  Combined Network Share
                </span>
                <p className="text-xl font-black text-white font-mono text-right">
                  ({metrics.ftthCount.toLocaleString('en-IN')} + {metrics.llCount.toLocaleString('en-IN')})
                </p>
                <p className="text-3xl font-black text-white font-mono">
                  ₹{Math.round(metrics.combinedRevenueShare).toLocaleString('en-IN')}
                </p>
                <span className="text-[11px] text-emerald-400 font-medium block">
                  FTTH + Leased Line Total
                </span>
              </div>
            </div>
          </section>
        ) : (
          /* PUBLIC VISITOR LOCKED PLACEHOLDER */
          <section className="rounded-2xl bg-slate-900/70 border border-slate-800 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-lg">
                🔒
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">Live Financial Metrics Hidden</h2>
                <p className="text-xs text-slate-400">
                  Sign in with an approved Admin account to view live FTTH & Leased Line revenue figures.
                </p>
              </div>
            </div>
            <Link
              href="/login"
              className="rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-4 py-2.5 text-xs font-bold text-white transition-colors shrink-0"
            >
              Sign In to Unlock Metrics →
            </Link>
          </section>
        )}

        {/* app/page.tsx (Part 3 - Segment Cards, Metadata Strip & Footer) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Card 1: FTTH Segment Overview */}
          <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-8 space-y-5 hover:border-blue-500/40 transition-colors">
            <div className="flex items-center justify-between">
              <div className="h-12 w-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-2xl">
                🌐
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                Broadband & Voice
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-bold text-white">FTTH Revenue Share Management</h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Track residential and commercial Fiber-to-the-Home connections by Telephone Number, Billing Account, and BB User ID.
              </p>
            </div>

            <ul className="space-y-2.5 pt-2 text-xs text-slate-300 border-t border-slate-800/80">
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-bold">✓</span>
                <span>Automated OLT maintenance franchisee share tracking</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-bold">✓</span>
                <span>Duplicate billing entry detection and cumulative share aggregation</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-bold">✓</span>
                <span>Month-wise horizontal pivot grids and Excel report exports</span>
              </li>
            </ul>
          </div>

          {/* Card 2: Leased Line (LC) Segment Overview */}
          <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-8 space-y-5 hover:border-emerald-500/40 transition-colors">
            <div className="flex items-center justify-between">
              <div className="h-12 w-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-2xl">
                ⚡
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Enterprise Circuits
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-bold text-white">Leased Line (LC) Commission Ledger</h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Dedicated enterprise MPLS VPN and Point-to-Point (P2P) circuit tracking indexed by unique Leased Circuit IDs (LC ID).
              </p>
            </div>

            <ul className="space-y-2.5 pt-2 text-xs text-slate-300 border-t border-slate-800/80">
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-bold">✓</span>
                <span>Dual-endpoint reconciliation combining END_A and END_B commissions</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-bold">✓</span>
                <span>ONT acquisition and fixed bandwidth commission breakdowns</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-bold">✓</span>
                <span>Isolated circuit database with visual multi-endpoint indicators</span>
              </li>
            </ul>
          </div>
        </div>

        {/* FRANCHISEE METADATA STRIP */}
        <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-blue-950/30 border border-slate-800 p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Protected Administrative Environment
            </h3>
            <p className="text-xs text-slate-400">
              Protected by Role-Based Access Control (RBAC) and Email Two-Factor Authentication (2FA).
            </p>
          </div>

          <div className="grid grid-cols-3 gap-6 text-left md:text-right w-full md:w-auto border-t md:border-t-0 border-slate-800 pt-4 md:pt-0">
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-500 block">Zone / Circle</span>
              <span className="text-sm font-mono font-bold text-slate-200">SZ / KT</span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-500 block">BA / SSA</span>
              <span className="text-sm font-mono font-bold text-slate-200">BLY / BLY</span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-500 block">Org Code</span>
              <span className="text-sm font-mono font-bold text-blue-400">18455</span>
            </div>
          </div>
        </div>

      </main>

      {/* FOOTER */}
      <footer className="border-t border-slate-900 bg-slate-950 py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>©2025  Thamanna Enterprises. All rights reserved.</p>
          <p className="font-mono text-[11px]"> • 2FA Secured</p>
        </div>
      </footer>

    </div>
  );
}
