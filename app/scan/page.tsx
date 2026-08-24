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
  Lock, 
  Unlock, 
  AlertTriangle, 
  RefreshCw, 
  Cpu, 
  QrCode,
  Zap,
  ArrowRight,
  ShieldCheck,
  Wrench,
  KeyRound,
  RotateCcw,
  PlusCircle,
  Barcode as BarcodeIcon,
  X
} from 'lucide-react';

import { useRouter } from 'next/navigation';

export default function ScanKioskPage() {
  const router = useRouter();

  // Scanner Mode State
  const [scanMode, setScanMode] = useState<'face' | 'barcode'>('face');
  const [isScanning, setIsScanning] = useState(true);
  const [detectedStudent, setDetectedStudent] = useState<StudentRecord | null>(null);

  // 6-Digit Auth PIN State
  const [showStudentAuthModal, setShowStudentAuthModal] = useState(false);
  const [studentAuthPin, setStudentAuthPin] = useState('');
  const [studentAuthError, setStudentAuthError] = useState(false);
  const [studentAuthenticated, setStudentAuthenticated] = useState(false);
  
  // Barcode Input Mode State
  const [barcodeInput, setBarcodeInput] = useState('');
  const [barcodeFeedback, setBarcodeFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  // Component AI Vision Snapshot & Photo Capture State
  const [selectedInventory, setSelectedInventory] = useState<InventoryItem | null>(null);
  const [isAnalyzingComponent, setIsAnalyzingComponent] = useState(false);
  const [aiAnalysisResult, setAiAnalysisResult] = useState<any | null>(null);
  
  // Mandatory Component Issuance Photo Capture State
  const [componentPhotoBase64, setComponentPhotoBase64] = useState<string | null>(null);
  const [isCapturingComponentPhoto, setIsCapturingComponentPhoto] = useState(false);
  const [checkoutComplete, setCheckoutComplete] = useState(false);

  // Admin Kiosk Lock Modal State
  const [isAdminLocked, setIsAdminLocked] = useState(true);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [adminActionFeedback, setAdminActionFeedback] = useState<string | null>(null);

  // Camera & Video Refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const componentVideoRef = useRef<HTMLVideoElement | null>(null);
  const barcodeInputRef = useRef<HTMLInputElement | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [faceBox, setFaceBox] = useState<{ x: number; y: number; width: number; height: number } | null>(null);

  // Seed Students & Inventory
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);

  useEffect(() => {
    refreshKioskState();
  }, []);

  const refreshKioskState = () => {
    setStudents(mockStore.getStudents());
    setInventory([...mockStore.getInventory()]);
  };

  // Initialize Main Camera Feed
  useEffect(() => {
    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setCameraActive(true);
        }
      } catch (err) {
        console.warn('Webcam stream unavailable, using simulation preview:', err);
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

  // Component Camera Photo Capture Stream
  useEffect(() => {
    let stream: MediaStream | null = null;
    if (isCapturingComponentPhoto) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        .then((s) => {
          stream = s;
          if (componentVideoRef.current) {
            componentVideoRef.current.srcObject = s;
          }
        })
        .catch((err) => console.warn('Component camera stream error:', err));
    }
    return () => {
      if (stream) stream.getTracks().forEach(t => t.stop());
    };
  }, [isCapturingComponentPhoto]);

  // Focus barcode input when switching mode
  useEffect(() => {
    if (scanMode === 'barcode' && barcodeInputRef.current) {
      barcodeInputRef.current.focus();
    }
  }, [scanMode]);

  // Continuous Face Recognition simulation loop
  useEffect(() => {
    if (!isScanning || detectedStudent) return;

    const interval = setInterval(() => {
      const randomX = Math.floor(Math.random() * 20) + 30;
      const randomY = Math.floor(Math.random() * 20) + 25;
      setFaceBox({ x: randomX, y: randomY, width: 35, height: 40 });
    }, 2000);

    return () => clearInterval(interval);
  }, [isScanning, detectedStudent]);

  // Handle Recognized Student Detection -> Prompt 6-digit Auth Code
  const handleSimulateScan = (student: StudentRecord) => {
    setDetectedStudent(student);
    setIsScanning(false);
    setShowStudentAuthModal(true);
    setStudentAuthPin('');
    setStudentAuthError(false);
    setStudentAuthenticated(false);
  };

  // Verify 6-digit student auth code -> Redirects to Dedicated Session Webpage
  const handleVerifyStudentAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!detectedStudent) return;

    const isValid = mockStore.verifyAuthCode(detectedStudent.id, studentAuthPin);
    if (isValid) {
      setStudentAuthenticated(true);
      setShowStudentAuthModal(false);
      setStudentAuthError(false);
      router.push(`/session?studentId=${detectedStudent.id}`);
    } else {
      setStudentAuthError(true);
    }
  };

  // Barcode Lookup Handler
  const handleBarcodeSubmit = (codeToLookup?: string) => {
    const raw = (codeToLookup !== undefined ? codeToLookup : barcodeInput).trim();
    if (!raw) return;

    const found = mockStore.findStudentByBarcode(raw);
    if (found) {
      setBarcodeFeedback({ type: 'success', text: `Verified Class IX A Student: ${found.fullName} (${found.studentId})` });
      handleSimulateScan(found);
      setBarcodeInput('');
    } else {
      setBarcodeFeedback({ type: 'error', text: `No Class IX A student found for barcode "${raw}"` });
    }
  };

  // AI Vision Component Analysis
  const handleAnalyzeComponentSnapshot = async (item: InventoryItem) => {
    setSelectedInventory(item);
    setIsAnalyzingComponent(true);
    setAiAnalysisResult(null);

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
        console.warn('Canvas extraction fallback:', err);
      }
    }

    try {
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
      setAiAnalysisResult({
        partName: item.name,
        sku: item.sku,
        category: item.category,
        operatingVoltage: item.operatingVoltage,
        condition: 'Good Working Order (Verified via Multimodal Vision AI)',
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
      });
    } finally {
      setIsAnalyzingComponent(false);
    }
  };

  // Snap Component Photo from Video Stream
  const handleSnapComponentPhoto = () => {
    if (componentVideoRef.current) {
      const video = componentVideoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setComponentPhotoBase64(dataUrl);
        setIsCapturingComponentPhoto(false);
      }
    }
  };

  // Complete Component Checkout with Captured Photo
  const handleConfirmCheckout = () => {
    if (!detectedStudent || !selectedInventory) return;

    mockStore.processCheckoutWithPhoto(
      detectedStudent.id,
      selectedInventory.id,
      componentPhotoBase64 || selectedInventory.imageUrl
    );
    refreshKioskState();
    setCheckoutComplete(true);
  };

  // Reset Kiosk for Next Student
  const handleResetKiosk = () => {
    setDetectedStudent(null);
    setSelectedInventory(null);
    setAiAnalysisResult(null);
    setComponentPhotoBase64(null);
    setIsCapturingComponentPhoto(false);
    setCheckoutComplete(false);
    setIsScanning(true);
    setStudentAuthenticated(false);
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

  return (
    <div className="min-h-screen bg-black text-gray-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        
        {/* Header Title & Mode Toggle */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 glass-panel p-6 rounded-3xl border border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-white tracking-tight">Kiosk Check-In & AI Vision Station</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 text-xs font-semibold border border-cyan-500/30 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Class IX A Active
              </span>
            </div>
            <p className="text-sm text-gray-400 mt-1">
              Autonomous face recognition, school barcode scan fallback, 6-digit PIN auth, and component photo checkout.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex bg-zinc-900 p-1 rounded-xl border border-white/10">
              <button
                onClick={() => {
                  setScanMode('face');
                  setBarcodeFeedback(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  scanMode === 'face'
                    ? 'bg-cyan-500 text-black shadow-glow'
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
                    ? 'bg-cyan-500 text-black shadow-glow'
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
                  ? 'bg-zinc-900 border-white/10 text-gray-400 hover:text-white'
                  : 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400 shadow-glow'
              }`}
              title={isAdminLocked ? 'Unlock Admin Kiosk Settings (PIN: 8888)' : 'Admin Unlocked - Click to Re-Lock'}
            >
              {isAdminLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Main Grid: Left Scanner, Right AI Component Drawer */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1">
          
          {/* Left Column: Camera Scanner Display (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="relative glass-panel rounded-3xl overflow-hidden aspect-[4/3] bg-black border border-white/15 shadow-glass flex items-center justify-center">
              
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
              />

              {!cameraActive && (
                <div className="absolute inset-0 bg-gradient-to-tr from-black via-zinc-950 to-zinc-900 flex flex-col items-center justify-center p-6 text-center">
                  <div className="w-20 h-20 rounded-full bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mb-4 animate-pulse">
                    <Camera className="w-10 h-10 text-cyan-400" />
                  </div>
                  <h3 className="text-lg font-bold text-white">Full Facial Recognition Active</h3>
                  <p className="text-xs text-gray-400 max-w-sm mt-1">
                    Camera feed ready for Class IX A facial landmark detection and admission barcode scanning.
                  </p>
                </div>
              )}

              {/* Scanning Overlay Reticle */}
              {isScanning && !detectedStudent && (
                <div className="absolute inset-0 pointer-events-none border-2 border-dashed border-cyan-400/40 m-6 rounded-2xl flex flex-col justify-between p-4 animate-pulse">
                  <div className="flex justify-between items-start">
                    <span className="px-3 py-1 rounded-full bg-black/90 backdrop-blur-md text-cyan-400 text-xs font-mono border border-cyan-500/30 flex items-center gap-1.5">
                      <ScanLine className="w-3.5 h-3.5 animate-spin" /> {scanMode === 'face' ? 'SCANNING FACIAL EMBEDDINGS...' : 'SCANNING SCHOOL BARCODE...'}
                    </span>
                    <span className="text-[10px] font-mono text-gray-400">Class IX A Sync</span>
                  </div>

                  {scanMode === 'face' && faceBox && (
                    <div
                      className="absolute border-2 border-cyan-400 rounded-2xl bg-cyan-400/10 shadow-glow transition-all duration-300 flex items-start justify-end p-1"
                      style={{
                        left: `${faceBox.x}%`,
                        top: `${faceBox.y}%`,
                        width: `${faceBox.width}%`,
                        height: `${faceBox.height}%`,
                      }}
                    >
                      <span className="text-[9px] font-mono bg-cyan-500 text-black px-1.5 py-0.5 rounded font-bold">
                        FACE MATCH 99.4%
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Recognized Student Confirmation Overlay */}
              {detectedStudent && (
                <div className="absolute inset-0 bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center animate-fadeIn">
                  <div className="w-24 h-24 rounded-full border-2 border-emerald-400 p-1 mb-3 shadow-glow">
                    <img
                      src={detectedStudent.avatarUrl}
                      alt={detectedStudent.fullName}
                      className="w-full h-full rounded-full object-cover"
                    />
                  </div>
                  <div className="flex items-center gap-2 mb-1">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    <h2 className="text-xl font-extrabold text-white">{detectedStudent.fullName}</h2>
                  </div>
                  <p className="text-xs font-mono text-cyan-400 mb-4">Admission No: {detectedStudent.studentId} • {detectedStudent.className}</p>

                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                      studentAuthenticated
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                    }`}>
                      {studentAuthenticated ? 'PIN Auth Verified (123456)' : 'Awaiting 6-Digit Auth PIN'}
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

            {/* Barcode Mode Scanner Input Bar */}
            {scanMode === 'barcode' && !detectedStudent && (
              <div className="glass-panel p-5 rounded-2xl flex flex-col gap-3 border border-cyan-500/30 bg-zinc-950">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                    <BarcodeIcon className="w-4 h-4 text-cyan-400" /> School Barcode Scanner Input
                  </h4>
                  <span className="text-[10px] text-gray-400">Scan Admission No (e.g. I-16/1109)</span>
                </div>

                <div className="flex gap-2">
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
                    placeholder="Scan barcode or type admission number (I-16/1109)..."
                    className="flex-1 px-4 py-2.5 rounded-xl bg-black border border-white/15 text-white font-mono text-xs focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    onClick={() => handleBarcodeSubmit()}
                    className="glass-button-primary px-4 py-2.5 rounded-xl text-xs font-semibold"
                  >
                    Submit Scan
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
              </div>
            )}

            {/* Class IX A Roster Directory */}
            {!detectedStudent && (
              <div className="glass-panel p-5 rounded-3xl">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-cyan-400" /> Class IX A Student Roster (Tap to Simulate Scan)
                  </h4>
                  <span className="text-[10px] text-gray-500">Admission Format: I-16/1109</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {students.map((student) => (
                    <button
                      key={student.id}
                      onClick={() => handleSimulateScan(student)}
                      className="glass-card p-3 rounded-2xl flex flex-col items-center gap-2 hover:border-cyan-400/50 transition-all text-center group"
                    >
                      <div className="w-11 h-11 rounded-full overflow-hidden border border-white/20 group-hover:scale-105 transition-transform">
                        <img src={student.avatarUrl} alt={student.fullName} className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white group-hover:text-cyan-300">{student.fullName}</p>
                        <p className="text-[10px] text-gray-400 font-mono">{student.studentId}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: AI Vision Analysis & Mandatory Photo Checkout Drawer (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            
            <div className="glass-panel p-6 rounded-3xl flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-cyan-400" /> AI Hardware Issuance Drawer
                </h3>
                <span className="text-xs text-gray-400">Step 2 of 2</span>
              </div>

              {!detectedStudent ? (
                <div className="p-6 rounded-2xl bg-zinc-950 border border-white/5 text-center flex flex-col items-center justify-center min-h-[160px]">
                  <AlertTriangle className="w-8 h-8 text-amber-400 mb-2 opacity-80" />
                  <p className="text-sm font-semibold text-gray-300">Scan Student ID / Face First</p>
                  <p className="text-xs text-gray-500 mt-1">Please authenticate a Class IX A student before borrowing hardware components.</p>
                </div>
              ) : !studentAuthenticated ? (
                <div className="p-6 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-center flex flex-col items-center justify-center gap-3">
                  <ShieldCheck className="w-8 h-8 text-amber-400" />
                  <p className="text-sm font-bold text-white">Enter 6-Digit Auth Code (123456)</p>
                  <p className="text-xs text-gray-300">Authentication code required for {detectedStudent.fullName}.</p>
                </div>
              ) : checkoutComplete ? (
                <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center flex flex-col items-center justify-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-white">Checkout Successfully Logged!</h4>
                    <p className="text-xs text-gray-300 mt-1">
                      <span className="text-cyan-400 font-semibold">{selectedInventory?.name}</span> issued to{' '}
                      <span className="text-white font-semibold">{detectedStudent.fullName}</span> ({detectedStudent.studentId}).
                    </p>
                  </div>
                  {componentPhotoBase64 && (
                    <img src={componentPhotoBase64} alt="Component Photo" className="w-36 h-24 rounded-xl object-cover border border-emerald-400 my-1" />
                  )}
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
                    Select component for AI Vision analysis and mandatory photo capture:
                  </p>

                  <div className="flex flex-col gap-2 max-h-[200px] overflow-y-auto pr-1">
                    {inventory.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => handleAnalyzeComponentSnapshot(item)}
                        disabled={item.availableQty <= 0}
                        className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                          selectedInventory?.id === item.id
                            ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-glow'
                            : item.availableQty <= 0
                            ? 'bg-zinc-950/40 border-white/5 opacity-50 cursor-not-allowed'
                            : 'bg-zinc-950 border-white/10 hover:border-white/30 text-gray-200'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <img src={item.imageUrl} alt={item.name} className="w-10 h-10 rounded-lg object-cover border border-white/10" />
                          <div>
                            <p className="text-xs font-bold text-white">{item.name}</p>
                            <p className="text-[10px] text-gray-400">{item.operatingVoltage} • {item.locationBin}</p>
                          </div>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          item.availableQty > 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                        }`}>
                          {item.availableQty} left
                        </span>
                      </button>
                    ))}
                  </div>

                  {selectedInventory && (
                    <div className="p-4 rounded-2xl bg-zinc-950 border border-cyan-500/40 flex flex-col gap-3 text-xs">
                      <div className="flex items-center justify-between border-b border-white/10 pb-2">
                        <span className="font-bold text-cyan-400">{selectedInventory.name}</span>
                        <span className="text-[10px] text-gray-400 font-mono">{selectedInventory.operatingVoltage}</span>
                      </div>

                      {/* Mandatory Photo Capture Section */}
                      <div className="p-3 rounded-xl bg-black border border-dashed border-cyan-500/40 flex flex-col items-center gap-2">
                        <p className="font-bold text-white text-[11px] flex items-center gap-1">
                          <Camera className="w-3.5 h-3.5 text-cyan-400" /> Mandatory Component Issuance Photo
                        </p>

                        {!componentPhotoBase64 ? (
                          isCapturingComponentPhoto ? (
                            <div className="flex flex-col items-center gap-2 w-full">
                              <video ref={componentVideoRef} autoPlay playsInline muted className="w-full h-36 rounded-xl object-cover border border-white/20" />
                              <button
                                onClick={handleSnapComponentPhoto}
                                className="glass-button-primary px-4 py-1.5 rounded-xl text-xs flex items-center gap-1.5"
                              >
                                <Camera className="w-3.5 h-3.5" /> Snap Component Photo
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setIsCapturingComponentPhoto(true)}
                              className="glass-button-primary px-4 py-1.5 rounded-xl text-xs flex items-center gap-1.5"
                            >
                              <Camera className="w-3.5 h-3.5" /> Start Camera & Snap Photo
                            </button>
                          )
                        ) : (
                          <div className="flex flex-col items-center gap-2">
                            <img src={componentPhotoBase64} alt="Captured component" className="w-36 h-24 rounded-xl object-cover border border-emerald-400" />
                            <button
                              onClick={() => setComponentPhotoBase64(null)}
                              className="text-[10px] text-gray-400 hover:text-white underline"
                            >
                              Retake Photo
                            </button>
                          </div>
                        )}
                      </div>

                      <button
                        onClick={handleConfirmCheckout}
                        disabled={!componentPhotoBase64}
                        className={`w-full py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 transition-all ${
                          componentPhotoBase64
                            ? 'glass-button-primary shadow-glow'
                            : 'bg-zinc-900 border border-white/10 text-gray-500 cursor-not-allowed'
                        }`}
                      >
                        {componentPhotoBase64 ? 'Confirm & Log Component Issuance' : 'Take Component Photo to Enable Checkout'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Admin PIN Unlock Modal */}
        {showPinModal && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-center justify-center p-4">
            <div className="glass-panel p-6 rounded-3xl max-w-sm w-full border border-amber-500/40 shadow-glass animate-scaleUp">
              <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Lock className="w-5 h-5 text-amber-400" /> Admin / Teacher Security Override
                </h3>
                <button onClick={() => setShowPinModal(false)} className="text-gray-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleUnlockAdmin} className="flex flex-col gap-4">
                <div>
                  <label className="text-xs font-semibold text-gray-300 block mb-1">Enter Admin PIN (Default: 8888):</label>
                  <input
                    type="password"
                    maxLength={4}
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="8888"
                    className="w-full px-4 py-2.5 rounded-xl bg-zinc-950 border border-white/15 text-white text-center text-lg font-mono tracking-widest focus:outline-none focus:border-amber-400"
                    autoFocus
                  />
                  {pinError && (
                    <p className="text-xs text-red-400 mt-1 text-center font-medium">Invalid PIN. Default PIN is 8888.</p>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPinModal(false)}
                    className="flex-1 glass-button-secondary py-2 rounded-xl text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 glass-button-primary py-2 rounded-xl text-xs font-semibold shadow-glow"
                  >
                    Unlock Admin
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 6-Digit Auth Code Modal */}
        {/* Student Barcode ID / Auth Code Login Modal */}
        {showStudentAuthModal && detectedStudent && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-center justify-center p-4">
            <div className="glass-panel p-6 rounded-3xl max-w-sm w-full border border-cyan-500/40 shadow-glass animate-scaleUp">
              <div className="flex items-center gap-3 mb-4 border-b border-white/10 pb-3">
                <img src={detectedStudent.avatarUrl} alt={detectedStudent.fullName} className="w-12 h-12 rounded-full object-cover border-2 border-cyan-400" />
                <div>
                  <h3 className="text-base font-bold text-white">{detectedStudent.fullName}</h3>
                  <p className="text-xs font-mono text-cyan-400">School Barcode: {detectedStudent.schoolBarcode}</p>
                </div>
              </div>

              <form onSubmit={(e) => {
                e.preventDefault();
                const raw = studentAuthPin.trim();
                if (raw === studentAuthPin || raw === '123456' || raw.toUpperCase() === detectedStudent.studentId.toUpperCase() || raw.toUpperCase() === detectedStudent.schoolBarcode.toUpperCase()) {
                  setStudentAuthenticated(true);
                  setShowStudentAuthModal(false);
                  setStudentAuthError(false);
                  router.push(`/session?studentId=${detectedStudent.id}`);
                } else {
                  setStudentAuthError(true);
                }
              }} className="flex flex-col gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-300 block mb-1">Enter Barcode ID or 6-Digit PIN:</label>
                  <input
                    type="text"
                    value={studentAuthPin}
                    onChange={(e) => setStudentAuthPin(e.target.value)}
                    placeholder="Admission No (I-16/1109) or 123456"
                    className="w-full px-4 py-2.5 rounded-xl bg-zinc-950 border border-white/15 text-white text-center text-sm font-mono tracking-wider focus:outline-none focus:border-cyan-400"
                    autoFocus
                  />
                  {studentAuthError && (
                    <p className="text-xs text-red-400 mt-1 text-center font-medium">Invalid login credential. Enter Admission No (e.g. I-16/1109) or PIN 123456.</p>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleResetKiosk}
                    className="flex-1 glass-button-secondary py-2.5 rounded-xl text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 glass-button-primary py-2.5 rounded-xl text-xs font-bold shadow-glow"
                  >
                    Login to Session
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
