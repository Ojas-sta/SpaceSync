'use client';

import React from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { mockStore } from '@/lib/supabase';
import { 
  Camera, 
  PackageSearch, 
  Barcode, 
  Cpu, 
  Sparkles, 
  ArrowRight, 
  Terminal, 
  QrCode, 
  ShieldCheck, 
  Zap 
} from 'lucide-react';

export default function HomePage() {
  const inventory = mockStore.getInventory();
  const students = mockStore.getStudents();
  const checkouts = mockStore.getCheckouts();

  const totalQty = inventory.reduce((a, b) => a + b.totalQty, 0);
  const availableQty = inventory.reduce((a, b) => a + b.availableQty, 0);
  const activeCheckoutsCount = checkouts.filter(c => c.actionType === 'CHECKOUT').length;

  return (
    <div className="min-h-screen bg-black text-gray-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col gap-12">
        
        {/* Hero Section */}
        <div className="relative glass-panel rounded-3xl p-8 sm:p-12 overflow-hidden border border-white/15 bg-gradient-to-br from-black via-zinc-950 to-zinc-900 shadow-glass flex flex-col items-start justify-between gap-8">
          
          <div className="absolute -right-16 -top-16 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute -left-16 -bottom-16 w-80 h-80 bg-violet-500/10 rounded-full blur-3xl pointer-events-none"></div>

          <div className="relative z-10 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-semibold mb-4">
              <Sparkles className="w-3.5 h-3.5" /> Class IX A STEM Robotics Portal
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
              Autonomous Hardware Check-Out & <span className="bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-violet-400">Component Photo Logging</span>
            </h1>

            <p className="text-gray-300 text-sm sm:text-base mt-4 leading-relaxed">
              SpaceSync provides facial recognition attendance, dual barcode registration (School Admission `I-16/1109` + SpaceSync Barcode), 6-digit PIN auth, mandatory component photo logging, and manual barcode command dispatch.
            </p>

            <div className="flex flex-wrap items-center gap-4 mt-8">
              <Link
                href="/scan"
                className="glass-button-primary px-6 py-3.5 rounded-2xl text-sm font-bold flex items-center gap-2.5 shadow-glow hover:scale-[1.02] transition-transform"
              >
                <Camera className="w-5 h-5 text-black" /> Launch Scan Kiosk <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="/manual-entry"
                className="glass-button-secondary px-6 py-3.5 rounded-2xl text-sm font-semibold flex items-center gap-2 hover:bg-white/10"
              >
                <Terminal className="w-5 h-5 text-cyan-400" /> Manual Command Center
              </Link>
            </div>
          </div>

          {/* Metrics */}
          <div className="relative z-10 w-full grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-white/10">
            <div>
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Total Components</p>
              <p className="text-2xl font-bold text-white mt-0.5">{totalQty} Units</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Available Stock</p>
              <p className="text-2xl font-bold text-emerald-400 mt-0.5">{availableQty} Units</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Active Loans</p>
              <p className="text-2xl font-bold text-cyan-300 mt-0.5">{activeCheckoutsCount} Active</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Class IX A Roster</p>
              <p className="text-2xl font-bold text-violet-300 mt-0.5">{students.length} Students</p>
            </div>
          </div>

        </div>

        {/* 4 Feature Module Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          
          <Link href="/scan" className="glass-card p-6 rounded-3xl flex flex-col justify-between group">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Camera className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white group-hover:text-cyan-300 transition-colors">
                1. Face & Barcode Kiosk
              </h3>
              <p className="text-xs text-gray-400 mt-2 leading-relaxed">
                Facial recognition check-in, 6-digit PIN auth (`123456`), and component photo capture.
              </p>
            </div>
            <div className="mt-6 flex items-center text-xs font-semibold text-cyan-400 gap-1 group-hover:translate-x-1 transition-transform">
              Open Kiosk <ArrowRight className="w-4 h-4" />
            </div>
          </Link>

          <Link href="/manual-entry" className="glass-card p-6 rounded-3xl flex flex-col justify-between group">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-violet-500/10 border border-violet-500/20 text-violet-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Terminal className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white group-hover:text-violet-300 transition-colors">
                2. Command Center
              </h3>
              <p className="text-xs text-gray-400 mt-2 leading-relaxed">
                Manual barcode entry page with interactive command dispatch menu for Class IX A.
              </p>
            </div>
            <div className="mt-6 flex items-center text-xs font-semibold text-violet-400 gap-1 group-hover:translate-x-1 transition-transform">
              Open Command Center <ArrowRight className="w-4 h-4" />
            </div>
          </Link>

          <Link href="/register-barcode" className="glass-card p-6 rounded-3xl flex flex-col justify-between group">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <QrCode className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white group-hover:text-emerald-300 transition-colors">
                3. Barcode Register
              </h3>
              <p className="text-xs text-gray-400 mt-2 leading-relaxed">
                Register School Admission Barcodes (`I-16/1109`) and SpaceSync Barcodes.
              </p>
            </div>
            <div className="mt-6 flex items-center text-xs font-semibold text-emerald-400 gap-1 group-hover:translate-x-1 transition-transform">
              Register Barcodes <ArrowRight className="w-4 h-4" />
            </div>
          </Link>

          <Link href="/inventory" className="glass-card p-6 rounded-3xl flex flex-col justify-between group">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <PackageSearch className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white group-hover:text-amber-300 transition-colors">
                4. Lab Inventory
              </h3>
              <p className="text-xs text-gray-400 mt-2 leading-relaxed">
                Real-time stock dashboard, active loan stream, and AI Multimodal pinout guides.
              </p>
            </div>
            <div className="mt-6 flex items-center text-xs font-semibold text-amber-400 gap-1 group-hover:translate-x-1 transition-transform">
              View Inventory <ArrowRight className="w-4 h-4" />
            </div>
          </Link>

        </div>

        {/* Class IX A Roster Preview */}
        <div className="glass-panel p-8 rounded-3xl border border-white/10">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-cyan-400" /> Registered Class IX A Students
              </h3>
              <p className="text-xs text-gray-400 mt-1">School Admission Numbers & 6-Digit PIN Auth Enabled</p>
            </div>
            <Link href="/register-barcode" className="text-xs text-cyan-400 font-semibold hover:underline flex items-center gap-1">
              Manage Barcodes <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {students.map((student) => (
              <div key={student.id} className="p-4 rounded-2xl bg-zinc-950 border border-white/10 flex flex-col items-center text-center gap-2">
                <img src={student.avatarUrl} alt={student.fullName} className="w-14 h-14 rounded-full object-cover border-2 border-cyan-400/50" />
                <h4 className="font-bold text-white text-xs mt-1">{student.fullName}</h4>
                <p className="text-[10px] font-mono text-cyan-400">{student.studentId}</p>
                <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-semibold">
                  PIN: 123456
                </span>
              </div>
            ))}
          </div>
        </div>

      </main>
    </div>
  );
}
