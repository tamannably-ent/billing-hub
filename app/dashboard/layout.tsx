// app/dashboard/layout.tsx
'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import DatabaseMonitor from '@/components/DatabaseMonitor';
import {SignOutButton} from '@/components/SignOutButton';
import { useSession } from 'next-auth/react';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 🛠️ Hook to dynamically intercept the browser's active URL route path
  const pathname = usePathname();

  const { data: session } = useSession();


  // 🛠️ Dropdown interactive overlay toggle state
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  
  const isSuperAdmin = Boolean((session?.user as any)?.isSuperAdmin);


  // Helper utility function to apply distinct Tailwind styles based on the active path
  const getNavLinkClass = (targetPath: string) => {
    const isActive = pathname === targetPath;
    
    return `flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all border ${
      isActive
        ? 'bg-blue-600 text-white border-blue-500 shadow-md shadow-blue-600/20 scale-[1.01]'
        : 'text-slate-400 border-transparent hover:bg-slate-800/60 hover:text-slate-200'
    }`;
  };

  // Derive display initials (e.g., "TA" for Tamanna Admin) safely from live data
  const userName = session?.user?.name || 'Admin User';
  const userEmail = session?.user?.email || 'admin@telecom.com';
  const userInitials = userName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className="flex min-h-screen bg-gray-50/50 text-gray-900 font-sans antialiased">
      
      {/* PERSISTENT APPLICATION VERTICAL NAVIGATION SIDEBAR */}
      <aside className="w-64 bg-slate-900 text-slate-300 hidden md:flex flex-col border-r border-slate-800 shrink-0 h-screen sticky top-0 shadow-sm">
        <div className="p-6 border-b border-slate-800 bg-slate-950 flex items-center gap-3">
          <Link href="/">
            <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center font-black text-white text-lg">
              T
            </div>
          </Link>
          <div>
            <h2 className="text-sm font-black text-white tracking-wide leading-none">THAMANNA</h2>
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mt-1">Telecom Hub</span>
          </div>
        </div>

        {/* Navigation Core Menu Workspace Links */}
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          <span className="px-3 text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-2">
            Operational Core
          </span>
          
          {/* 🛠️ Dynamic Highlighting Navigation Anchors */}
          <Link href="/dashboard" className={getNavLinkClass('/dashboard')}>
            <span>📊 Revenue Share Reports</span>
          </Link>
          
          <Link href="/dashboard/search" className={getNavLinkClass('/dashboard/search')}>
            <span>🌐 Search FTTH Accounts</span>
          </Link>

          <Link href="/dashboard/search-lc" className={getNavLinkClass('/dashboard/search-lc')}>
            <span>⚡ Search Leased Circuits</span>
          </Link>
        </nav>

        {isSuperAdmin && (
          <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
            <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-2">User Core</span>
            
            <a href="/dashboard/users" className={getNavLinkClass('/dashboard/users')}>
              👥 User Management
            </a>
          </nav>
        )}

        {/* Footer Container Panel Stats & Storage Meter */}
        <div className="p-4 border-t border-slate-800 bg-slate-950 text-xs flex flex-col gap-4">
          <DatabaseMonitor /> 

          <div className="p-2 border-t border-slate-900/40">
            <SignOutButton />
          </div>
        </div>
      </aside>

      {/* RIGHT WORKSPACE INTERFACE SHELL CANVAS CONTAINER */}
      <div className="flex-1 flex flex-col min-w-0 max-w-full">
        {/* GLOBAL TOP HEADER NAVIGATION BAR */}
        <header className="h-16 bg-white border-b border-gray-200 px-6 flex items-center justify-between sticky top-0 z-40 backdrop-blur-md bg-white/90">
          <div className="text-xs font-bold text-gray-400 tracking-wider uppercase hidden sm:block">
            Console Workspace Console Portal Management
          </div>

          {/* 🛠️ LIVE INTERACTIVE USER PROFILE COMPONENT */}
          <div className="relative">
            <button 
              onClick={() => setIsProfileOpen((prev) => !prev)}
              className="flex items-center gap-3 hover:bg-gray-50 p-1.5 rounded-xl transition-colors focus:outline-none select-none text-left"
            >
              <div className="text-right hidden sm:block">
                {/* Renders logged-in user name dynamically */}
                <p className="text-xs font-black text-gray-900 leading-none">{userName}</p>
                <span className="text-[10px] text-gray-400 font-bold mt-1 inline-block">
                  {(session?.user as any)?.role === 'ADMIN' ? '🛡️ Hub Controller Admin' : '👤 Operator'}
                </span>
              </div>
              <div className="h-9 w-9 rounded-full bg-slate-900 font-black text-xs text-slate-200 flex items-center justify-center border-2 border-white shadow-sm ring-1 ring-gray-200 uppercase">
                {userInitials}
              </div>
            </button>

            {/* 🛠️ DROPDOWN CONSOLE OVERLAY DIALOG BOX */}
            {isProfileOpen && (
              <>
                {/* Clicking outside anywhere closes the overlay safely */}
                <div className="fixed inset-0 z-10" onClick={() => setIsProfileOpen(false)}></div>
                
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl border border-gray-200 shadow-xl py-2 z-20 animate-fadeIn font-sans">
                  <div className="px-4 py-2 border-b border-gray-100">
                    <p className="text-xs font-black text-gray-900 truncate">{userName}</p>
                    <p className="text-[10px] font-mono text-gray-400 truncate mt-0.5">{userEmail}</p>
                  </div>

                  {/* Profile Settings Action Links Row Container */}
                  <div className="p-1 border-b border-gray-100 space-y-0.5">
                    <Link 
                      href="/dashboard/profile"
                      onClick={() => setIsProfileOpen(false)}
                      className="flex w-full items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-gray-700 font-bold hover:bg-slate-50 transition-colors"
                    >
                      <span>⚙️ Account Profile Settings</span>
                    </Link>
                  </div>

                  {/* Interactive Logout action terminal node */}
                  <div className="p-1">
                    <SignOutButton />
                  </div>
                </div>
              </>
            )}
          </div>
        </header>

        {/* MAIN CONTAINER CONTENT VIEWPORT */}
        <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

    </div>
  );
}
