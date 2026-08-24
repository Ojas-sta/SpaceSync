'use client';

import React, { useState, useRef, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import { mockStore } from '@/lib/supabase';
import { StudentRecord } from '@/lib/seed-data';
import { 
  Barcode as BarcodeIcon, 
  Printer, 
  User, 
  QrCode, 
  Sparkles, 
  Check, 
  Download, 
  CreditCard,
  Layers,
  Sliders,
  RefreshCw
} from 'lucide-react';
import JsBarcode from 'jsbarcode';
import { QRCodeSVG } from 'qrcode.react';

export default function PrintBarcodePage() {
  const students = mockStore.getStudents();
  const [selectedStudent, setSelectedStudent] = useState<StudentRecord>(students[0]);
  const [barcodeType, setBarcodeType] = useState<'CODE128' | 'QR' | 'DUAL'>('DUAL');
  const [cardBgColor, setCardBgColor] = useState<'DARK' | 'LIGHT'>('DARK');

  const barcodeRef = useRef<SVGSVGElement | null>(null);
  const printAreaRef = useRef<HTMLDivElement | null>(null);

  // Render JsBarcode whenever selected student or type changes
  useEffect(() => {
    if (barcodeRef.current && (barcodeType === 'CODE128' || barcodeType === 'DUAL')) {
      try {
        JsBarcode(barcodeRef.current, selectedStudent.qrCodeData, {
          format: 'CODE128',
          width: 1.8,
          height: 48,
          displayValue: true,
          font: 'monospace',
          fontSize: 11,
          margin: 6,
          lineColor: cardBgColor === 'DARK' ? '#FFFFFF' : '#0A0F1D',
          background: cardBgColor === 'DARK' ? '#111827' : '#FFFFFF',
        });
      } catch (err) {
        console.warn('Barcode rendering error:', err);
      }
    }
  }, [selectedStudent, barcodeType, cardBgColor]);

  // Handle High-DPI Browser Print
  const handlePrintCard = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-space-950 text-gray-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 glass-panel p-6 rounded-2xl">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
              <BarcodeIcon className="w-7 h-7 text-cyan-400" /> Student ID Barcode Print Station
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              Generate scannable Code 128 & QR code badges formatted to ISO/IEC 7810 ID-1 standard PVC card backing specs (85.6mm × 53.98mm).
            </p>
          </div>

          <button
            onClick={handlePrintCard}
            className="glass-button-primary px-5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-glow"
          >
            <Printer className="w-4 h-4" /> Print ID Card Backing
          </button>
        </div>

        {/* Workspace: Left Student & Card Controls, Right PVC Live Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Controls Column (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            
            {/* Student Selection */}
            <div className="glass-panel p-6 rounded-3xl flex flex-col gap-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <User className="w-4 h-4 text-cyan-400" /> Select Student (Class 8A)
              </h3>

              <div className="grid grid-cols-1 gap-2">
                {students.map((student) => (
                  <button
                    key={student.id}
                    onClick={() => setSelectedStudent(student)}
                    className={`p-3 rounded-xl border flex items-center justify-between transition-all ${
                      selectedStudent.id === student.id
                        ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-glow'
                        : 'bg-space-900/60 border-white/10 hover:border-white/20 text-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <img src={student.avatarUrl} alt={student.fullName} className="w-9 h-9 rounded-full object-cover border border-white/20" />
                      <div className="text-left">
                        <p className="text-xs font-bold text-white">{student.fullName}</p>
                        <p className="text-[10px] text-gray-400 font-mono">{student.studentId} • {student.className}</p>
                      </div>
                    </div>
                    {selectedStudent.id === student.id && (
                      <Check className="w-4 h-4 text-cyan-400" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Barcode & Print Layout Options */}
            <div className="glass-panel p-6 rounded-3xl flex flex-col gap-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cyan-400" /> Card Backing Print Settings
              </h3>

              <div className="flex flex-col gap-3 text-xs">
                <div>
                  <label className="text-gray-400 font-semibold block mb-1.5">Barcode Format:</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'DUAL', label: 'Dual Mode' },
                      { id: 'CODE128', label: 'Code 128' },
                      { id: 'QR', label: 'QR Matrix' },
                    ].map((mode) => (
                      <button
                        key={mode.id}
                        onClick={() => setBarcodeType(mode.id as any)}
                        className={`py-2 px-3 rounded-xl font-semibold border transition-all ${
                          barcodeType === mode.id
                            ? 'bg-cyan-500 text-space-950 border-cyan-400 shadow-glow'
                            : 'bg-space-900 border-white/10 text-gray-300 hover:text-white'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-gray-400 font-semibold block mb-1.5">Card Theme:</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setCardBgColor('DARK')}
                      className={`py-2 px-3 rounded-xl font-semibold border transition-all ${
                        cardBgColor === 'DARK'
                          ? 'bg-space-900 border-cyan-400 text-cyan-300 shadow-glow'
                          : 'bg-space-950 border-white/10 text-gray-400'
                      }`}
                    >
                      Deep Space Dark
                    </button>
                    <button
                      onClick={() => setCardBgColor('LIGHT')}
                      className={`py-2 px-3 rounded-xl font-semibold border transition-all ${
                        cardBgColor === 'LIGHT'
                          ? 'bg-white text-space-950 border-white shadow-glow'
                          : 'bg-space-900 border-white/10 text-gray-400'
                      }`}
                    >
                      Studio Light PVC
                    </button>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* PVC Card Live Print Preview Display (7 cols) */}
          <div className="lg:col-span-7 flex flex-col items-center justify-start gap-4">
            
            <div className="w-full flex items-center justify-between text-xs text-gray-400 px-1">
              <span className="flex items-center gap-1.5 font-semibold text-cyan-400">
                <CreditCard className="w-4 h-4" /> ISO/IEC 7810 CR80 Print Canvas
              </span>
              <span className="font-mono text-[11px] bg-space-900 px-2 py-0.5 rounded border border-white/10">
                85.60 mm × 53.98 mm (3.375" × 2.125")
              </span>
            </div>

            {/* Printable ID Card Container */}
            <div
              ref={printAreaRef}
              id="printable-id-card"
              className={`relative rounded-2xl p-5 shadow-2xl transition-all duration-300 border border-white/20 flex flex-col justify-between overflow-hidden ${
                cardBgColor === 'DARK'
                  ? 'bg-gradient-to-br from-space-900 via-space-850 to-space-950 text-white'
                  : 'bg-gradient-to-br from-gray-50 via-white to-gray-100 text-space-950'
              }`}
              style={{
                width: '100%',
                maxWidth: '460px',
                aspectRatio: '85.6 / 53.98',
              }}
            >
              {/* Top Card Header */}
              <div className="flex items-center justify-between border-b border-cyan-500/30 pb-2">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-cyan-500 to-violet-600 flex items-center justify-center text-white">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold tracking-tight">SpaceSync STEM Lab ID</h4>
                    <p className={`text-[8px] uppercase tracking-widest font-semibold ${
                      cardBgColor === 'DARK' ? 'text-cyan-400' : 'text-cyan-600'
                    }`}>
                      {selectedStudent.className}
                    </p>
                  </div>
                </div>

                <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded border ${
                  cardBgColor === 'DARK' ? 'bg-space-800 text-cyan-300 border-white/10' : 'bg-gray-200 text-space-900 border-gray-300'
                }`}>
                  {selectedStudent.studentId}
                </span>
              </div>

              {/* Middle Student Information & Barcode Display */}
              <div className="flex items-center justify-between gap-4 py-2">
                <div className="flex items-center gap-3">
                  <img
                    src={selectedStudent.avatarUrl}
                    alt={selectedStudent.fullName}
                    className="w-14 h-14 rounded-xl object-cover border-2 border-cyan-400/50 shadow-md"
                  />
                  <div>
                    <h3 className="text-sm font-extrabold">{selectedStudent.fullName}</h3>
                    <p className="text-[10px] opacity-75 font-mono">AUTHORIZED BORROWER</p>
                    <p className="text-[9px] text-emerald-400 font-semibold mt-0.5">● Active Status</p>
                  </div>
                </div>

                {/* QR Code Graphic */}
                {(barcodeType === 'QR' || barcodeType === 'DUAL') && (
                  <div className="p-1.5 rounded-lg bg-white shadow-sm flex items-center justify-center border border-gray-300">
                    <QRCodeSVG
                      value={selectedStudent.qrCodeData}
                      size={54}
                      level="H"
                      includeMargin={false}
                    />
                  </div>
                )}
              </div>

              {/* Bottom Code 128 Barcode Render */}
              {(barcodeType === 'CODE128' || barcodeType === 'DUAL') && (
                <div className="flex flex-col items-center justify-center pt-1 border-t border-white/10">
                  <svg ref={barcodeRef} className="w-full max-h-12"></svg>
                </div>
              )}
            </div>

            {/* Print Instructions */}
            <div className="glass-panel p-4 rounded-2xl max-w-md w-full text-xs text-gray-400 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <p>
                <strong>Print Tip:</strong> Use standard PVC CR80 card printers (e.g. Fargo, Zebra, Evolis) set to 100% scale for exact fit on student ID card backings.
              </p>
            </div>

          </div>

        </div>

      </main>
    </div>
  );
}
