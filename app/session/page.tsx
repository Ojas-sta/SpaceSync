'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import ReturnAuditCard from '@/components/ReturnAuditCard';
import { mockStore, BatchCheckoutItemRequest } from '@/lib/supabase';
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
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  PackageCheck
} from 'lucide-react';

interface BasketItem {
  item: InventoryItem;
  qty: number;
}

function SessionContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const studentIdParam = searchParams.get('studentId') || 'stu-ixa-001';

  const [student, setStudent] = useState<StudentRecord | null>(null);
  const [activeTab, setActiveTab] = useState<'BORROW' | 'RETURN' | 'LOANS' | 'SPECS'>('BORROW');

  // Inventory & Checkouts
  const [inventoryList, setInventoryList] = useState<InventoryItem[]>([]);
  const [checkoutLogs, setCheckoutLogs] = useState<CheckoutLogRecord[]>([]);

  // Multi-Component Borrow Basket State
  const [borrowBasket, setBorrowBasket] = useState<BasketItem[]>([]);
  const [batchPhotoBase64, setBatchPhotoBase64] = useState<string | null>(null);
  const [isCapturingBatchPhoto, setIsCapturingBatchPhoto] = useState(false);
  const [borrowSuccessCount, setBorrowSuccessCount] = useState<number | null>(null);

  // Return Flow
  const [selectedReturnCheckout, setSelectedReturnCheckout] = useState<CheckoutLogRecord | null>(null);
  const [returnPhotoBase64, setReturnPhotoBase64] = useState<string | null>(null);
  const [isCapturingReturnPhoto, setIsCapturingReturnPhoto] = useState(false);
  const [returnSuccess, setReturnSuccess] = useState(false);

  // Video Refs
  const borrowVideoRef = useRef<HTMLVideoElement | null>(null);
  const returnVideoRef = useRef<HTMLVideoElement | null>(null);

  // Multi-Angle Facial Recognition Enrollment State
  const [showFaceEnrollModal, setShowFaceEnrollModal] = useState(false);
  const [faceAngleStep, setFaceAngleStep] = useState<1 | 2 | 3>(1);
  const [capturedFacePhotos, setCapturedFacePhotos] = useState<string[]>([]);
  const [isCapturingFace, setIsCapturingFace] = useState(false);
  const faceVideoRef = useRef<HTMLVideoElement | null>(null);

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

  // Camera stream for Facial Recognition Enrollment
  useEffect(() => {
    let stream: MediaStream | null = null;
    if (isCapturingFace) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })
        .then((s) => {
          stream = s;
          if (faceVideoRef.current) faceVideoRef.current.srcObject = s;
        })
        .catch((err) => console.warn('Face video stream error:', err));
    }
    return () => {
      if (stream) stream.getTracks().forEach(t => t.stop());
    };
  }, [isCapturingFace]);

  const handleSnapFaceAnglePhoto = () => {
    if (faceVideoRef.current) {
      const video = faceVideoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        
        const newPhotos = [...capturedFacePhotos, dataUrl];
        setCapturedFacePhotos(newPhotos);

        if (faceAngleStep < 3) {
          setFaceAngleStep((prev) => (prev + 1) as 1 | 2 | 3);
        } else {
          // Finished capturing 3 facial angles! Update profile & facial data
          if (student) {
            mockStore.updateStudentFacialData(student.id, newPhotos[0], newPhotos);
            refreshSession();
          }
          setIsCapturingFace(false);
        }
      }
    }
  };

  // Camera stream for Borrow batch photo
  useEffect(() => {
    let stream: MediaStream | null = null;
    if (isCapturingBatchPhoto) {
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
  }, [isCapturingBatchPhoto]);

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

  const handleSnapBatchPhoto = () => {
    if (borrowVideoRef.current) {
      const video = borrowVideoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setBatchPhotoBase64(dataUrl);
        setIsCapturingBatchPhoto(false);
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

  // Add Item to Multi-Component Basket
  const handleAddToBasket = (item: InventoryItem) => {
    setBorrowBasket((prev) => {
      const existing = prev.find(b => b.item.id === item.id);
      if (existing) {
        if (existing.qty >= item.availableQty) return prev;
        return prev.map(b => b.item.id === item.id ? { ...b, qty: b.qty + 1 } : b);
      }
      return [...prev, { item, qty: 1 }];
    });
  };

  const handleUpdateBasketQty = (itemId: string, delta: number) => {
    setBorrowBasket((prev) => {
      return prev
        .map(b => {
          if (b.item.id === itemId) {
            const newQty = b.qty + delta;
            if (newQty <= 0) return null;
            if (newQty > b.item.availableQty) return b;
            return { ...b, qty: newQty };
          }
          return b;
        })
        .filter(Boolean) as BasketItem[];
    });
  };

  const handleRemoveFromBasket = (itemId: string) => {
    setBorrowBasket(prev => prev.filter(b => b.item.id !== itemId));
  };

  // Process Multi-Component Batch Issuance with Captured Batch Photo
  const handleExecuteBatchBorrow = () => {
    if (!student || borrowBasket.length === 0) return;

    const requests: BatchCheckoutItemRequest[] = borrowBasket.map(b => ({
      inventoryId: b.item.id,
      qty: b.qty,
      photoBase64: batchPhotoBase64 || b.item.imageUrl,
    }));

    const results = mockStore.processBatchCheckoutWithPhotos(student.id, requests);
    refreshSession();
    setBorrowSuccessCount(results.length);
    setBorrowBasket([]);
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
  const totalBasketQty = borrowBasket.reduce((sum, b) => sum + b.qty, 0);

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

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setShowFaceEnrollModal(true);
                setFaceAngleStep(1);
                setCapturedFacePhotos([]);
                setIsCapturingFace(false);
              }}
              className="px-4 py-2.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 hover:text-white text-xs font-semibold flex items-center gap-2 transition-all hover:bg-cyan-500/20"
            >
              <Camera className="w-4 h-4 text-cyan-400" /> Update Facial Recognition Photos ({student.facePhotos?.length || 1} Angles)
            </button>

            <button
              onClick={() => router.push('/scan')}
              className="px-4 py-2.5 rounded-2xl bg-zinc-900 border border-white/15 text-gray-300 hover:text-white text-xs font-semibold flex items-center gap-2 transition-all hover:bg-white/10"
            >
              <LogOut className="w-4 h-4 text-red-400" /> End Session
            </button>
          </div>
        </div>

        {/* Tab Navigation Menu */}
        <div className="flex items-center gap-2 border-b border-white/10 pb-2 overflow-x-auto">
          {[
            { id: 'BORROW', label: `1. Multi-Component Borrow (${totalBasketQty})`, icon: ShoppingBag },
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
                  setBorrowSuccessCount(null);
                  setReturnSuccess(false);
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

        {/* Tab 1: Multi-Component Borrow Basket Workflow */}
        {activeTab === 'BORROW' && (
          <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-white/10 flex flex-col gap-6 animate-fadeIn">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-cyan-400" /> Multi-Component Issuance Session
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Select multiple hardware components into your session basket and snap a verified batch photo.
                </p>
              </div>
              <span className="text-xs font-mono text-cyan-400 bg-zinc-900 px-3 py-1 rounded-full border border-white/10">
                Basket Items: {totalBasketQty} Total Units
              </span>
            </div>

            {borrowSuccessCount !== null ? (
              <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center flex flex-col items-center gap-3 animate-scaleUp">
                <CheckCircle2 className="w-12 h-12 text-emerald-400" />
                <h3 className="text-xl font-bold text-white">Batch Checkout Successful!</h3>
                <p className="text-xs text-gray-300">
                  <span className="text-cyan-400 font-semibold">{borrowSuccessCount} Hardware Units</span> issued to {student.fullName} ({student.studentId}) with verified photo logging.
                </p>
                {batchPhotoBase64 && (
                  <img src={batchPhotoBase64} alt="Captured component batch" className="w-44 h-32 rounded-xl object-cover border border-emerald-400 my-2" />
                )}
                <button
                  onClick={() => {
                    setBorrowSuccessCount(null);
                    setBatchPhotoBase64(null);
                  }}
                  className="glass-button-primary px-6 py-2.5 rounded-xl text-xs font-semibold"
                >
                  Borrow More Components
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Available Hardware Catalog (7 cols) */}
                <div className="lg:col-span-7 flex flex-col gap-3">
                  <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">
                    Select Components to Add to Session Basket:
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto pr-1">
                    {inventoryList.map((item) => {
                      const inBasket = borrowBasket.find(b => b.item.id === item.id);
                      const isOut = item.availableQty <= 0;

                      return (
                        <div
                          key={item.id}
                          className={`p-3.5 rounded-2xl border flex flex-col justify-between gap-3 transition-all ${
                            inBasket
                              ? 'bg-cyan-500/15 border-cyan-400 text-white'
                              : isOut
                              ? 'bg-zinc-950/40 border-white/5 opacity-50'
                              : 'bg-zinc-950 border-white/10 hover:border-white/20'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <img src={item.imageUrl} alt={item.name} className="w-11 h-11 rounded-xl object-cover border border-white/10" />
                            <div>
                              <p className="font-bold text-white text-xs">{item.name}</p>
                              <p className="text-[10px] text-cyan-400 font-mono">{item.sku} • {item.operatingVoltage}</p>
                              <p className="text-[10px] text-gray-400">{item.availableQty} available</p>
                            </div>
                          </div>

                          <button
                            onClick={() => handleAddToBasket(item)}
                            disabled={isOut}
                            className={`w-full py-1.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                              inBasket
                                ? 'bg-cyan-500 text-black shadow-glow'
                                : isOut
                                ? 'bg-zinc-900 text-gray-600 cursor-not-allowed'
                                : 'glass-button-secondary text-gray-200 hover:text-white'
                            }`}
                          >
                            <Plus className="w-3.5 h-3.5" /> {inBasket ? `Add More (${inBasket.qty} in basket)` : 'Add to Session Basket'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Session Basket & Mandatory Batch Photo Drawer (5 cols) */}
                <div className="lg:col-span-5 flex flex-col gap-4">
                  <div className="p-5 rounded-2xl bg-zinc-950 border border-cyan-500/40 flex flex-col gap-4">
                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                      <h4 className="font-bold text-white text-sm flex items-center gap-2">
                        <ShoppingBag className="w-4 h-4 text-cyan-400" /> Session Issuance Basket ({totalBasketQty})
                      </h4>
                      {borrowBasket.length > 0 && (
                        <button
                          onClick={() => setBorrowBasket([])}
                          className="text-[10px] text-red-400 hover:underline"
                        >
                          Clear Basket
                        </button>
                      )}
                    </div>

                    {borrowBasket.length === 0 ? (
                      <div className="p-6 rounded-xl bg-black border border-dashed border-white/10 text-center text-xs text-gray-400">
                        Basket is empty. Tap component cards on the left to add items to your session.
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
                        {borrowBasket.map((b) => (
                          <div key={b.item.id} className="p-2.5 rounded-xl bg-zinc-900 border border-white/10 flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              <img src={b.item.imageUrl} alt={b.item.name} className="w-8 h-8 rounded-lg object-cover" />
                              <div>
                                <p className="font-bold text-white text-xs">{b.item.name}</p>
                                <p className="text-[10px] text-cyan-400 font-mono">{b.item.sku}</p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <div className="flex items-center bg-black rounded-lg border border-white/10 px-1">
                                <button
                                  onClick={() => handleUpdateBasketQty(b.item.id, -1)}
                                  className="p-1 text-gray-400 hover:text-white"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="px-2 font-mono font-bold text-white text-xs">{b.qty}</span>
                                <button
                                  onClick={() => handleUpdateBasketQty(b.item.id, +1)}
                                  className="p-1 text-gray-400 hover:text-white"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>

                              <button
                                onClick={() => handleRemoveFromBasket(b.item.id)}
                                className="p-1 text-red-400 hover:text-red-300"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Mandatory Batch Photo Capture */}
                    {borrowBasket.length > 0 && (
                      <div className="p-4 rounded-xl bg-black border border-dashed border-cyan-500/40 flex flex-col items-center justify-center gap-3 text-center">
                        <p className="font-bold text-white text-xs flex items-center gap-1.5">
                          <Camera className="w-4 h-4 text-cyan-400" /> Mandatory Photo Verification for Basket ({totalBasketQty} Units)
                        </p>

                        {!batchPhotoBase64 ? (
                          isCapturingBatchPhoto ? (
                            <div className="flex flex-col items-center gap-3 w-full">
                              <video ref={borrowVideoRef} autoPlay playsInline muted className="w-full h-44 rounded-xl object-cover border border-white/20" />
                              <button
                                onClick={handleSnapBatchPhoto}
                                className="glass-button-primary px-4 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2"
                              >
                                <Camera className="w-4 h-4" /> Snap Batch Photo
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setIsCapturingBatchPhoto(true)}
                              className="glass-button-primary px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-glow"
                            >
                              <Camera className="w-4 h-4" /> Snap Photo of Selected Hardware Items
                            </button>
                          )
                        ) : (
                          <div className="flex flex-col items-center gap-2">
                            <img src={batchPhotoBase64} alt="Captured batch" className="w-40 h-28 rounded-xl object-cover border border-emerald-400" />
                            <button
                              onClick={() => setBatchPhotoBase64(null)}
                              className="text-[10px] text-gray-400 hover:text-white underline"
                            >
                              Retake Photo
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    <button
                      onClick={handleExecuteBatchBorrow}
                      disabled={borrowBasket.length === 0 || !batchPhotoBase64}
                      className={`w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                        borrowBasket.length > 0 && batchPhotoBase64
                          ? 'glass-button-primary shadow-glow'
                          : 'bg-zinc-900 border border-white/10 text-gray-500 cursor-not-allowed'
                      }`}
                    >
                      {borrowBasket.length === 0
                        ? 'Add Items to Basket First'
                        : !batchPhotoBase64
                        ? 'Take Hardware Photo to Enable Checkout'
                        : `Confirm & Issue All ${totalBasketQty} Components`}
                    </button>
                  </div>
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

        {/* Tab 3: Loan History & Dual Photo Return Audit Logs */}
        {activeTab === 'LOANS' && (
          <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-white/10 flex flex-col gap-6 animate-fadeIn">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-violet-400" /> Personal Loan & Return Photo Audit Ledger
              </h2>
              <p className="text-xs text-gray-400 mt-1">
                Inspect side-by-side issue vs return snapshots, timestamps, borrower identity, and return verification notes.
              </p>
            </div>

            <div className="flex flex-col gap-6">
              {myAllLogs.map((log) => (
                <ReturnAuditCard key={log.id} log={log} />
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

        {/* Multi-Angle Facial Recognition Enrollment Modal */}
        {showFaceEnrollModal && (
          <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-2xl flex items-center justify-center p-4">
            <div className="glass-panel p-6 sm:p-8 rounded-3xl max-w-lg w-full border border-cyan-500/40 shadow-glass animate-scaleUp">
              <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Camera className="w-5 h-5 text-cyan-400" /> Multi-Angle Facial Landmark Enrollment
                  </h3>
                  <p className="text-xs text-cyan-400 font-mono mt-0.5">{student.fullName} ({student.studentId})</p>
                </div>
                <button
                  onClick={() => {
                    setShowFaceEnrollModal(false);
                    setIsCapturingFace(false);
                  }}
                  className="text-gray-400 hover:text-white"
                >
                  ✕
                </button>
              </div>

              <div className="flex flex-col gap-4 text-xs">
                {/* 3 Step Angle Indicators */}
                <div className="grid grid-cols-3 gap-2">
                  <div className={`p-2.5 rounded-xl border text-center transition-all ${
                    faceAngleStep === 1 ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-glow' : capturedFacePhotos[0] ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-zinc-950 border-white/10 text-gray-500'
                  }`}>
                    <p className="font-bold text-[11px]">Angle 1</p>
                    <p className="text-[9px]">Front View</p>
                  </div>
                  <div className={`p-2.5 rounded-xl border text-center transition-all ${
                    faceAngleStep === 2 ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-glow' : capturedFacePhotos[1] ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-zinc-950 border-white/10 text-gray-500'
                  }`}>
                    <p className="font-bold text-[11px]">Angle 2</p>
                    <p className="text-[9px]">Left Profile</p>
                  </div>
                  <div className={`p-2.5 rounded-xl border text-center transition-all ${
                    faceAngleStep === 3 ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-glow' : capturedFacePhotos[2] ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-zinc-950 border-white/10 text-gray-500'
                  }`}>
                    <p className="font-bold text-[11px]">Angle 3</p>
                    <p className="text-[9px]">Right Profile</p>
                  </div>
                </div>

                {/* Camera View / Photo Capture Display */}
                <div className="p-4 rounded-2xl bg-black border border-dashed border-cyan-500/40 flex flex-col items-center justify-center gap-3 text-center">
                  {capturedFacePhotos.length === 3 ? (
                    <div className="flex flex-col items-center gap-3">
                      <div className="flex gap-2">
                        {capturedFacePhotos.map((photo, idx) => (
                          <img key={idx} src={photo} alt={`Angle ${idx + 1}`} className="w-24 h-24 rounded-xl object-cover border-2 border-emerald-400" />
                        ))}
                      </div>
                      <p className="text-xs text-emerald-400 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> All 3 Facial Landmark Angles Enrolled & Updated!
                      </p>
                      <button
                        onClick={() => {
                          setShowFaceEnrollModal(false);
                          setIsCapturingFace(false);
                        }}
                        className="glass-button-primary px-6 py-2 rounded-xl text-xs font-semibold mt-1"
                      >
                        Done / Save Profile
                      </button>
                    </div>
                  ) : isCapturingFace ? (
                    <div className="flex flex-col items-center gap-3 w-full">
                      <video ref={faceVideoRef} autoPlay playsInline muted className="w-full h-56 rounded-2xl object-cover border border-cyan-400/50" />
                      <button
                        onClick={handleSnapFaceAnglePhoto}
                        className="glass-button-primary px-6 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 shadow-glow"
                      >
                        <Camera className="w-4 h-4" /> Snap Angle {faceAngleStep}: {faceAngleStep === 1 ? 'Front Face' : faceAngleStep === 2 ? 'Left Profile' : 'Right Profile'}
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2 py-4">
                      <Camera className="w-10 h-10 text-cyan-400 animate-pulse" />
                      <p className="text-xs text-gray-300 font-medium">Position your face in front of the camera.</p>
                      <button
                        onClick={() => setIsCapturingFace(true)}
                        className="glass-button-primary px-6 py-2.5 rounded-xl text-xs font-bold shadow-glow mt-2"
                      >
                        Start Camera & Snap 3 Face Angles
                      </button>
                    </div>
                  )}
                </div>
              </div>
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
