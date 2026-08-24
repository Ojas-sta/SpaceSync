'use client';

import React, { useState, useEffect, useRef } from 'react';
import Navbar from '@/components/Navbar';
import { mockStore } from '@/lib/supabase';
import { StudentRecord, InventoryItem, CheckoutLogRecord } from '@/lib/seed-data';
import { 
  Terminal, 
  Search, 
  User, 
  Cpu, 
  Camera, 
  CheckCircle2, 
  AlertTriangle, 
  RefreshCw, 
  Clock, 
  Sparkles,
  KeyRound,
  QrCode,
  X
} from 'lucide-react';

export default function ManualCommandCenterPage() {
  const [barcodeQuery, setBarcodeQuery] = useState('');
  const [activeStudent, setActiveStudent] = useState<StudentRecord | null>(null);
  const [lookupFeedback, setLookupFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Active Command Modal State
  const [activeCommand, setActiveCommand] = useState<string | null>(null);
  
  // 6-Digit PIN Auth Modal State
  const [authPinInput, setAuthPinInput] = useState('');
  const [authVerified, setAuthVerified] = useState(false);
  const [authError, setAuthError] = useState(false);

  // Issue Component State
  const [selectedInventoryItem, setSelectedInventoryItem] = useState<InventoryItem | null>(null);
  const [componentPhotoBase64, setComponentPhotoBase64] = useState<string | null>(null);
  const [isCapturingPhoto, setIsCapturingPhoto] = useState(false);
  const [checkoutComplete, setCheckoutComplete] = useState(false);

  // Return Component Photo State
  const [selectedReturnCheckout, setSelectedReturnCheckout] = useState<CheckoutLogRecord | null>(null);
  const [returnPhotoBase64, setReturnPhotoBase64] = useState<string | null>(null);
  const [isCapturingReturnPhoto, setIsCapturingReturnPhoto] = useState(false);
  const [returnComplete, setReturnComplete] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const returnVideoRef = useRef<HTMLVideoElement | null>(null);

  // Store lists
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [inventoryList, setInventoryList] = useState<InventoryItem[]>([]);
  const [checkoutLogs, setCheckoutLogs] = useState<CheckoutLogRecord[]>([]);

  useEffect(() => {
    refreshState();
  }, []);

  const refreshState = () => {
    setStudents(mockStore.getStudents());
    setInventoryList([...mockStore.getInventory()]);
    setCheckoutLogs([...mockStore.getCheckouts()]);
  };

  // Lookup Barcode
  const handleLookupBarcode = (codeToSearch?: string) => {
    const raw = (codeToSearch !== undefined ? codeToSearch : barcodeQuery).trim();
    if (!raw) return;

    const found = mockStore.findStudentByBarcode(raw);
    if (found) {
      setActiveStudent(found);
      setLookupFeedback({ type: 'success', text: `Found Class IX A Student: ${found.fullName} (${found.studentId})` });
      setAuthVerified(false);
      setAuthPinInput('');
      setAuthError(false);
      setActiveCommand(null);
    } else {
      setActiveStudent(null);
      setLookupFeedback({ type: 'error', text: `No student record matches barcode "${raw}"` });
    }
  };

  // Verify PIN Auth Code
  const handleVerifyPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent) return;

    const isValid = mockStore.verifyAuthCode(activeStudent.id, authPinInput);
    if (isValid) {
      setAuthVerified(true);
      setAuthError(false);
    } else {
      setAuthError(true);
    }
  };

  // Camera video stream for issue photo capture
  useEffect(() => {
    let stream: MediaStream | null = null;
    if (isCapturingPhoto) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        .then((s) => {
          stream = s;
          if (videoRef.current) {
            videoRef.current.srcObject = s;
          }
        })
        .catch((err) => console.warn('Camera photo capture fallback:', err));
    }
    return () => {
      if (stream) stream.getTracks().forEach(t => t.stop());
    };
  }, [isCapturingPhoto]);

  // Camera video stream for return photo capture
  useEffect(() => {
    let stream: MediaStream | null = null;
    if (isCapturingReturnPhoto) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        .then((s) => {
          stream = s;
          if (returnVideoRef.current) {
            returnVideoRef.current.srcObject = s;
          }
        })
        .catch((err) => console.warn('Return camera photo capture error:', err));
    }
    return () => {
      if (stream) stream.getTracks().forEach(t => t.stop());
    };
  }, [isCapturingReturnPhoto]);

  // Snap Photo for Issue
  const handleSnapComponentPhoto = () => {
    if (videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setComponentPhotoBase64(dataUrl);
        setIsCapturingPhoto(false);
      }
    }
  };

  // Snap Photo for Return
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

  // Complete Issue Component Command with Captured Photo
  const handleExecuteIssueComponent = () => {
    if (!activeStudent || !selectedInventoryItem) return;

    mockStore.processCheckoutWithPhoto(
      activeStudent.id,
      selectedInventoryItem.id,
      componentPhotoBase64 || selectedInventoryItem.imageUrl
    );

    refreshState();
    setCheckoutComplete(true);
  };

  // Complete Return Component Command with Captured Photo
  const handleExecuteReturnComponent = () => {
    if (!selectedReturnCheckout) return;

    mockStore.processReturn(
      selectedReturnCheckout.id,
      returnPhotoBase64 || selectedReturnCheckout.snapshotUrl
    );

    refreshState();
    setReturnComplete(true);
  };

  return (
    <div className="min-h-screen bg-black text-gray-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        
        {/* Header */}
        <div className="glass-panel p-6 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-white/10">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
              <Terminal className="w-7 h-7 text-cyan-400" /> Manual Barcode Command Center
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              Key or scan student barcode (`I-16/1109`) to unlock Class IX A command dispatch menu and photo verified logs.
            </p>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5" /> Mandatory Photo Verification Active
          </div>
        </div>

        {/* Search Input Bar */}
        <div className="glass-panel p-6 rounded-3xl border border-white/10 flex flex-col gap-4">
          <label className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-2">
            <Search className="w-4 h-4 text-cyan-400" /> Enter / Scan Student Barcode or Admission Number
          </label>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <input
                type="text"
                value={barcodeQuery}
                onChange={(e) => setBarcodeQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleLookupBarcode();
                  }
                }}
                placeholder="Scan or type barcode (e.g. I-16/1109, SCH-IXA-1109, SPSK-IXA-1109)..."
                className="w-full px-4 py-3 rounded-2xl bg-zinc-950 border border-white/15 text-white font-mono text-sm focus:outline-none focus:border-cyan-400"
              />
            </div>
            <button
              onClick={() => handleLookupBarcode()}
              className="glass-button-primary px-6 py-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 shadow-glow"
            >
              <Terminal className="w-4 h-4 text-black" /> Run Barcode Lookup
            </button>
          </div>

          {/* Quick Roster Buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
            <span className="text-[10px] text-gray-400 font-semibold">Class IX A Quick Barcodes:</span>
            {students.map((s) => (
              <button
                key={s.id}
                onClick={() => handleLookupBarcode(s.studentId)}
                className="text-[10px] font-mono px-2.5 py-1 rounded-xl bg-zinc-900 border border-white/10 hover:border-cyan-400/50 text-gray-300 hover:text-cyan-300 transition-colors"
              >
                {s.studentId} ({s.fullName.split(' ')[0]})
              </button>
            ))}
          </div>

          {lookupFeedback && (
            <div className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
              lookupFeedback.type === 'error'
                ? 'bg-red-500/10 border border-red-500/30 text-red-300'
                : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
            }`}>
              {lookupFeedback.type === 'error' ? (
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              )}
              <span>{lookupFeedback.text}</span>
            </div>
          )}
        </div>

        {/* Active Student & Command Menu Grid */}
        {activeStudent && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fadeIn">
            
            {/* Left Column: Active Student Profile & PIN Auth (4 cols) */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              <div className="glass-panel p-6 rounded-3xl border border-cyan-500/30 bg-zinc-950/80 flex flex-col gap-4">
                <div className="flex items-center gap-4 border-b border-white/10 pb-4">
                  <img src={activeStudent.avatarUrl} alt={activeStudent.fullName} className="w-16 h-16 rounded-2xl object-cover border-2 border-cyan-400" />
                  <div>
                    <h3 className="text-lg font-extrabold text-white">{activeStudent.fullName}</h3>
                    <p className="text-xs font-mono text-cyan-400">{activeStudent.studentId}</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">{activeStudent.className}</p>
                  </div>
                </div>

                {/* 6-Digit PIN Auth Verification Panel */}
                <div className="p-4 rounded-2xl bg-zinc-900 border border-white/10 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <KeyRound className="w-4 h-4 text-emerald-400" /> 6-Digit PIN Auth
                    </span>
                    <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded ${
                      authVerified ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                    }`}>
                      {authVerified ? 'Verified' : 'Required'}
                    </span>
                  </div>

                  {!authVerified ? (
                    <form onSubmit={handleVerifyPin} className="flex gap-2">
                      <input
                        type="password"
                        maxLength={6}
                        value={authPinInput}
                        onChange={(e) => setAuthPinInput(e.target.value)}
                        placeholder="Enter PIN (123456)"
                        className="flex-1 px-3 py-2 rounded-xl bg-black border border-white/15 text-white font-mono text-center tracking-widest text-xs focus:outline-none focus:border-emerald-400"
                      />
                      <button
                        type="submit"
                        className="glass-button-primary px-3 py-2 rounded-xl text-xs font-semibold"
                      >
                        Verify
                      </button>
                    </form>
                  ) : (
                    <p className="text-xs text-emerald-300 flex items-center gap-1.5 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Identity Verified (PIN: 123456)
                    </p>
                  )}

                  {authError && (
                    <p className="text-[10px] text-red-400 text-center font-medium">Invalid PIN. Use default 123456.</p>
                  )}
                </div>

                <div className="text-[10px] font-mono text-gray-400 space-y-1 bg-black p-3 rounded-xl border border-white/10">
                  <p>School Barcode: <span className="text-white">{activeStudent.schoolBarcode}</span></p>
                  <p>SpaceSync Barcode: <span className="text-white">{activeStudent.spaceSyncBarcode}</span></p>
                </div>
              </div>
            </div>

            {/* Right Column: Executable Command Menu (8 cols) */}
            <div className="lg:col-span-8 flex flex-col gap-6">
              <div className="glass-panel p-6 rounded-3xl border border-white/10 flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Terminal className="w-5 h-5 text-cyan-400" /> Executable Commands for {activeStudent.fullName}
                  </h3>
                  <span className="text-xs text-gray-400">Select Command</span>
                </div>

                {/* 4 Command Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  {/* Cmd 01: Issue Component */}
                  <button
                    onClick={() => {
                      setActiveCommand('ISSUE');
                      setSelectedInventoryItem(null);
                      setComponentPhotoBase64(null);
                      setCheckoutComplete(false);
                    }}
                    className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                      activeCommand === 'ISSUE'
                        ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-glow'
                        : 'bg-zinc-900/80 border-white/10 hover:border-cyan-400/40 text-gray-200'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center shrink-0">
                      <Camera className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">[Cmd 01] Issue Component</h4>
                      <p className="text-xs text-gray-400 mt-1">
                        Select component & snap mandatory checkout photo.
                      </p>
                    </div>
                  </button>

                  {/* Cmd 02: Return Component (With Photo Verification) */}
                  <button
                    onClick={() => {
                      setActiveCommand('RETURN');
                      setSelectedReturnCheckout(null);
                      setReturnPhotoBase64(null);
                      setReturnComplete(false);
                    }}
                    className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                      activeCommand === 'RETURN'
                        ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-glow'
                        : 'bg-zinc-900/80 border-white/10 hover:border-emerald-400/40 text-gray-200'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
                      <RefreshCw className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">[Cmd 02] Return Component (Photo Verified)</h4>
                      <p className="text-xs text-gray-400 mt-1">
                        Snap mandatory photo of returned component to verify condition.
                      </p>
                    </div>
                  </button>

                  {/* Cmd 03: View Loan History */}
                  <button
                    onClick={() => setActiveCommand('HISTORY')}
                    className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                      activeCommand === 'HISTORY'
                        ? 'bg-violet-500/20 border-violet-400 text-white shadow-glow'
                        : 'bg-zinc-900/80 border-white/10 hover:border-violet-400/40 text-gray-200'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-violet-500/10 text-violet-400 flex items-center justify-center shrink-0">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">[Cmd 03] View Loan Audit Trail</h4>
                      <p className="text-xs text-gray-400 mt-1">
                        Inspect active and historical loans with issue & return photos.
                      </p>
                    </div>
                  </button>

                  {/* Cmd 04: Reassign Barcodes */}
                  <button
                    onClick={() => setActiveCommand('REBIND')}
                    className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                      activeCommand === 'REBIND'
                        ? 'bg-amber-500/20 border-amber-400 text-white shadow-glow'
                        : 'bg-zinc-900/80 border-white/10 hover:border-amber-400/40 text-gray-200'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center shrink-0">
                      <QrCode className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">[Cmd 04] Reassign Barcodes</h4>
                      <p className="text-xs text-gray-400 mt-1">
                        Update School Admission Barcode or SpaceSync Barcode.
                      </p>
                    </div>
                  </button>

                </div>

                {/* Cmd 01 Workspace Panel: Issue Component with Photo */}
                {activeCommand === 'ISSUE' && (
                  <div className="p-6 rounded-2xl bg-zinc-950 border border-cyan-500/40 flex flex-col gap-4 mt-2">
                    <h4 className="text-sm font-bold text-white flex items-center gap-2">
                      <Camera className="w-4 h-4 text-cyan-400" /> Execute Cmd 01: Component Issuance & Photo Capture
                    </h4>

                    {checkoutComplete ? (
                      <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center flex flex-col items-center gap-2">
                        <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                        <p className="text-sm font-bold text-white">Component Successfully Issued!</p>
                        <p className="text-xs text-gray-300">
                          {selectedInventoryItem?.name} logged to {activeStudent.fullName} with verified checkout photo.
                        </p>
                        <button
                          onClick={() => {
                            setActiveCommand(null);
                            setSelectedInventoryItem(null);
                            setComponentPhotoBase64(null);
                          }}
                          className="mt-2 glass-button-primary px-4 py-2 rounded-xl text-xs"
                        >
                          Done / Close Command
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-4 text-xs">
                        <p className="text-gray-300">1. Select Component to Issue:</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                          {inventoryList.map((item) => (
                            <button
                              key={item.id}
                              onClick={() => setSelectedInventoryItem(item)}
                              disabled={item.availableQty <= 0}
                              className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-all ${
                                selectedInventoryItem?.id === item.id
                                  ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-glow'
                                  : item.availableQty <= 0
                                  ? 'bg-zinc-900/40 border-white/5 opacity-50 cursor-not-allowed'
                                  : 'bg-zinc-900 border-white/10 hover:border-white/20 text-gray-300'
                              }`}
                            >
                              <img src={item.imageUrl} alt={item.name} className="w-10 h-10 rounded-lg object-cover border border-white/10" />
                              <div>
                                <p className="font-bold text-white text-xs">{item.name}</p>
                                <p className="text-[10px] text-gray-400">{item.operatingVoltage} • {item.availableQty} available</p>
                              </div>
                            </button>
                          ))}
                        </div>

                        {selectedInventoryItem && (
                          <div className="flex flex-col gap-3 pt-2 border-t border-white/10">
                            <p className="text-gray-300 font-semibold">
                              2. Mandatory Component Checkout Photo for <span className="text-cyan-400">{selectedInventoryItem.name}</span>:
                            </p>

                            {!componentPhotoBase64 ? (
                              <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-black border border-dashed border-cyan-500/40 text-center gap-3">
                                {isCapturingPhoto ? (
                                  <div className="w-full flex flex-col items-center gap-3">
                                    <video ref={videoRef} autoPlay playsInline muted className="w-64 h-48 rounded-xl object-cover border border-white/20" />
                                    <button
                                      onClick={handleSnapComponentPhoto}
                                      className="glass-button-primary px-4 py-2 rounded-xl text-xs flex items-center gap-2"
                                    >
                                      <Camera className="w-4 h-4" /> Snap Photo Now
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex flex-col items-center gap-2">
                                    <Camera className="w-8 h-8 text-cyan-400" />
                                    <p className="text-xs text-gray-400">Capture live camera photo of the component being issued.</p>
                                    <button
                                      onClick={() => setIsCapturingPhoto(true)}
                                      className="glass-button-primary px-4 py-2 rounded-xl text-xs flex items-center gap-2 mt-1"
                                    >
                                      Start Camera & Snap Photo
                                    </button>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="flex flex-col items-center gap-3 p-3 rounded-xl bg-black border border-emerald-500/40">
                                <img src={componentPhotoBase64} alt="Captured component" className="w-48 h-36 rounded-xl object-cover border border-emerald-400" />
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => setComponentPhotoBase64(null)}
                                    className="glass-button-secondary px-3 py-1.5 rounded-xl text-xs"
                                  >
                                    Retake Photo
                                  </button>
                                  <button
                                    onClick={handleExecuteIssueComponent}
                                    className="glass-button-primary px-5 py-1.5 rounded-xl text-xs font-bold shadow-glow"
                                  >
                                    Confirm & Log Issuance
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Cmd 02 Workspace Panel: Return Component with Mandatory Photo */}
                {activeCommand === 'RETURN' && (
                  <div className="p-6 rounded-2xl bg-zinc-950 border border-emerald-500/40 flex flex-col gap-4 mt-2">
                    <h4 className="text-sm font-bold text-white flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 text-emerald-400" /> Execute Cmd 02: Component Return & Photo Verification
                    </h4>

                    {returnComplete ? (
                      <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center flex flex-col items-center gap-2">
                        <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                        <p className="text-sm font-bold text-white">Return Successfully Verified & Logged!</p>
                        <p className="text-xs text-gray-300">
                          {selectedReturnCheckout?.itemName} returned by {activeStudent.fullName} with verified return photo.
                        </p>
                        <button
                          onClick={() => {
                            setActiveCommand(null);
                            setSelectedReturnCheckout(null);
                            setReturnPhotoBase64(null);
                          }}
                          className="mt-2 glass-button-primary px-4 py-2 rounded-xl text-xs"
                        >
                          Done / Close Command
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-4 text-xs">
                        <p className="text-gray-300">1. Select Active Loan to Return:</p>
                        <div className="flex flex-col gap-2">
                          {checkoutLogs.filter(c => c.studentId === activeStudent.id && c.actionType === 'CHECKOUT').length === 0 ? (
                            <p className="text-xs text-gray-400 italic">No active borrowed components logged for {activeStudent.fullName}.</p>
                          ) : (
                            checkoutLogs
                              .filter(c => c.studentId === activeStudent.id && c.actionType === 'CHECKOUT')
                              .map((log) => (
                                <button
                                  key={log.id}
                                  onClick={() => setSelectedReturnCheckout(log)}
                                  className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                                    selectedReturnCheckout?.id === log.id
                                      ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-glow'
                                      : 'bg-zinc-900 border-white/10 hover:border-white/20 text-gray-300'
                                  }`}
                                >
                                  <div>
                                    <p className="font-bold text-white">{log.itemName}</p>
                                    <p className="text-[10px] text-gray-400">Issued: {new Date(log.timestamp).toLocaleDateString()} • Due: {new Date(log.dueDate).toLocaleDateString()}</p>
                                  </div>
                                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold">
                                    Select for Return
                                  </span>
                                </button>
                              ))
                          )}
                        </div>

                        {selectedReturnCheckout && (
                          <div className="flex flex-col gap-3 pt-2 border-t border-white/10">
                            <p className="text-gray-300 font-semibold">
                              2. Mandatory Return Photo Verification for <span className="text-emerald-400">{selectedReturnCheckout.itemName}</span>:
                            </p>

                            {!returnPhotoBase64 ? (
                              <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-black border border-dashed border-emerald-500/40 text-center gap-3">
                                {isCapturingReturnPhoto ? (
                                  <div className="w-full flex flex-col items-center gap-3">
                                    <video ref={returnVideoRef} autoPlay playsInline muted className="w-64 h-48 rounded-xl object-cover border border-white/20" />
                                    <button
                                      onClick={handleSnapReturnPhoto}
                                      className="glass-button-primary px-4 py-2 rounded-xl text-xs flex items-center gap-2"
                                    >
                                      <Camera className="w-4 h-4" /> Snap Return Photo Now
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex flex-col items-center gap-2">
                                    <Camera className="w-8 h-8 text-emerald-400" />
                                    <p className="text-xs text-gray-400">Snap live photo of returned component to verify condition & pin stability.</p>
                                    <button
                                      onClick={() => setIsCapturingReturnPhoto(true)}
                                      className="glass-button-primary px-4 py-2 rounded-xl text-xs flex items-center gap-2 mt-1"
                                    >
                                      Start Camera & Snap Return Photo
                                    </button>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="flex flex-col items-center gap-3 p-3 rounded-xl bg-black border border-emerald-500/40">
                                <img src={returnPhotoBase64} alt="Captured return component" className="w-48 h-36 rounded-xl object-cover border border-emerald-400" />
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => setReturnPhotoBase64(null)}
                                    className="glass-button-secondary px-3 py-1.5 rounded-xl text-xs"
                                  >
                                    Retake Photo
                                  </button>
                                  <button
                                    onClick={handleExecuteReturnComponent}
                                    className="glass-button-primary px-5 py-1.5 rounded-xl text-xs font-bold shadow-glow"
                                  >
                                    Confirm Return with Photo
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {activeCommand === 'HISTORY' && (
                  <div className="p-6 rounded-2xl bg-zinc-950 border border-violet-500/40 flex flex-col gap-4 mt-2">
                    <h4 className="text-sm font-bold text-white flex items-center gap-2">
                      <Clock className="w-4 h-4 text-violet-400" /> Execute Cmd 03: Student Loan Audit Trail
                    </h4>

                    <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-1">
                      {checkoutLogs.filter(c => c.studentId === activeStudent.id).map((log) => (
                        <div key={log.id} className="p-3 rounded-xl bg-zinc-900 border border-white/10 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-3">
                            {(log.returnPhoto || log.componentPhoto || log.snapshotUrl) && (
                              <img src={log.returnPhoto || log.componentPhoto || log.snapshotUrl} alt={log.itemName} className="w-10 h-10 rounded-lg object-cover border border-white/10" />
                            )}
                            <div>
                              <p className="font-bold text-white">{log.itemName}</p>
                              <p className="text-[10px] text-gray-400">{new Date(log.timestamp).toLocaleString()} • {log.conditionStatus}</p>
                            </div>
                          </div>
                          <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                            log.actionType === 'CHECKOUT' ? 'bg-cyan-500/20 text-cyan-400' : 'bg-emerald-500/20 text-emerald-400'
                          }`}>
                            {log.actionType}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            </div>

          </div>
        )}

      </main>
    </div>
  );
}
