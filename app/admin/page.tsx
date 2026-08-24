'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import ReturnAuditCard from '@/components/ReturnAuditCard';
import { mockStore } from '@/lib/supabase';
import { InventoryItem, StudentRecord, CheckoutLogRecord } from '@/lib/seed-data';
import { 
  Lock, 
  Unlock, 
  Wrench, 
  Plus, 
  RotateCcw, 
  PlusCircle, 
  CheckCircle2, 
  PackageSearch, 
  UserCheck, 
  Clock, 
  ShieldCheck, 
  Layers, 
  X,
  Sparkles
} from 'lucide-react';

export default function AdminPage() {
  const [isAdminLocked, setIsAdminLocked] = useState(true);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Store lists
  const [inventoryList, setInventoryList] = useState<InventoryItem[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [checkoutLogs, setCheckoutLogs] = useState<CheckoutLogRecord[]>([]);

  // Add Item State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemSku, setNewItemSku] = useState('');
  const [newItemCategory, setNewItemCategory] = useState<'Microcontroller' | 'Sensor' | 'Actuator' | 'Power'>('Microcontroller');
  const [newItemQty, setNewItemQty] = useState(10);
  const [newItemVoltage, setNewItemVoltage] = useState('5V');

  useEffect(() => {
    refreshAdminData();
  }, []);

  const refreshAdminData = () => {
    setInventoryList([...mockStore.getInventory()]);
    setStudents(mockStore.getStudents());
    setCheckoutLogs([...mockStore.getCheckouts()]);
  };

  const handleUnlockAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === '8888') {
      setIsAdminLocked(false);
      setPinError(false);
      setPinInput('');
      setFeedbackMessage('Admin Portal Unlocked with PIN 8888');
    } else {
      setPinError(true);
    }
  };

  const handleEmergencyResetStock = () => {
    mockStore.emergencyResetStock();
    refreshAdminData();
    setFeedbackMessage('Stock reset to original seed quantities.');
  };

  const handleQuickRestock = () => {
    mockStore.quickRestockAll(5);
    refreshAdminData();
    setFeedbackMessage('Quick restock complete: +5 units added to all SKUs.');
  };

  const handleClearCheckouts = () => {
    const count = mockStore.clearActiveCheckouts();
    refreshAdminData();
    setFeedbackMessage(`Cleared ${count} active checkouts.`);
  };

  const handleAddNewItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName || !newItemSku) return;

    mockStore.addInventoryItem({
      sku: newItemSku,
      name: newItemName,
      category: newItemCategory,
      totalQty: newItemQty,
      availableQty: newItemQty,
      locationBin: 'Bin A-05',
      operatingVoltage: newItemVoltage,
      pinoutSummary: 'Standard header pinout.',
      handlingNotes: 'Handle with care.',
      datasheetUrl: 'https://docs.arduino.cc',
      imageUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=400&q=80',
    });

    refreshAdminData();
    setShowAddModal(false);
    setNewItemName('');
    setNewItemSku('');
    setFeedbackMessage(`Added ${newItemName} (${newItemSku}) to inventory catalog.`);
  };

  return (
    <div className="min-h-screen bg-black text-gray-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        
        {/* Header */}
        <div className="glass-panel p-6 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-white/10">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
              <Wrench className="w-7 h-7 text-cyan-400" /> Lab Admin & Teacher Portal
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              Privileged system maintenance, stock overrides, roster management, and checkout logs.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className={`px-3 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 ${
              isAdminLocked ? 'bg-amber-500/10 text-amber-400 border-amber-500/30' : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
            }`}>
              {isAdminLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              {isAdminLocked ? 'Locked (PIN: 8888)' : 'Admin Unlocked'}
            </span>
          </div>
        </div>

        {/* PIN Protection Gate */}
        {isAdminLocked ? (
          <div className="glass-panel p-8 rounded-3xl border border-amber-500/30 bg-zinc-950 flex flex-col items-center justify-center text-center max-w-md mx-auto w-full gap-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Lock className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Teacher / Admin Security Gate</h3>
              <p className="text-xs text-gray-400 mt-1">Enter Admin PIN to unlock management dashboard</p>
            </div>

            <form onSubmit={handleUnlockAdmin} className="w-full flex flex-col gap-3">
              <input
                type="password"
                maxLength={4}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Enter PIN (Default: 8888)"
                className="w-full px-4 py-3 rounded-2xl bg-black border border-white/15 text-white text-center font-mono text-lg tracking-widest focus:outline-none focus:border-amber-400"
                autoFocus
              />
              {pinError && (
                <p className="text-xs text-red-400 font-medium">Invalid Admin PIN. Default PIN is 8888.</p>
              )}
              <button
                type="submit"
                className="w-full glass-button-primary py-3 rounded-2xl font-bold text-xs shadow-glow"
              >
                Unlock Admin Portal
              </button>
            </form>
          </div>
        ) : (
          <div className="flex flex-col gap-8 animate-fadeIn">
            
            {/* Feedback Message Banner */}
            {feedbackMessage && (
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{feedbackMessage}</span>
              </div>
            )}

            {/* Quick Action Tools */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <button
                onClick={() => setShowAddModal(true)}
                className="p-5 rounded-3xl bg-zinc-950 border border-white/10 hover:border-cyan-400/50 text-left flex items-center gap-3 group transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center shrink-0">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white group-hover:text-cyan-300">Add New Component</p>
                  <p className="text-[10px] text-gray-400">Register new hardware SKU</p>
                </div>
              </button>

              <button
                onClick={handleQuickRestock}
                className="p-5 rounded-3xl bg-zinc-950 border border-white/10 hover:border-emerald-400/50 text-left flex items-center gap-3 group transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
                  <PlusCircle className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white group-hover:text-emerald-300">Quick Restock (+5)</p>
                  <p className="text-[10px] text-gray-400">Add 5 units to all items</p>
                </div>
              </button>

              <button
                onClick={handleEmergencyResetStock}
                className="p-5 rounded-3xl bg-zinc-950 border border-white/10 hover:border-amber-400/50 text-left flex items-center gap-3 group transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center shrink-0">
                  <RotateCcw className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white group-hover:text-amber-300">Emergency Reset Stock</p>
                  <p className="text-[10px] text-gray-400">Restore default seed stock</p>
                </div>
              </button>

              <button
                onClick={handleClearCheckouts}
                className="p-5 rounded-3xl bg-zinc-950 border border-white/10 hover:border-violet-400/50 text-left flex items-center gap-3 group transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-violet-500/10 text-violet-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white group-hover:text-violet-300">Clear Active Checkouts</p>
                  <p className="text-[10px] text-gray-400">Mark all loans as returned</p>
                </div>
              </button>
            </div>

            {/* Inventory Management Table */}
            <div className="glass-panel p-6 rounded-3xl border border-white/10 flex flex-col gap-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <PackageSearch className="w-5 h-5 text-cyan-400" /> Catalog Inventory Controls
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-950 text-gray-400 uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="px-4 py-3">Component</th>
                      <th className="px-4 py-3">SKU</th>
                      <th className="px-4 py-3">Total Qty</th>
                      <th className="px-4 py-3">Available Qty</th>
                      <th className="px-4 py-3 text-right">Quick Adjust</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {inventoryList.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-3 font-bold text-white">{item.name}</td>
                        <td className="px-4 py-3 font-mono text-cyan-400">{item.sku}</td>
                        <td className="px-4 py-3 text-gray-300">{item.totalQty}</td>
                        <td className="px-4 py-3 font-bold text-emerald-400">{item.availableQty}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-1">
                            <button
                              onClick={() => {
                                mockStore.updateStock(item.id, -1);
                                refreshAdminData();
                              }}
                              className="px-2 py-1 rounded bg-zinc-900 border border-white/10 hover:bg-white/10 text-xs font-bold"
                            >
                              -1
                            </button>
                            <button
                              onClick={() => {
                                mockStore.updateStock(item.id, +1);
                                refreshAdminData();
                              }}
                              className="px-2 py-1 rounded bg-zinc-900 border border-white/10 hover:bg-white/10 text-xs font-bold"
                            >
                              +1
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Full Lab-Wide System Checkout & Return Audit Stream */}
            <div className="glass-panel p-6 rounded-3xl border border-white/10 flex flex-col gap-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-4">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Clock className="w-5 h-5 text-cyan-400" /> System-Wide Master Checkout & Return Photo Audit Stream
                  </h3>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Lab-wide privileged audit log showing issue snapshots, return photos, borrower IDs, and return verifications for Class IX A.
                  </p>
                </div>
                <span className="text-xs text-gray-400 font-mono">
                  {checkoutLogs.filter(c => c.actionType === 'CHECKOUT').length} Active Loans • {checkoutLogs.filter(c => c.actionType === 'RETURN').length} Verified Returns
                </span>
              </div>

              <div className="flex flex-col gap-6">
                {checkoutLogs.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-4">No active or returned checkout logs found.</p>
                ) : (
                  checkoutLogs.map((log) => {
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

                        <span className="text-xs font-mono text-cyan-400 bg-zinc-950 px-3 py-1.5 rounded-xl border border-white/10">
                          Active Loan
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

          </div>
        )}

        {/* Add Component Modal */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-center justify-center p-4">
            <div className="glass-panel p-6 rounded-3xl max-w-md w-full border border-white/20 shadow-glass animate-scaleUp">
              <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Plus className="w-5 h-5 text-cyan-400" /> Add New Hardware Component
                </h3>
                <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAddNewItem} className="flex flex-col gap-3 text-xs">
                <div>
                  <label className="text-gray-400 font-semibold block mb-1">Component Name</label>
                  <input
                    type="text"
                    required
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    placeholder="e.g. Raspberry Pi Pico W"
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-white/10 text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-gray-400 font-semibold block mb-1">SKU</label>
                    <input
                      type="text"
                      required
                      value={newItemSku}
                      onChange={(e) => setNewItemSku(e.target.value)}
                      placeholder="MCU-PICO-W"
                      className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-white/10 text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="text-gray-400 font-semibold block mb-1">Category</label>
                    <select
                      value={newItemCategory}
                      onChange={(e: any) => setNewItemCategory(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-white/10 text-white focus:outline-none focus:border-cyan-400"
                    >
                      <option value="Microcontroller">Microcontroller</option>
                      <option value="Sensor">Sensor</option>
                      <option value="Actuator">Actuator</option>
                      <option value="Power">Power</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-gray-400 font-semibold block mb-1">Quantity</label>
                    <input
                      type="number"
                      min={1}
                      value={newItemQty}
                      onChange={(e) => setNewItemQty(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-white/10 text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="text-gray-400 font-semibold block mb-1">Voltage</label>
                    <input
                      type="text"
                      value={newItemVoltage}
                      onChange={(e) => setNewItemVoltage(e.target.value)}
                      placeholder="3.3V / 5V"
                      className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-white/10 text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                </div>

                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 glass-button-secondary py-2 rounded-xl font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 glass-button-primary py-2 rounded-xl font-semibold"
                  >
                    Add Component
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
