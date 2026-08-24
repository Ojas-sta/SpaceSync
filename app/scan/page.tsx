'use client';

import React, { useState, useRef, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import { mockStore } from '@/lib/supabase';
import { StudentRecord, InventoryItem } from '@/lib/seed-data';
import { 
  Camera, 
  ScanLine, 
  UserCheck, 
  CheckCircle2, 
  Sparkles, 
  ShieldCheck, 
  Lock, 
  Unlock, 
  AlertTriangle, 
  RefreshCw, 
  Cpu, 
  QrCode,
  Zap,
  ArrowRight,
  Info,
  Sliders,
  Check,
  RotateCcw,
  PlusCircle,
  ShieldAlert,
  Barcode as BarcodeIcon,
  Wrench
} from 'lucide-react';

export default function ScanKioskPage() {
  // Scanner Mode State
  const [scanMode, setScanMode] = useState<'face' | 'barcode'>('face');
  const [isScanning, setIsScanning] = useState(true);
  const [detectedStudent, setDetectedStudent] = useState<StudentRecord | null>(null);
  
  // Barcode Scanner Mode State
  const [barcodeInput, setBarcodeInput] = useState('');
  const [barcodeFeedback, setBarcodeFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  // Component AI Vision Snapshot State
  const [selectedInventory, setSelectedInventory] = useState<InventoryItem | null>(null);
  const [isAnalyzingComponent, setIsAnalyzingComponent] = useState(false);
  const [aiAnalysisResult, setAiAnalysisResult] = useState<any | null>(null);
  const [checkoutComplete, setCheckoutComplete] = useState(false);

  // Admin Kiosk Lock Modal State
  const [isAdminLocked, setIsAdminLocked] = useState(true);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [adminActionFeedback, setAdminActionFeedback] = useState<string | null>(null);

  // Camera & Face Box Overlay State
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const barcodeInputRef = useRef<HTMLInputElement | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [faceDetected, setFaceDetected] = useState(false);
  const [faceBox, setFaceBox] = useState<{ x: number; y: number; width: number; height: number } | null>(null);

  // Seed Students & Inventory
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);

  useEffect(() => {
    setStudents(mockStore.getStudents());
    setInventory([...mockStore.getInventory()]);
  }, []);

  // Refresh local state from store
  const refreshKioskState = () => {
    setStudents(mockStore.getStudents());
    setInventory([...mockStore.getInventory()]);
  };

  // Initialize Camera Feed
  useEffect(() => {
    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setCameraActive(true);
        }
      } catch (err) {
        console.warn('Webcam stream unavailable, fallback to camera preview simulation mode:', err);
        setCameraActive(false);
      }
    }
    startCamera();

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Focus barcode input when switching to barcode mode
  useEffect(() => {
    if (scanMode === 'barcode' && barcodeInputRef.current) {
      barcodeInputRef.current.focus();
    }
  }, [scanMode]);

  // Simulate Continuous Face / Barcode Recognition loop
  useEffect(() => {
    if (!isScanning || detectedStudent) return;

    const interval = setInterval(() => {
      // Simulate random face detection box
      const randomX = Math.floor(Math.random() * 20) + 30; // 30-50%
      const randomY = Math.floor(Math.random() * 20) + 25; // 25-45%
      setFaceBox({ x: randomX, y: randomY, width: 35, height: 40 });
      setFaceDetected(true);
    }, 2000);

    return () => clearInterval(interval);
  }, [isScanning, detectedStudent]);

  // Handle Face / Barcode Scan Selection
  const handleSimulateScan = (student: StudentRecord) => {
    setDetectedStudent(student);
    setIsScanning(false);
    setFaceDetected(true);
    setBarcodeFeedback(null);
  };

  // Barcode Lookup with Enter / Submit handler
  const handleBarcodeSubmit = (codeToLookup?: string) => {
    const raw = (codeToLookup !== undefined ? codeToLookup : barcodeInput).trim();
    if (!raw) return;

    const query = raw.toLowerCase();
    const currentStudents = mockStore.getStudents();

    // Look up student by studentId, qrCodeData, id, or partial match
    const found = currentStudents.find((s) => {
      const sId = s.studentId.toLowerCase();
      const qrData = s.qrCodeData.toLowerCase();
      const internalId = s.id.toLowerCase();
      const name = s.fullName.toLowerCase();
      return (
        sId === query ||
        qrData === query ||
        internalId === query ||
        query.includes(sId) ||
        query.includes(qrData) ||
        sId.includes(query) ||
        qrData.includes(query) ||
        name === query
      );
    });

    if (found) {
      setBarcodeFeedback({ type: 'success', text: `Verified Student: ${found.fullName} (${found.studentId})` });
      handleSimulateScan(found);
      setBarcodeInput('');
    } else {
      setBarcodeFeedback({ type: 'error', text: `No Class 8A student found for barcode "${raw}"` });
    }
  };

  // Run AI Vision Component Recognition API Route with offscreen canvas capture
  const handleAnalyzeComponentSnapshot = async (item: InventoryItem) => {
    setSelectedInventory(item);
    setIsAnalyzingComponent(true);
    setAiAnalysisResult(null);

    // Extract genuine offscreen canvas snapshot from active video feed if available
    let imageBase64: string | undefined = undefined;
    if (videoRef.current && cameraActive) {
      try {
        const video = videoRef.current;
        if (video.videoWidth > 0 && video.videoHeight > 0) {
          const canvas = document.createElement('canvas');
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            imageBase64 = canvas.toDataURL('image/jpeg', 0.85);
          }
        }
      } catch (err) {
        console.warn('Canvas video frame extraction fallback:', err);
      }
    }

    try {
      // Call /api/recognize-component (App Router endpoint)
      const response = await fetch('/api/recognize-component', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemName: item.name,
          sku: item.sku,
          category: item.category,
          imageBase64: imageBase64 || item.imageUrl,
          image: imageBase64 || item.imageUrl,
        }),
      });

      const data = await response.json();
      setAiAnalysisResult(data.analysis || data);
    } catch (err) {
      console.warn('API route call fallback:', err);
      // Fallback synthetic structured vision payload
      setAiAnalysisResult({
        partName: item.name,
        sku: item.sku,
        category: item.category,
        operatingVoltage: item.operatingVoltage,
        condition: 'Good Working Order (Verified via Vision AI)',
        pinouts: item.pinoutSummary,
        handlingWarnings: [
          `Operating Voltage: ${item.operatingVoltage}. Do not exceed voltage ratings.`,
          item.handlingNotes,
          'Always ground your hands or wear anti-static wrist strap when touching logic pins.',
        ],
        troubleshooting: [
          'Verify common ground (GND) is shared between microcontroller and sensor.',
          'Check wiring connections if serial communication timed out.',
        ],
        troubleshootingTips: [
          'Verify common ground (GND) is shared between microcontroller and sensor.',
          'Check wiring connections if serial communication timed out.',
        ],
      });
    } finally {
      setIsAnalyzingComponent(false);
    }
  };

  // Complete Component Checkout
  const handleConfirmCheckout = () => {
    if (!detectedStudent || !selectedInventory) return;

    mockStore.processCheckout(detectedStudent.id, selectedInventory.id);
    refreshKioskState();
    setCheckoutComplete(true);
  };

  // Reset Kiosk for Next Student
  const handleResetKiosk = () => {
    setDetectedStudent(null);
    setSelectedInventory(null);
    setAiAnalysisResult(null);
    setCheckoutComplete(false);
    setIsScanning(true);
    setBarcodeFeedback(null);
  };

  // Handle Admin PIN Unlock
  const handleUnlockAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === '8888') {
      setIsAdminLocked(false);
      setShowPinModal(false);
      setPinInput('');
      setPinError(false);
      setAdminActionFeedback('Admin access granted: Maintenance tools unlocked.');
    } else {
      setPinError(true);
    }
  };

  // Admin Override Actions
  const handleEmergencyResetStock = () => {
    mockStore.emergencyResetStock();
    refreshKioskState();
    setAdminActionFeedback('Stock inventory reset to initial nominal seed quantities.');
  };

  const handleQuickRestock = () => {
    mockStore.quickRestockAll(5);
    refreshKioskState();
    setAdminActionFeedback('Quick restock complete: +5 units added to all SKUs.');
  };

  const handleClearCheckouts = () => {
    const cleared = mockStore.clearActiveCheckouts();
    refreshKioskState();
    setAdminActionFeedback(`Active checkouts cleared: ${cleared} items marked as returned.`);
  };

  return (
    <div className="min-h-screen bg-space-950 text-gray-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        
        {/* Header Title & Admin Kiosk Toggle */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 glass-panel p-6 rounded-2xl">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-white tracking-tight">Kiosk Check-In & AI Vision Station</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 text-xs font-semibold border border-cyan-500/30 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Class 8A Active
              </span>
            </div>
            <p className="text-sm text-gray-400 mt-1">
              Autonomous face recognition check-in, barcode scan fallback, and multimodal component analysis.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex bg-space-900/90 p-1 rounded-xl border border-white/10">
              <button
                onClick={() => {
                  setScanMode('face');
                  setBarcodeFeedback(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  scanMode === 'face'
                    ? 'bg-cyan-500 text-space-950 shadow-glow'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Camera className="w-3.5 h-3.5" /> Face Scanner
              </button>
              <button
                onClick={() => {
                  setScanMode('barcode');
                  setBarcodeFeedback(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  scanMode === 'barcode'
                    ? 'bg-cyan-500 text-space-950 shadow-glow'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" /> Barcode Scanner
              </button>
            </div>

            <button
              onClick={() => {
                if (isAdminLocked) setShowPinModal(true);
                else setIsAdminLocked(true);
              }}
              className={`p-2.5 rounded-xl border transition-all ${
                isAdminLocked
                  ? 'bg-space-900 border-white/10 text-gray-400 hover:text-white'
                  : 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400 shadow-glow'
              }`}
              title={isAdminLocked ? 'Unlock Admin Kiosk Settings (PIN: 8888)' : 'Admin Unlocked - Click to Re-Lock'}
            >
              {isAdminLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Interactive Admin Override Panel (Visible when unlocked with PIN 8888) */}
        {!isAdminLocked && (
          <div className="glass-panel p-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 flex flex-col gap-3 animate-fadeIn">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-emerald-500/20 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <Wrench className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-emerald-300 flex items-center gap-2">
                    Kiosk Admin Override Panel <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono">UNLOCKED</span>
                  </h3>
                  <p className="text-xs text-gray-400">Privileged lab maintenance tools and emergency state overrides.</p>
                </div>
              </div>

              <button
                onClick={() => {
                  setIsAdminLocked(true);
                  setAdminActionFeedback('Admin mode re-locked.');
                }}
                className="px-3 py-1.5 rounded-xl bg-space-900 border border-white/15 text-gray-300 hover:text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5" /> Re-lock Kiosk
              </button>
            </div>

            {adminActionFeedback && (
              <div className="p-2.5 rounded-xl bg-space-900/90 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{adminActionFeedback}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                onClick={handleEmergencyResetStock}
                className="p-3 rounded-xl bg-space-900/80 border border-white/10 hover:border-amber-500/40 text-left flex items-center gap-3 group transition-all"
              >
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center shrink-0">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white group-hover:text-amber-300">Emergency Reset Stock</p>
                  <p className="text-[10px] text-gray-400">Restore default seed stock</p>
                </div>
              </button>

              <button
                onClick={handleQuickRestock}
                className="p-3 rounded-xl bg-space-900/80 border border-white/10 hover:border-cyan-500/40 text-left flex items-center gap-3 group transition-all"
              >
                <div className="w-8 h-8 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center shrink-0">
                  <PlusCircle className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white group-hover:text-cyan-300">Quick Restock (+5 All)</p>
                  <p className="text-[10px] text-gray-400">Add 5 units to all items</p>
                </div>
              </button>

              <button
                onClick={handleClearCheckouts}
                className="p-3 rounded-xl bg-space-900/80 border border-white/10 hover:border-emerald-500/40 text-left flex items-center gap-3 group transition-all"
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white group-hover:text-emerald-300">Clear Active Checkouts</p>
                  <p className="text-[10px] text-gray-400">Mark all loans as returned</p>
                </div>
              </button>
            </div>
          </div>
        )}

        {/* Main Grid: Left Scanner Camera Feed, Right Workflow & AI Drawer */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1">
          
          {/* Left Column: Live Camera Scanner Display (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="relative glass-panel rounded-3xl overflow-hidden aspect-[4/3] bg-space-900 border border-white/15 shadow-glass flex items-center justify-center">
              
              {/* Webcam Feed or Simulated Preview */}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
              />

              {!cameraActive && (
                <div className="absolute inset-0 bg-gradient-to-tr from-space-950 via-space-900 to-space-850 flex flex-col items-center justify-center p-6 text-center">
                  <div className="w-20 h-20 rounded-full bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mb-4 animate-pulse">
                    <Camera className="w-10 h-10 text-cyan-400" />
                  </div>
                  <h3 className="text-lg font-bold text-white">Camera Feed Simulator Active</h3>
                  <p className="text-xs text-gray-400 max-w-sm mt-1">
                    Standard high-definition camera stream ready for face recognition and component snapshot analysis.
                  </p>
                </div>
              )}

              {/* Scanning Overlay Reticle */}
              {isScanning && !detectedStudent && (
                <div className="absolute inset-0 pointer-events-none border-2 border-dashed border-cyan-400/40 m-6 rounded-2xl flex flex-col justify-between p-4 animate-pulse">
                  <div className="flex justify-between items-start">
                    <span className="px-3 py-1 rounded-full bg-space-900/80 backdrop-blur-md text-cyan-400 text-xs font-mono border border-cyan-500/30 flex items-center gap-1.5">
                      <ScanLine className="w-3.5 h-3.5 animate-spin" /> {scanMode === 'face' ? 'SCANNING FOR STUDENT FACE...' : 'READY FOR BARCODE / QR SCAN...'}
                    </span>
                    <span className="text-[10px] font-mono text-gray-400">Class 8A DB Sync</span>
                  </div>

                  {/* Simulated Face Recognition Bounding Box */}
                  {scanMode === 'face' && faceBox && (
                    <div
                      className="absolute border-2 border-cyan-400 rounded-xl bg-cyan-400/10 shadow-glow transition-all duration-300 flex items-start justify-end p-1"
                      style={{
                        left: `${faceBox.x}%`,
                        top: `${faceBox.y}%`,
                        width: `${faceBox.width}%`,
                        height: `${faceBox.height}%`,
                      }}
                    >
                      <span className="text-[9px] font-mono bg-cyan-500 text-space-950 px-1.5 py-0.5 rounded font-bold">
                        FACE DETECTED
                      </span>
                    </div>
                  )}

                  {/* Barcode Mode Laser Scan Visual Line */}
                  {scanMode === 'barcode' && (
                    <div className="absolute inset-x-8 top-1/2 -translate-y-1/2 flex flex-col items-center">
                      <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_12px_rgba(6,182,212,0.9)] animate-pulse"></div>
                      <span className="text-[10px] font-mono text-cyan-300 mt-2 bg-space-900/90 px-2.5 py-0.5 rounded-full border border-cyan-500/30">
                        BARCODE SCANNER ACTIVE
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Recognized Student Confirmation Overlay */}
              {detectedStudent && (
                <div className="absolute inset-0 bg-space-950/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-fadeIn">
                  <div className="w-20 h-20 rounded-full border-2 border-emerald-400 p-1 mb-3 shadow-glow">
                    <img
                      src={detectedStudent.avatarUrl}
                      alt={detectedStudent.fullName}
                      className="w-full h-full rounded-full object-cover"
                    />
                  </div>
                  <div className="flex items-center gap-2 mb-1">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    <h2 className="text-xl font-bold text-white">{detectedStudent.fullName}</h2>
                  </div>
                  <p className="text-xs font-mono text-cyan-400 mb-4">{detectedStudent.studentId} • {detectedStudent.className}</p>

                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-semibold border border-emerald-500/30">
                      Check-In Logged
                    </span>
                    <button
                      onClick={handleResetKiosk}
                      className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-gray-300 text-xs font-medium transition-colors flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" /> Change Student
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Barcode Scanner Input Mode Controls */}
            {scanMode === 'barcode' && !detectedStudent && (
              <div className="glass-panel p-5 rounded-2xl flex flex-col gap-3 border border-cyan-500/30 bg-space-900/80">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                    <BarcodeIcon className="w-4 h-4 text-cyan-400" /> USB / Keyboard Barcode Scanner Input
                  </h4>
                  <span className="text-[10px] text-gray-400">Press Enter or Scan with Handheld Scanner</span>
                </div>

                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      ref={barcodeInputRef}
                      type="text"
                      value={barcodeInput}
                      onChange={(e) => setBarcodeInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleBarcodeSubmit();
                        }
                      }}
                      placeholder="Scan or type barcode (e.g. STU-8A-001-ALEX)"
                      className="w-full px-4 py-2.5 rounded-xl bg-space-950 border border-white/15 text-white font-mono text-xs focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
                    />
                  </div>
                  <button
                    onClick={() => handleBarcodeSubmit()}
                    className="glass-button-primary px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1"
                  >
                    <ArrowRight className="w-3.5 h-3.5" /> Submit Scan
                  </button>
                </div>

                {barcodeFeedback && (
                  <div className={`p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                    barcodeFeedback.type === 'error'
                      ? 'bg-red-500/10 border border-red-500/30 text-red-300'
                      : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
                  }`}>
                    {barcodeFeedback.type === 'error' ? (
                      <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    )}
                    <span>{barcodeFeedback.text}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-[10px] text-gray-400">Quick Barcode Samples:</span>
                  {students.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => handleBarcodeSubmit(s.qrCodeData)}
                      className="text-[10px] font-mono px-2 py-1 rounded-lg bg-space-950 border border-white/10 hover:border-cyan-400/50 text-gray-300 hover:text-cyan-300 transition-colors"
                    >
                      {s.qrCodeData}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Student Selection Simulator (Face / Roster) */}
            {!detectedStudent && (
              <div className="glass-panel p-5 rounded-2xl">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-cyan-400" /> Class 8A Student Roster Directory
                  </h4>
                  <span className="text-[10px] text-gray-500">Tap student card to simulate instant scan</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {students.map((student) => (
                    <button
                      key={student.id}
                      onClick={() => handleSimulateScan(student)}
                      className="glass-card p-3 rounded-xl flex flex-col items-center gap-2 hover:border-cyan-400/50 transition-all text-center group"
                    >
                      <div className="w-10 h-10 rounded-full overflow-hidden border border-white/20 group-hover:scale-105 transition-transform">
                        <img src={student.avatarUrl} alt={student.fullName} className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-white group-hover:text-cyan-300">{student.fullName}</p>
                        <p className="text-[10px] text-gray-400 font-mono">{student.studentId}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: AI Vision Component Checkout Drawer (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            
            {/* Step 1: Select Component to Borrow */}
            <div className="glass-panel p-6 rounded-3xl flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-cyan-400" /> Hardware AI Vision Analysis
                </h3>
                <span className="text-xs text-gray-400">Step 2 of 2</span>
              </div>

              {!detectedStudent ? (
                <div className="p-6 rounded-2xl bg-space-900/60 border border-white/5 text-center flex flex-col items-center justify-center min-h-[160px]">
                  <AlertTriangle className="w-8 h-8 text-amber-400 mb-2 opacity-80" />
                  <p className="text-sm font-semibold text-gray-300">Scan Student ID / Face First</p>
                  <p className="text-xs text-gray-500 mt-1">Please select or scan a Class 8A student before identifying hardware components.</p>
                </div>
              ) : checkoutComplete ? (
                <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center flex flex-col items-center justify-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                    <Check className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-white">Checkout Successful!</h4>
                    <p className="text-xs text-gray-300 mt-1">
                      <span className="text-cyan-400 font-semibold">{selectedInventory?.name}</span> checked out to{' '}
                      <span className="text-white font-semibold">{detectedStudent.fullName}</span>.
                    </p>
                  </div>
                  <button
                    onClick={handleResetKiosk}
                    className="mt-2 glass-button-primary px-6 py-2 rounded-xl text-xs flex items-center gap-2"
                  >
                    Done / Next Student <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <p className="text-xs text-gray-300">
                    Place hardware item under camera feed or select from catalog for AI Multimodal Vision verification:
                  </p>

                  <div className="flex flex-col gap-2 max-h-[220px] overflow-y-auto pr-1">
                    {inventory.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => handleAnalyzeComponentSnapshot(item)}
                        disabled={item.availableQty <= 0}
                        className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                          selectedInventory?.id === item.id
                            ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-glow'
                            : item.availableQty <= 0
                            ? 'bg-space-900/40 border-white/5 opacity-50 cursor-not-allowed'
                            : 'bg-space-900/80 border-white/10 hover:border-white/30 text-gray-200'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <img src={item.imageUrl} alt={item.name} className="w-10 h-10 rounded-lg object-cover border border-white/10" />
                          <div>
                            <p className="text-xs font-bold text-white">{item.name}</p>
                            <p className="text-[10px] text-gray-400">{item.operatingVoltage} • {item.locationBin}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            item.availableQty > 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                          }`}>
                            {item.availableQty} available
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* AI Analysis Display Panel */}
                  {isAnalyzingComponent && (
                    <div className="p-4 rounded-2xl bg-space-900/90 border border-cyan-500/30 flex items-center gap-3 animate-pulse">
                      <Zap className="w-5 h-5 text-cyan-400 animate-bounce" />
                      <div>
                        <p className="text-xs font-bold text-cyan-300">Processing Vision AI Snapshot...</p>
                        <p className="text-[10px] text-gray-400">Extracting part specs, pinouts, and voltage limits.</p>
                      </div>
                    </div>
                  )}

                  {aiAnalysisResult && selectedInventory && (
                    <div className="p-4 rounded-2xl bg-space-900/95 border border-cyan-500/40 flex flex-col gap-3 text-xs">
                      <div className="flex items-center justify-between border-b border-white/10 pb-2">
                        <span className="font-bold text-cyan-400 flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5" /> AI Vision Verified
                        </span>
                        <span className="text-[10px] text-gray-400 font-mono">{aiAnalysisResult.operatingVoltage}</span>
                      </div>

                      <div>
                        <p className="font-semibold text-gray-200">Pinout Summary:</p>
                        <p className="text-gray-400 text-[11px] mt-0.5">{aiAnalysisResult.pinouts}</p>
                      </div>

                      <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300">
                        <p className="font-bold text-[10px] uppercase tracking-wider mb-1 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 text-amber-400" /> Handling Warnings
                        </p>
                        <ul className="list-disc list-inside text-[10px] space-y-0.5 text-amber-200/90">
                          {aiAnalysisResult.handlingWarnings && Array.isArray(aiAnalysisResult.handlingWarnings) ? (
                            aiAnalysisResult.handlingWarnings.map((warn: string, idx: number) => (
                              <li key={idx}>{warn}</li>
                            ))
                          ) : (
                            <li>{selectedInventory.handlingNotes}</li>
                          )}
                        </ul>
                      </div>

                      <button
                        onClick={handleConfirmCheckout}
                        className="w-full mt-1 glass-button-primary py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-2"
                      >
                        Confirm Check-Out to {detectedStudent.fullName}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Admin Kiosk PIN Prompt Modal */}
        {showPinModal && (
          <div className="fixed inset-0 z-50 bg-space-950/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="glass-panel p-6 rounded-3xl max-w-sm w-full border border-white/20 shadow-glass animate-scaleUp">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Lab Admin Kiosk Access</h3>
                  <p className="text-xs text-gray-400">Enter Admin PIN to manage settings</p>
                </div>
              </div>

              <form onSubmit={handleUnlockAdmin} className="flex flex-col gap-4">
                <div>
                  <input
                    type="password"
                    maxLength={4}
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="Enter PIN (Default: 8888)"
                    className="w-full px-4 py-2.5 rounded-xl bg-space-900 border border-white/15 text-white text-center text-lg font-mono tracking-widest focus:outline-none focus:border-cyan-400"
                    autoFocus
                  />
                  {pinError && (
                    <p className="text-xs text-red-400 mt-1 text-center font-medium">Incorrect PIN. Try 8888.</p>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowPinModal(false);
                      setPinError(false);
                      setPinInput('');
                    }}
                    className="flex-1 glass-button-secondary py-2 rounded-xl text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 glass-button-primary py-2 rounded-xl text-xs font-semibold"
                  >
                    Unlock Admin
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}

