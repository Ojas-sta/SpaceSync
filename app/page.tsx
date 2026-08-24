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
  ShieldCheck, 
  Zap, 
  CheckCircle2, 
  Clock, 
  Users, 
  Layers 
} from 'lucide-react';

export default function HomePage() {
  const inventory = mockStore.getInventory();
  const students = mockStore.getStudents();
  const checkouts = mockStore.getCheckouts();

  const totalQty = inventory.reduce((a, b) => a + b.totalQty, 0);
  const availableQty = inventory.reduce((a, b) => a + b.availableQty, 0);
  const activeCheckoutsCount = checkouts.filter(c => c.actionType === 'CHECKOUT').length;

  return (
    <div className="min-h-screen bg-space-950 text-gray-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col gap-12">
        
        {/* Hero Section */}
        <div className="relative glass-panel rounded-3xl p-8 sm:p-12 overflow-hidden border border-white/15 bg-gradient-to-br from-space-900 via-space-950 to-space-850 shadow-glass flex flex-col items-start justify-between gap-8">
          
          {/* Ambient Glow Orbs */}
          <div className="absolute -right-16 -top-16 w-80 h-80 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute -left-16 -bottom-16 w-80 h-80 bg-violet-500/15 rounded-full blur-3xl pointer-events-none"></div>

          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-semibold mb-4">
              <Sparkles className="w-3.5 h-3.5" /> Next-Gen STEM Robotics Kiosk
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
              Autonomous Hardware Check-Out powered by <span className="bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-violet-400">Multimodal Vision AI</span>
            </h1>

            <p className="text-gray-300 text-sm sm:text-base mt-4 leading-relaxed">
              SpaceSync modernizes school STEM labs with instant camera face recognition check-in, barcode ID scanning, automated component part identification, pinout guides, and real-time inventory tracking.
            </p>

            <div className="flex flex-wrap items-center gap-4 mt-8">
              <Link
                href="/scan"
                className="glass-button-primary px-6 py-3.5 rounded-2xl text-sm font-bold flex items-center gap-2.5 shadow-glow hover:scale-[1.02] transition-transform"
              >
                <Camera className="w-5 h-5 text-space-950" /> Launch Scan Kiosk <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/inventory"
                className="glass-button-secondary px-6 py-3.5 rounded-2xl text-sm font-semibold flex items-center gap-2 hover:bg-white/10"
              >
                <PackageSearch className="w-5 h-5 text-cyan-400" /> Explore Inventory
              </Link>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="relative z-10 w-full grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-white/10">
            <div>
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Total Components</p>
              <p className="text-2xl font-bold text-white mt-0.5">{totalQty} Units</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Available Stock</p>
              <p className="text-2xl font-bold text-emerald-400 mt-0.5">{availableQty} Available</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Active Checkouts</p>
              <p className="text-2xl font-bold text-cyan-300 mt-0.5">{activeCheckoutsCount} Active</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Class 8A Roster</p>
              <p className="text-2xl font-bold text-violet-300 mt-0.5">{students.length} Students</p>
            </div>
          </div>

        </div>

        {/* 3 Core Functional Module Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          <Link href="/scan" className="glass-card p-6 rounded-3xl flex flex-col justify-between group">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Camera className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white group-hover:text-cyan-300 transition-colors">
                1. Face & Barcode Kiosk
              </h3>
              <p className="text-xs text-gray-400 mt-2 leading-relaxed">
                Client-side face recognition attendance check-in for Class 8A with fallback ID badge QR/barcode scanner.
              </p>
            </div>
            <div className="mt-6 flex items-center text-xs font-semibold text-cyan-400 gap-1 group-hover:translate-x-1 transition-transform">
              Open Scanner <ArrowRight className="w-4 h-4" />
            </div>
          </Link>

          <Link href="/inventory" className="glass-card p-6 rounded-3xl flex flex-col justify-between group">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-violet-500/10 border border-violet-500/20 text-violet-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Cpu className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white group-hover:text-violet-300 transition-colors">
                2. AI Multimodal Vision & Inventory
              </h3>
              <p className="text-xs text-gray-400 mt-2 leading-relaxed">
                Instant snapshot recognition for ESP32, Arduino, MPU6050, SG90, and HC-SR04 with live pinouts & safety limits.
              </p>
            </div>
            <div className="mt-6 flex items-center text-xs font-semibold text-violet-400 gap-1 group-hover:translate-x-1 transition-transform">
              View Inventory Table <ArrowRight className="w-4 h-4" />
            </div>
          </Link>

          <Link href="/print-barcode" className="glass-card p-6 rounded-3xl flex flex-col justify-between group">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Barcode className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white group-hover:text-emerald-300 transition-colors">
                3. ID Badge Print Station
              </h3>
              <p className="text-xs text-gray-400 mt-2 leading-relaxed">
                Generate and print scannable Code 128 and QR codes formatted to ISO CR80 PVC card backing specs (85.6mm × 53.98mm).
              </p>
            </div>
            <div className="mt-6 flex items-center text-xs font-semibold text-emerald-400 gap-1 group-hover:translate-x-1 transition-transform">
              Generate Badges <ArrowRight className="w-4 h-4" />
            </div>
          </Link>

        </div>

        {/* Pre-Populated Seed Catalog Showcase */}
        <div className="glass-panel p-8 rounded-3xl border border-white/10">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Zap className="w-5 h-5 text-cyan-400" /> Pre-Populated Hardware Catalog
              </h3>
              <p className="text-xs text-gray-400 mt-1">Pre-configured STEM components in SpaceSync database seed</p>
            </div>
            <Link href="/inventory" className="text-xs text-cyan-400 font-semibold hover:underline flex items-center gap-1">
              View Full Table <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {inventory.map((item) => (
              <div key={item.id} className="p-4 rounded-2xl bg-space-900/80 border border-white/10 flex flex-col justify-between">
                <div>
                  <img src={item.imageUrl} alt={item.name} className="w-full h-24 rounded-xl object-cover border border-white/10 mb-3" />
                  <h4 className="font-bold text-white text-xs line-clamp-1">{item.name}</h4>
                  <p className="text-[10px] font-mono text-cyan-400 mt-0.5">{item.sku}</p>
                </div>
                <div className="mt-3 pt-2 border-t border-white/5 flex items-center justify-between text-[10px]">
                  <span className="text-gray-400">{item.operatingVoltage}</span>
                  <span className="text-emerald-400 font-bold">{item.availableQty} in stock</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </main>
    </div>
  );
}
