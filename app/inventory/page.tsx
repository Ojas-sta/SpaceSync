'use client';

import React, { useState, useEffect, useRef } from 'react';
import Navbar from '@/components/Navbar';
import ReturnAuditCard from '@/components/ReturnAuditCard';
import { mockStore } from '@/lib/supabase';
import { InventoryItem, CheckoutLogRecord } from '@/lib/seed-data';
import { 
  PackageSearch, 
  Search, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  Plus, 
  Layers, 
  RefreshCw,
  X,
  FileText,
  Camera,
  ExternalLink
} from 'lucide-react';

export default function InventoryPage() {
  const [inventoryList, setInventoryList] = useState<InventoryItem[]>([]);
  const [checkoutLogs, setCheckoutLogs] = useState<CheckoutLogRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  
  // Selected Item Spec Modal
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Return Component Photo Verification Modal State
  const [selectedReturnCheckout, setSelectedReturnCheckout] = useState<CheckoutLogRecord | null>(null);
  const [returnPhotoBase64, setReturnPhotoBase64] = useState<string | null>(null);
  const [isCapturingReturnPhoto, setIsCapturingReturnPhoto] = useState(false);
  const returnVideoRef = useRef<HTMLVideoElement | null>(null);

  // New Item Form State
  const [newItemName, setNewItemName] = useState('');
  const [newItemSku, setNewItemSku] = useState('');
  const [newItemCategory, setNewItemCategory] = useState<'Microcontroller' | 'Sensor' | 'Actuator' | 'Power'>('Microcontroller');
  const [newItemQty, setNewItemQty] = useState(10);
  const [newItemVoltage, setNewItemVoltage] = useState('5V');
  const [newItemBin, setNewItemBin] = useState('Bin A-05');

  // Load Inventory Data & Real-Time Sync
  useEffect(() => {
    refreshData();

    const eventSource = new EventSource('/api/events');
    eventSource.onmessage = () => {
      refreshData();
    };

    return () => eventSource.close();
  }, []);

  const refreshData = () => {
    setInventoryList([...mockStore.getInventory()]);
    setCheckoutLogs([...mockStore.getCheckouts()]);
  };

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
        .catch((err) => console.warn('Return camera error:', err));
    }
    return () => {
      if (stream) stream.getTracks().forEach(t => t.stop());
    };
  }, [isCapturingReturnPhoto]);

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

  const handleConfirmReturnWithPhoto = () => {
    if (!selectedReturnCheckout) return;

    mockStore.processReturn(
      selectedReturnCheckout.id,
      returnPhotoBase64 || selectedReturnCheckout.snapshotUrl
    );
    refreshData();
    setSelectedReturnCheckout(null);
    setReturnPhotoBase64(null);
    setIsCapturingReturnPhoto(false);
  };

  // Filter Inventory
  const filteredInventory = inventoryList.filter((item) => {
    const matchesSearch = 
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.locationBin.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = categoryFilter === 'ALL' || item.category.toUpperCase() === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  const totalItems = inventoryList.reduce((acc, i) => acc + i.totalQty, 0);
  const totalAvailable = inventoryList.reduce((acc, i) => acc + i.availableQty, 0);
  const totalBorrowed = totalItems - totalAvailable;
  const overdueCount = checkoutLogs.filter(c => c.actionType === 'CHECKOUT' && new Date(c.dueDate) < new Date()).length;

  const handleAddNewItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName || !newItemSku) return;

    mockStore.addInventoryItem({
      sku: newItemSku,
      name: newItemName,
      category: newItemCategory,
      totalQty: newItemQty,
      availableQty: newItemQty,
      locationBin: newItemBin,
      operatingVoltage: newItemVoltage,
      pinoutSummary: 'Standard I/O header connections.',
      handlingNotes: 'Handle with care.',
      datasheetUrl: 'https://docs.arduino.cc',
      imageUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=400&q=80',
    });

    refreshData();
    setShowAddModal(false);
    setNewItemName('');
    setNewItemSku('');
  };

  return (
    <div className="min-h-screen bg-black text-gray-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        
        {/* Header & Metrics Dashboard */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
              <PackageSearch className="w-7 h-7 text-cyan-400" /> SpaceSync Real-Time Inventory
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              Live stock metrics, active checkouts, overdue tracking, and photo verified return logging.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={refreshData}
              className="p-2.5 rounded-xl glass-button-secondary text-gray-300 hover:text-white"
              title="Refresh Sync"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="glass-button-primary px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Add Component
            </button>
          </div>
        </div>

        {/* 4 Metric Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-panel p-5 rounded-2xl flex items-center justify-between border border-white/10">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Inventory</p>
              <h3 className="text-2xl font-bold text-white mt-1">{totalItems}</h3>
              <p className="text-[10px] text-gray-400 mt-0.5">{inventoryList.length} Unique SKUs</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center">
              <Layers className="w-6 h-6" />
            </div>
          </div>

          <div className="glass-panel p-5 rounded-2xl flex items-center justify-between border border-white/10">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Available Stock</p>
              <h3 className="text-2xl font-bold text-emerald-400 mt-1">{totalAvailable}</h3>
              <p className="text-[10px] text-emerald-400/80 mt-0.5">Ready for checkout</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </div>

          <div className="glass-panel p-5 rounded-2xl flex items-center justify-between border border-white/10">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Active Borrowed</p>
              <h3 className="text-2xl font-bold text-cyan-300 mt-1">{totalBorrowed}</h3>
              <p className="text-[10px] text-gray-400 mt-0.5">In student labs</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 flex items-center justify-center">
              <Clock className="w-6 h-6" />
            </div>
          </div>

          <div className="glass-panel p-5 rounded-2xl flex items-center justify-between border border-white/10">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Overdue Returns</p>
              <h3 className="text-2xl font-bold text-amber-400 mt-1">{overdueCount}</h3>
              <p className="text-[10px] text-amber-400/80 mt-0.5">Requires reminder</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Filter Controls & Search */}
        <div className="glass-panel p-4 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search component name, SKU, or bin..."
              className="w-full pl-10 pr-4 py-2 bg-zinc-900 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
            {['ALL', 'MICROCONTROLLER', 'SENSOR', 'ACTUATOR', 'POWER'].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-cyan-500 text-black shadow-glow'
                    : 'text-gray-400 hover:text-white bg-zinc-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Inventory Table */}
        <div className="glass-panel rounded-3xl border border-white/10 overflow-hidden shadow-glass">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-950 text-gray-400 uppercase tracking-wider text-[10px] border-b border-white/10">
                <tr>
                  <th className="px-6 py-4">Component Details</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Storage Location</th>
                  <th className="px-6 py-4">Operating Voltage</th>
                  <th className="px-6 py-4">Stock Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredInventory.map((item) => {
                  const isLowStock = item.availableQty <= 3;
                  const isOut = item.availableQty <= 0;

                  return (
                    <tr key={item.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <img src={item.imageUrl} alt={item.name} className="w-10 h-10 rounded-lg object-cover border border-white/10" />
                          <div>
                            <p className="font-bold text-white text-sm">{item.name}</p>
                            <p className="font-mono text-[10px] text-cyan-400">{item.sku}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 rounded-full bg-zinc-900 text-gray-300 border border-white/10 font-medium text-[10px]">
                          {item.category}
                        </span>
                      </td>

                      <td className="px-6 py-4 font-mono text-gray-300">{item.locationBin}</td>
                      <td className="px-6 py-4 font-mono text-cyan-300">{item.operatingVoltage}</td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${
                            isOut ? 'bg-red-400' : isLowStock ? 'bg-amber-400' : 'bg-emerald-400'
                          }`}></span>
                          <span className="font-bold text-white">{item.availableQty} / {item.totalQty}</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                            isOut ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 
                            isLowStock ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 
                            'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          }`}>
                            {isOut ? 'Out of Stock' : isLowStock ? 'Low Stock' : 'In Stock'}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => setSelectedItem(item)}
                          className="px-3 py-1.5 rounded-lg glass-button-secondary text-xs font-semibold hover:border-cyan-400/50"
                        >
                          View Specs
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Active Checkout & Dual-Photo Return Verification Stream */}
        <div className="glass-panel p-6 rounded-3xl border border-white/10 flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-cyan-400" /> Active Loans & Verified Return Ledger
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">
                Displays real-time borrowing activity alongside side-by-side issue vs return photo logs.
              </p>
            </div>
            <span className="text-xs text-gray-400 font-mono">
              {checkoutLogs.filter(c => c.actionType === 'CHECKOUT').length} Active Loans • {checkoutLogs.filter(c => c.actionType === 'RETURN').length} Verified Returns
            </span>
          </div>

          <div className="flex flex-col gap-4">
            {checkoutLogs.map((log) => {
              if (log.actionType === 'RETURN') {
                return <ReturnAuditCard key={log.id} log={log} />;
              }

              const isOverdue = new Date(log.dueDate) < new Date();

              return (
                <div
                  key={log.id}
                  className={`p-4 rounded-2xl border flex items-center justify-between transition-all ${
                    isOverdue ? 'bg-amber-500/10 border-amber-500/30' : 'bg-zinc-900 border-cyan-500/20'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {(log.componentPhoto || log.snapshotUrl) && (
                      <img src={log.componentPhoto || log.snapshotUrl} alt={log.itemName} className="w-14 h-14 rounded-xl object-cover border border-white/15" />
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white text-sm">{log.itemName}</span>
                        <span className={`text-[9px] uppercase px-2 py-0.5 rounded font-bold ${
                          isOverdue ? 'bg-amber-500/20 text-amber-400' : 'bg-cyan-500/20 text-cyan-400'
                        }`}>
                          {isOverdue ? 'Overdue' : 'Active Checkout'}
                        </span>
                      </div>
                      <p className="text-xs text-gray-300 mt-1">
                        Borrower: <span className="text-white font-semibold">{log.studentName}</span>
                      </p>
                      <p className="text-[10px] text-gray-400 font-mono mt-0.5">
                        Issued: {new Date(log.timestamp).toLocaleString()} • Due: {new Date(log.dueDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setSelectedReturnCheckout(log);
                      setReturnPhotoBase64(null);
                      setIsCapturingReturnPhoto(false);
                    }}
                    className="glass-button-primary px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-glow"
                  >
                    <Camera className="w-3.5 h-3.5" /> Return (Photo)
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Component Return Photo Verification Modal */}
        {selectedReturnCheckout && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-center justify-center p-4">
            <div className="glass-panel p-6 rounded-3xl max-w-md w-full border border-emerald-500/40 shadow-glass animate-scaleUp">
              <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Camera className="w-5 h-5 text-emerald-400" /> Return Photo Verification
                </h3>
                <button onClick={() => setSelectedReturnCheckout(null)} className="text-gray-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-col gap-4 text-xs">
                <div className="p-3 rounded-xl bg-zinc-950 border border-white/10">
                  <p className="font-bold text-white text-sm">{selectedReturnCheckout.itemName}</p>
                  <p className="text-xs text-cyan-400">Borrower: {selectedReturnCheckout.studentName}</p>
                </div>

                <p className="text-gray-300">
                  Mandatory Photo Requirement: Snap a live camera photo of the component being returned to confirm item condition.
                </p>

                {!returnPhotoBase64 ? (
                  isCapturingReturnPhoto ? (
                    <div className="flex flex-col items-center gap-3">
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
                      className="glass-button-primary py-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-glow"
                    >
                      <Camera className="w-4 h-4" /> Open Camera & Take Return Photo
                    </button>
                  )
                ) : (
                  <div className="flex flex-col items-center gap-3 p-3 rounded-xl bg-black border border-emerald-500/40">
                    <img src={returnPhotoBase64} alt="Captured return photo" className="w-full h-48 rounded-xl object-cover border border-emerald-400" />
                    <div className="flex gap-2">
                      <button
                        onClick={() => setReturnPhotoBase64(null)}
                        className="glass-button-secondary px-4 py-2 rounded-xl text-xs"
                      >
                        Retake Photo
                      </button>
                      <button
                        onClick={handleConfirmReturnWithPhoto}
                        className="glass-button-primary px-6 py-2 rounded-xl text-xs font-bold shadow-glow"
                      >
                        Confirm Return
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Selected Component Spec Detail Modal */}
        {selectedItem && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-center justify-center p-4">
            <div className="glass-panel p-6 rounded-3xl max-w-lg w-full border border-cyan-500/30 shadow-glass animate-scaleUp">
              <div className="flex items-start justify-between border-b border-white/10 pb-4 mb-4">
                <div className="flex items-center gap-3">
                  <img src={selectedItem.imageUrl} alt={selectedItem.name} className="w-12 h-12 rounded-xl object-cover border border-white/15" />
                  <div>
                    <h3 className="text-lg font-bold text-white">{selectedItem.name}</h3>
                    <p className="text-xs font-mono text-cyan-400">{selectedItem.sku} • {selectedItem.operatingVoltage}</p>
                  </div>
                </div>
                <button onClick={() => setSelectedItem(null)} className="p-1 rounded-lg text-gray-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex flex-col gap-4 text-xs">
                <div>
                  <h4 className="font-bold text-gray-300 mb-1">Pinout Architecture:</h4>
                  <p className="p-3 rounded-xl bg-zinc-950 border border-white/10 text-gray-300 font-mono">
                    {selectedItem.pinoutSummary}
                  </p>
                </div>

                <div>
                  <h4 className="font-bold text-amber-300 mb-1">Safety & Handling Precautions:</h4>
                  <p className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-200">
                    {selectedItem.handlingNotes}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <a
                    href={selectedItem.datasheetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-cyan-400 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <FileText className="w-4 h-4" /> Open Official Datasheet PDF <ExternalLink className="w-3 h-3" />
                  </a>

                  <button
                    onClick={() => setSelectedItem(null)}
                    className="glass-button-secondary px-4 py-2 rounded-xl"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
