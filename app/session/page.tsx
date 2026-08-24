'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { mockStore } from '@/lib/supabase';
import { StudentRecord, InventoryItem, CheckoutLogRecord } from '@/lib/seed-data';
import { 
  UserCheck, 
  Camera, 
  RefreshCw, 
  Clock, 
  Cpu, 
  LogOut, 
  CheckCircle2, 
  Sparkles, 
  AlertTriangle, 
  ShieldCheck, 
  Zap, 
  FileText, 
  ArrowRight,
  ChevronRight,
  PackageSearch
} from 'lucide-react';

function SessionContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const studentIdParam = searchParams.get('studentId') || 'stu-ixa-001';

  const [student, setStudent] = useState<StudentRecord | null>(null);
  const [activeTab, setActiveTab] = useState<'BORROW' | 'RETURN' | 'LOANS' | 'SPECS'>('BORROW');

  // Inventory & Checkouts
  const [inventoryList, setInventoryList] = useState<InventoryItem[]>([]);
  const [checkoutLogs, setCheckoutLogs] = useState<CheckoutLogRecord[]>([]);

  // Borrow Flow
  const [selectedBorrowItem, setSelectedBorrowItem] = useState<InventoryItem | null>(null);
  const [borrowPhotoBase64, setBorrowPhotoBase64] = useState<string | null>(null);
  const [isCapturingBorrowPhoto, setIsCapturingBorrowPhoto] = useState(false);
  const [borrowSuccess, setBorrowSuccess] = useState(false);

  // Return Flow
  const [selectedReturnCheckout, setSelectedReturnCheckout] = useState<CheckoutLogRecord | null>(null);
  const [returnPhotoBase64, setReturnPhotoBase64] = useState<string | null>(null);
  const [isCapturingReturnPhoto, setIsCapturingReturnPhoto] = useState(false);
  const [returnSuccess, setReturnSuccess] = useState(false);

  // Video Refs
  const borrowVideoRef = useRef<HTMLVideoElement | null>(null);
  const returnVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    refreshSession();
  }, [studentIdParam]);

  const refreshSession = () => {
    const students = mockStore.getStudents();
    const found = students.find(s => s.id === studentIdParam || s.studentId === studentIdParam) || students[0];
    setStudent(found);
    setInventoryList([...mockStore.getInventory()]);
    setCheckoutLogs([...mockStore.getCheckouts()]);
  };

  // Camera stream for Borrow photo
  useEffect(() => {
    let stream: MediaStream | null = null;
    if (isCapturingBorrowPhoto) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        .then((s) => {
          stream = s;
          if (borrowVideoRef.current) borrowVideoRef.current.srcObject = s;
        })
        .catch((err) => console.warn('Borrow video stream error:', err));
    }
    return () => {
      if (stream) stream.getTracks().forEach(t => t.stop());
    };
  }, [isCapturingBorrowPhoto]);

  // Camera stream for Return photo
  useEffect(() => {
    let stream: MediaStream | null = null;
    if (isCapturingReturnPhoto) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        .then((s) => {
          stream = s;
          if (returnVideoRef.current) returnVideoRef.current.srcObject = s;
        })
        .catch((err) => console.warn('Return video stream error:', err));
    }
    return () => {
      if (stream) stream.getTracks().forEach(t => t.stop());
    };
  }, [isCapturingReturnPhoto]);

  const handleSnapBorrowPhoto = () => {
    if (borrowVideoRef.current) {
      const video = borrowVideoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setBorrowPhotoBase64(dataUrl);
        setIsCapturingBorrowPhoto(false);
      }
    }
  };

  const handleSnapReturnPhoto = () => {
    if (returnVideoRef.current) {
      const video = returnVideoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setReturnPhotoBase64(dataUrl);
        setIsCapturingReturnPhoto(false);
      }
    }
  };

  const handleExecuteBorrow = () => {
    if (!student || !selectedBorrowItem) return;

    mockStore.processCheckoutWithPhoto(
      student.id,
      selectedBorrowItem.id,
      borrowPhotoBase64 || selectedBorrowItem.imageUrl
    );
    refreshSession();
    setBorrowSuccess(true);
  };

  const handleExecuteReturn = () => {
    if (!selectedReturnCheckout) return;

    mockStore.processReturn(
      selectedReturnCheckout.id,
      returnPhotoBase64 || selectedReturnCheckout.snapshotUrl
    );
    refreshSession();
    setReturnSuccess(true);
  };

  if (!student) return null;

  const myActiveLoans = checkoutLogs.filter(c => c.studentId === student.id && c.actionType === 'CHECKOUT');
  const myAllLogs = checkoutLogs.filter(c => c.studentId === student.id);

  return (
    <div className="min-h-screen bg-black text-gray-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        
        {/* Authenticated Student Banner */}
        <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-cyan-500/40 bg-gradient-to-r from-zinc-950 via-black to-zinc-900 shadow-glass flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="relative">
              <img src={student.avatarUrl} alt={student.fullName} className="w-20 h-20 rounded-2xl object-cover border-2 border-cyan-400 shadow-glow" />
              <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-black flex items-center justify-center text-[10px] text-black font-bold">
                ✓
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-extrabold text-white tracking-tight">{student.fullName}</h1>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-semibold border border-emerald-500/30 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Authenticated Session
                </span>
              </div>
              <p className="text-xs font-mono text-cyan-400 mt-1">
                Admission No: {student.studentId} • {student.className} • Auth Code Verified (123456)
              </p>
              <p className="text-[11px] text-gray-400 mt-1 flex items-center gap-2">
                <span>School Barcode: <strong className="text-gray-200">{student.schoolBarcode}</strong></span>
                <span>•</span>
                <span>Active Loans: <strong className="text-cyan-300">{myActiveLoans.length} Items</strong></span>
              </p>
            </div>
          </div>

          <button
            onClick={() => router.push('/scan')}
            className="px-4 py-2.5 rounded-2xl bg-zinc-900 border border-white/15 text-gray-300 hover:text-white text-xs font-semibold flex items-center gap-2 transition-all hover:bg-white/10"
          >
            <LogOut className="w-4 h-4 text-red-400" /> End Student Session
          </button>
        </div>

        {/* Tab Navigation Menu */}
        <div className="flex items-center gap-2 border-b border-white/10 pb-2 overflow-x-auto">
          {[
            { id: 'BORROW', label: '1. Borrow Hardware (Photo)', icon: Camera },
            { id: 'RETURN', label: `2. Return Hardware (${myActiveLoans.length})`, icon: RefreshCw },
            { id: 'LOANS', label: `3. My Loan History (${myAllLogs.length})`, icon: Clock },
            { id: 'SPECS', label: '4. AI Component Specs', icon: Cpu },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  setBorrowSuccess(false);
                  setReturnSuccess(false);
                  setSelectedBorrowItem(null);
                  setSelectedReturnCheckout(null);
                }}
                className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-cyan-500 text-black shadow-glow'
                    : 'bg-zinc-900/60 border border-white/10 text-gray-400 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" /> {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Borrow Hardware with Mandatory Photo Capture */}
        {activeTab === 'BORROW' && (
          <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-white/10 flex flex-col gap-6 animate-fadeIn">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Camera className="w-5 h-5 text-cyan-400" /> Borrow STEM Hardware Component
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Select component and take mandatory live snapshot photo before checkout.
                </p>
              </div>
              <span className="text-xs font-mono text-cyan-400 bg-zinc-900 px-3 py-1 rounded-full border border-white/10">
                Borrower: {student.fullName}
              </span>
            </div>

            {borrowSuccess ? (
              <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center flex flex-col items-center gap-3 animate-scaleUp">
                <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                <h3 className="text-lg font-bold text-white">Component Successfully Issued!</h3>
                <p className="text-xs text-gray-300">
                  <span className="text-cyan-400 font-semibold">{selectedBorrowItem?.name}</span> checked out to {student.fullName} with verified component photo.
                </p>
                {borrowPhotoBase64 && (
                  <img src={borrowPhotoBase64} alt="Captured component" className="w-40 h-28 rounded-xl object-cover border border-emerald-400 my-2" />
                )}
                <button
                  onClick={() => {
                    setBorrowSuccess(false);
                    setSelectedBorrowItem(null);
                    setBorrowPhotoBase64(null);
                  }}
                  className="glass-button-primary px-6 py-2.5 rounded-xl text-xs font-semibold"
                >
                  Borrow Another Component
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Inventory List (6 cols) */}
                <div className="lg:col-span-6 flex flex-col gap-3">
                  <label className="text-xs font-semibold text-gray-300">Select Available Component:</label>
                  <div className="flex flex-col gap-2 max-h-96 overflow-y-auto pr-1">
                    {inventoryList.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => {
                          setSelectedBorrowItem(item);
                          setBorrowPhotoBase64(null);
                          setIsCapturingBorrowPhoto(false);
                        }}
                        disabled={item.availableQty <= 0}
                        className={`p-3.5 rounded-2xl border text-left flex items-center justify-between transition-all ${
                          selectedBorrowItem?.id === item.id
                            ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-glow'
                            : item.availableQty <= 0
                            ? 'bg-zinc-950/40 border-white/5 opacity-50 cursor-not-allowed'
                            : 'bg-zinc-950 border-white/10 hover:border-white/20 text-gray-200'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <img src={item.imageUrl} alt={item.name} className="w-12 h-12 rounded-xl object-cover border border-white/10" />
                          <div>
                            <p className="font-bold text-white text-xs">{item.name}</p>
                            <p className="text-[10px] text-cyan-400 font-mono">{item.sku} • {item.operatingVoltage}</p>
                          </div>
                        </div>
                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                          item.availableQty > 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                        }`}>
                          {item.availableQty} available
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Photo Capture Section (6 cols) */}
                <div className="lg:col-span-6 flex flex-col gap-4">
                  {selectedBorrowItem ? (
                    <div className="p-5 rounded-2xl bg-zinc-950 border border-cyan-500/40 flex flex-col gap-4">
                      <div className="flex items-center justify-between border-b border-white/10 pb-3">
                        <div>
                          <h4 className="font-bold text-white text-sm">{selectedBorrowItem.name}</h4>
                          <p className="text-xs text-cyan-400 font-mono">{selectedBorrowItem.operatingVoltage} • Bin: {selectedBorrowItem.locationBin}</p>
                        </div>
                      </div>

                      <div className="p-4 rounded-xl bg-black border border-dashed border-cyan-500/40 flex flex-col items-center justify-center gap-3 text-center">
                        <p className="font-bold text-white text-xs flex items-center gap-1.5">
                          <Camera className="w-4 h-4 text-cyan-400" /> Mandatory Component Photo Capture
                        </p>

                        {!borrowPhotoBase64 ? (
                          isCapturingBorrowPhoto ? (
                            <div className="flex flex-col items-center gap-3 w-full">
                              <video ref={borrowVideoRef} autoPlay playsInline muted className="w-full h-48 rounded-xl object-cover border border-white/20" />
                              <button
                                onClick={handleSnapBorrowPhoto}
                                className="glass-button-primary px-5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2"
                              >
                                <Camera className="w-4 h-4" /> Snap Component Photo
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setIsCapturingBorrowPhoto(true)}
                              className="glass-button-primary px-5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-glow"
                            >
                              <Camera className="w-4 h-4" /> Open Camera & Snap Photo
                            </button>
                          )
                        ) : (
                          <div className="flex flex-col items-center gap-3">
                            <img src={borrowPhotoBase64} alt="Captured component" className="w-48 h-36 rounded-xl object-cover border border-emerald-400" />
                            <button
                              onClick={() => setBorrowPhotoBase64(null)}
                              className="text-xs text-gray-400 hover:text-white underline"
                            >
                              Retake Photo
                            </button>
                          </div>
                        )}
                      </div>

                      <button
                        onClick={handleExecuteBorrow}
                        disabled={!borrowPhotoBase64}
                        className={`w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                          borrowPhotoBase64
                            ? 'glass-button-primary shadow-glow'
                            : 'bg-zinc-900 border border-white/10 text-gray-500 cursor-not-allowed'
                        }`}
                      >
                        {borrowPhotoBase64 ? 'Confirm & Log Component Issuance' : 'Take Component Photo to Enable Checkout'}
                      </button>
                    </div>
                  ) : (
                    <div className="p-8 rounded-2xl bg-zinc-950/60 border border-white/10 text-center flex flex-col items-center justify-center min-h-[220px]">
                      <PackageSearch className="w-10 h-10 text-gray-600 mb-2" />
                      <p className="text-sm font-semibold text-gray-400">Select a component on the left to begin borrowing</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Return Hardware with Mandatory Photo Capture */}
        {activeTab === 'RETURN' && (
          <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-white/10 flex flex-col gap-6 animate-fadeIn">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <RefreshCw className="w-5 h-5 text-emerald-400" /> Return Hardware Component
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Select active loan and snap mandatory component return photo to verify condition.
                </p>
              </div>
            </div>

            {returnSuccess ? (
              <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center flex flex-col items-center gap-3 animate-scaleUp">
                <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                <h3 className="text-lg font-bold text-white">Return Verified & Logged!</h3>
                <p className="text-xs text-gray-300">
                  <span className="text-emerald-400 font-semibold">{selectedReturnCheckout?.itemName}</span> returned by {student.fullName} with verified return photo.
                </p>
                {returnPhotoBase64 && (
                  <img src={returnPhotoBase64} alt="Return photo" className="w-40 h-28 rounded-xl object-cover border border-emerald-400 my-2" />
                )}
                <button
                  onClick={() => {
                    setReturnSuccess(false);
                    setSelectedReturnCheckout(null);
                    setReturnPhotoBase64(null);
                  }}
                  className="glass-button-primary px-6 py-2.5 rounded-xl text-xs font-semibold"
                >
                  Return Another Item
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Active Loans List (6 cols) */}
                <div className="lg:col-span-6 flex flex-col gap-3">
                  <label className="text-xs font-semibold text-gray-300">Select Active Loan to Return:</label>
                  {myActiveLoans.length === 0 ? (
                    <div className="p-6 rounded-2xl bg-zinc-950 border border-white/10 text-center text-xs text-gray-400">
                      No active borrowed components logged for {student.fullName}.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {myActiveLoans.map((log) => (
                        <button
                          key={log.id}
                          onClick={() => {
                            setSelectedReturnCheckout(log);
                            setReturnPhotoBase64(null);
                            setIsCapturingReturnPhoto(false);
                          }}
                          className={`p-3.5 rounded-2xl border text-left flex items-center justify-between transition-all ${
                            selectedReturnCheckout?.id === log.id
                              ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-glow'
                              : 'bg-zinc-950 border-white/10 hover:border-white/20 text-gray-300'
                          }`}
                        >
                          <div>
                            <p className="font-bold text-white text-xs">{log.itemName}</p>
                            <p className="text-[10px] text-gray-400">Issued: {new Date(log.timestamp).toLocaleDateString()} • Due: {new Date(log.dueDate).toLocaleDateString()}</p>
                          </div>
                          <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 font-bold">
                            Select to Return
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Return Photo Capture (6 cols) */}
                <div className="lg:col-span-6 flex flex-col gap-4">
                  {selectedReturnCheckout ? (
                    <div className="p-5 rounded-2xl bg-zinc-950 border border-emerald-500/40 flex flex-col gap-4">
                      <div className="border-b border-white/10 pb-3">
                        <h4 className="font-bold text-white text-sm">{selectedReturnCheckout.itemName}</h4>
                        <p className="text-xs text-emerald-400">Borrower: {selectedReturnCheckout.studentName}</p>
                      </div>

                      <div className="p-4 rounded-xl bg-black border border-dashed border-emerald-500/40 flex flex-col items-center justify-center gap-3 text-center">
                        <p className="font-bold text-white text-xs flex items-center gap-1.5">
                          <Camera className="w-4 h-4 text-emerald-400" /> Mandatory Return Component Photo
                        </p>

                        {!returnPhotoBase64 ? (
                          isCapturingReturnPhoto ? (
                            <div className="flex flex-col items-center gap-3 w-full">
                              <video ref={returnVideoRef} autoPlay playsInline muted className="w-full h-48 rounded-xl object-cover border border-white/20" />
                              <button
                                onClick={handleSnapReturnPhoto}
                                className="glass-button-primary px-5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2"
                              >
                                <Camera className="w-4 h-4" /> Snap Return Photo
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setIsCapturingReturnPhoto(true)}
                              className="glass-button-primary px-5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-glow"
                            >
                              <Camera className="w-4 h-4" /> Open Camera & Snap Return Photo
                            </button>
                          )
                        ) : (
                          <div className="flex flex-col items-center gap-3">
                            <img src={returnPhotoBase64} alt="Captured return" className="w-48 h-36 rounded-xl object-cover border border-emerald-400" />
                            <button
                              onClick={() => setReturnPhotoBase64(null)}
                              className="text-xs text-gray-400 hover:text-white underline"
                            >
                              Retake Photo
                            </button>
                          </div>
                        )}
                      </div>

                      <button
                        onClick={handleExecuteReturn}
                        disabled={!returnPhotoBase64}
                        className={`w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                          returnPhotoBase64
                            ? 'glass-button-primary shadow-glow'
                            : 'bg-zinc-900 border border-white/10 text-gray-500 cursor-not-allowed'
                        }`}
                      >
                        {returnPhotoBase64 ? 'Confirm & Log Component Return' : 'Take Return Photo to Enable Return'}
                      </button>
                    </div>
                  ) : (
                    <div className="p-8 rounded-2xl bg-zinc-950/60 border border-white/10 text-center flex flex-col items-center justify-center min-h-[220px]">
                      <RefreshCw className="w-10 h-10 text-gray-600 mb-2" />
                      <p className="text-sm font-semibold text-gray-400">Select an active loan on the left to process return</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Loan History */}
        {activeTab === 'LOANS' && (
          <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-white/10 flex flex-col gap-6 animate-fadeIn">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-violet-400" /> Personal Loan Audit Trail for {student.fullName}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myAllLogs.map((log) => (
                <div key={log.id} className="p-4 rounded-2xl bg-zinc-950 border border-white/10 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {(log.returnPhoto || log.componentPhoto || log.snapshotUrl) && (
                      <img src={log.returnPhoto || log.componentPhoto || log.snapshotUrl} alt={log.itemName} className="w-14 h-14 rounded-xl object-cover border border-white/15" />
                    )}
                    <div>
                      <p className="font-bold text-white text-sm">{log.itemName}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">{new Date(log.timestamp).toLocaleString()}</p>
                      <p className="text-[10px] text-cyan-400 mt-0.5">{log.conditionStatus}</p>
                    </div>
                  </div>

                  <span className={`text-[10px] uppercase font-bold px-2.5 py-1 rounded-full ${
                    log.actionType === 'CHECKOUT' ? 'bg-cyan-500/20 text-cyan-400' : 'bg-emerald-500/20 text-emerald-400'
                  }`}>
                    {log.actionType}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: AI Component Specs */}
        {activeTab === 'SPECS' && (
          <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-white/10 flex flex-col gap-6 animate-fadeIn">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Cpu className="w-5 h-5 text-cyan-400" /> AI Multimodal Hardware Catalog & Pinout Inspector
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {inventoryList.map((item) => (
                <div key={item.id} className="p-4 rounded-2xl bg-zinc-950 border border-white/10 flex flex-col justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img src={item.imageUrl} alt={item.name} className="w-12 h-12 rounded-xl object-cover border border-white/10" />
                    <div>
                      <h4 className="font-bold text-white text-xs">{item.name}</h4>
                      <p className="text-[10px] font-mono text-cyan-400">{item.sku} • {item.operatingVoltage}</p>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-black border border-white/5 text-[11px] text-gray-300">
                    <p className="font-semibold text-gray-200">Pinout Summary:</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">{item.pinoutSummary}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </main>
    </div>
  );
}

export default function SessionPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <p className="text-xs font-mono text-cyan-400 animate-pulse">Loading Authenticated Session...</p>
      </div>
    }>
      <SessionContent />
    </Suspense>
  );
}
