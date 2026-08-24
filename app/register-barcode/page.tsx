'use client';

import React, { useState, useEffect, useRef } from 'react';
import Navbar from '@/components/Navbar';
import { mockStore } from '@/lib/supabase';
import { StudentRecord } from '@/lib/seed-data';
import { 
  QrCode, 
  Barcode as BarcodeIcon, 
  User, 
  Check, 
  Save, 
  Sparkles, 
  RefreshCw, 
  CreditCard, 
  ShieldCheck,
  Zap,
  ArrowRight
} from 'lucide-react';
import JsBarcode from 'jsbarcode';
import { QRCodeSVG } from 'qrcode.react';

export default function RegisterBarcodePage() {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<StudentRecord | null>(null);

  // Form Inputs
  const [schoolBarcode, setSchoolBarcode] = useState('');
  const [spaceSyncBarcode, setSpaceSyncBarcode] = useState('');
  const [authCode, setAuthCode] = useState('123456');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Multi-Angle Facial Recognition State
  const [isCapturingFace, setIsCapturingFace] = useState(false);
  const [faceAngleStep, setFaceAngleStep] = useState<1 | 2 | 3>(1);
  const [capturedFacePhotos, setCapturedFacePhotos] = useState<string[]>([]);
  const faceVideoRef = useRef<HTMLVideoElement | null>(null);

  const barcodeRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const list = mockStore.getStudents();
    setStudents(list);
    if (list.length > 0) {
      handleSelectStudent(list[0]);
    }
  }, []);

  // Facial camera stream
  useEffect(() => {
    let stream: MediaStream | null = null;
    if (isCapturingFace) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })
        .then((s) => {
          stream = s;
          if (faceVideoRef.current) faceVideoRef.current.srcObject = s;
        })
        .catch((err) => console.warn('Facial camera error:', err));
    }
    return () => {
      if (stream) stream.getTracks().forEach(t => t.stop());
    };
  }, [isCapturingFace]);

  const handleSnapFaceAnglePhoto = () => {
    if (faceVideoRef.current && selectedStudent) {
      const video = faceVideoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);

        const updatedPhotos = [...capturedFacePhotos, dataUrl];
        setCapturedFacePhotos(updatedPhotos);

        if (faceAngleStep < 3) {
          setFaceAngleStep((prev) => (prev + 1) as 1 | 2 | 3);
        } else {
          // Finished 3 angles!
          mockStore.updateStudentFacialData(selectedStudent.id, updatedPhotos[0], updatedPhotos);
          setIsCapturingFace(false);
          setSuccessMessage(`Updated 3-Angle Facial Recognition Profile Photos for ${selectedStudent.fullName}!`);
        }
      }
    }
  };

  const handleSelectStudent = (student: StudentRecord) => {
    setSelectedStudent(student);
    setSchoolBarcode(student.schoolBarcode || `SCH-${student.studentId.replace('/', '-')}`);
    setSpaceSyncBarcode(student.spaceSyncBarcode || `SPSK-${student.studentId.replace('/', '-')}`);
    setAuthCode(student.authCode || '123456');
    setSuccessMessage(null);
  };

  // Render Barcode Preview
  useEffect(() => {
    if (barcodeRef.current && spaceSyncBarcode) {
      try {
        JsBarcode(barcodeRef.current, spaceSyncBarcode, {
          format: 'CODE128',
          width: 1.8,
          height: 48,
          displayValue: true,
          font: 'monospace',
          fontSize: 11,
          margin: 6,
          lineColor: '#FFFFFF',
          background: '#0B0F19',
        });
      } catch (err) {
        console.warn('Barcode render error:', err);
      }
    }
  }, [spaceSyncBarcode, selectedStudent]);

  // Handle Save Dual Barcodes
  const handleSaveBarcodes = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;

    mockStore.registerDualBarcodes(selectedStudent.id, schoolBarcode, spaceSyncBarcode);
    selectedStudent.authCode = authCode;

    setStudents([...mockStore.getStudents()]);
    setSuccessMessage(`Registered barcodes & 6-digit Auth Code for ${selectedStudent.fullName} (${selectedStudent.studentId})`);
  };

  return (
    <div className="min-h-screen bg-black text-gray-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        
        {/* Header */}
        <div className="glass-panel p-6 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-white/10">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
              <QrCode className="w-7 h-7 text-cyan-400" /> Dual Barcode Registration Station
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              Link School ID Admission Barcodes (`I-16/1109`) and SpaceSync Printable Barcodes for Class IX A students.
            </p>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5" /> Class IX A Roster (6 Students)
          </div>
        </div>

        {/* Main Grid: Student Selection + Registration Form + Card Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Select Student from Roster (4 cols) */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <div className="glass-panel p-5 rounded-3xl border border-white/10">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3 flex items-center gap-1.5">
                <User className="w-4 h-4 text-cyan-400" /> Class IX A Student Directory
              </h3>

              <div className="flex flex-col gap-2">
                {students.map((student) => (
                  <button
                    key={student.id}
                    onClick={() => handleSelectStudent(student)}
                    className={`p-3 rounded-2xl border text-left flex items-center justify-between transition-all ${
                      selectedStudent?.id === student.id
                        ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-glow'
                        : 'bg-zinc-900/60 border-white/10 hover:border-white/20 text-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <img src={student.avatarUrl} alt={student.fullName} className="w-10 h-10 rounded-full object-cover border border-white/20" />
                      <div>
                        <p className="text-xs font-bold text-white">{student.fullName}</p>
                        <p className="text-[10px] text-cyan-400 font-mono">Admission No: {student.studentId}</p>
                      </div>
                    </div>

                    {selectedStudent?.id === student.id && (
                      <Check className="w-4 h-4 text-cyan-400 shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Middle Column: Registration Form & Facial Photo Update (4 cols) */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            {selectedStudent && (
              <div className="glass-panel p-6 rounded-3xl border border-white/10 flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-3">
                    <img src={selectedStudent.avatarUrl} alt={selectedStudent.fullName} className="w-12 h-12 rounded-full object-cover border-2 border-cyan-400" />
                    <div>
                      <h3 className="text-base font-bold text-white">{selectedStudent.fullName}</h3>
                      <p className="text-xs font-mono text-cyan-400">{selectedStudent.studentId} • {selectedStudent.className}</p>
                    </div>
                  </div>
                </div>

                {/* Camera Facial Recognition Photo Capture Section */}
                <div className="p-4 rounded-2xl bg-zinc-950 border border-cyan-500/30 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-cyan-400" /> Facial Landmark Profile Photos
                    </span>
                    <span className="text-[10px] text-cyan-400 font-mono">
                      {selectedStudent.facePhotos?.length || 1} Angles Registered
                    </span>
                  </div>

                  {!isCapturingFace ? (
                    <button
                      onClick={() => {
                        setIsCapturingFace(true);
                        setFaceAngleStep(1);
                        setCapturedFacePhotos([]);
                      }}
                      className="glass-button-primary py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-glow"
                    >
                      <Sparkles className="w-4 h-4" /> Snap 3-Angle Facial Recognition Photos
                    </button>
                  ) : (
                    <div className="flex flex-col items-center gap-3">
                      <video ref={faceVideoRef} autoPlay playsInline muted className="w-full h-44 rounded-xl object-cover border border-cyan-400" />
                      <button
                        onClick={handleSnapFaceAnglePhoto}
                        className="glass-button-primary w-full py-2 rounded-xl text-xs font-bold shadow-glow"
                      >
                        Snap Angle {faceAngleStep}: {faceAngleStep === 1 ? 'Front Face' : faceAngleStep === 2 ? 'Left Profile' : 'Right Profile'}
                      </button>
                    </div>
                  )}
                </div>

                <form onSubmit={handleSaveBarcodes} className="flex flex-col gap-4 text-xs">
                  <div>
                    <label className="text-gray-300 font-semibold block mb-1 flex items-center gap-1.5">
                      <BarcodeIcon className="w-3.5 h-3.5 text-cyan-400" /> 1. School ID Barcode (Admission Barcode)
                    </label>
                    <input
                      type="text"
                      required
                      value={schoolBarcode}
                      onChange={(e) => setSchoolBarcode(e.target.value)}
                      placeholder="e.g. SCH-IXA-1109 or Admission Barcode"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-white/15 text-white font-mono focus:outline-none focus:border-cyan-400"
                    />
                    <p className="text-[10px] text-gray-400 mt-1">Provided on physical school ID card backing.</p>
                  </div>

                  <div>
                    <label className="text-gray-300 font-semibold block mb-1 flex items-center gap-1.5">
                      <QrCode className="w-3.5 h-3.5 text-violet-400" /> 2. SpaceSync Printable Barcode / QR
                    </label>
                    <input
                      type="text"
                      required
                      value={spaceSyncBarcode}
                      onChange={(e) => setSpaceSyncBarcode(e.target.value)}
                      placeholder="e.g. SPSK-IXA-1109"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-white/15 text-white font-mono focus:outline-none focus:border-cyan-400"
                    />
                    <p className="text-[10px] text-gray-400 mt-1">Used for high-density SpaceSync scanner kiosk.</p>
                  </div>

                  <div>
                    <label className="text-gray-300 font-semibold block mb-1 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> 3. 6-Digit Auth Code (Default: 123456)
                    </label>
                    <input
                      type="password"
                      maxLength={6}
                      value={authCode}
                      onChange={(e) => setAuthCode(e.target.value)}
                      placeholder="123456"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-white/15 text-white font-mono text-center tracking-widest text-sm focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  {successMessage && (
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>{successMessage}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full glass-button-primary py-3 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 shadow-glow"
                  >
                    <Save className="w-4 h-4" /> Save Dual Barcode Registration
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Right Column: Live Barcode & PVC Preview (4 cols) */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            {selectedStudent && (
              <div className="glass-panel p-6 rounded-3xl border border-white/10 flex flex-col items-center justify-between gap-4">
                <div className="w-full flex items-center justify-between text-xs text-gray-400">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-cyan-400" /> Card Preview
                  </span>
                  <span className="font-mono text-[10px] bg-zinc-900 px-2 py-0.5 rounded border border-white/10">
                    ISO CR80 Specs
                  </span>
                </div>

                <div className="w-full bg-zinc-950 p-4 rounded-2xl border border-cyan-500/30 flex flex-col items-center justify-between gap-3 text-center">
                  <div className="flex items-center gap-3 w-full border-b border-white/10 pb-3">
                    <img src={selectedStudent.avatarUrl} alt={selectedStudent.fullName} className="w-12 h-12 rounded-xl object-cover border border-cyan-400" />
                    <div className="text-left">
                      <h4 className="text-xs font-extrabold text-white">{selectedStudent.fullName}</h4>
                      <p className="text-[10px] font-mono text-cyan-300">{selectedStudent.studentId}</p>
                      <p className="text-[9px] text-gray-400">Class IX A • Auth Code Enabled</p>
                    </div>
                  </div>

                  <div className="p-2 bg-white rounded-xl shadow-md my-1">
                    <QRCodeSVG value={spaceSyncBarcode || selectedStudent.qrCodeData} size={64} level="H" />
                  </div>

                  <div className="w-full bg-zinc-900 p-2 rounded-xl border border-white/10 flex items-center justify-center">
                    <svg ref={barcodeRef} className="w-full max-h-12"></svg>
                  </div>
                </div>
              </div>
            )}
          </div>

        </div>

      </main>
    </div>
  );
}
