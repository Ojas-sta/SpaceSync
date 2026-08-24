'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import { mockStore } from '@/lib/supabase';
import { InventoryItem, CheckoutLogRecord } from '@/lib/seed-data';
import { 
  PackageSearch, 
  Search, 
  Filter, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  Plus, 
  Cpu, 
  Zap, 
  ExternalLink, 
  Layers, 
  ShieldAlert, 
  ArrowUpRight, 
  RefreshCw,
  X,
  FileText
} from 'lucide-react';

export default function InventoryPage() {
  const [inventoryList, setInventoryList] = useState<InventoryItem[]>([]);
  const [checkoutLogs, setCheckoutLogs] = useState<CheckoutLogRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  
  // Selected Item Modal
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // New Item Form State
  const [newItemName, setNewItemName] = useState('');
  const [newItemSku, setNewItemSku] = useState('');
  const [newItemCategory, setNewItemCategory] = useState<'Microcontroller' | 'Sensor' | 'Actuator' | 'Power'>('Microcontroller');
  const [newItemQty, setNewItemQty] = useState(10);
  const [newItemVoltage, setNewItemVoltage] = useState('5V');
  const [newItemBin, setNewItemBin] = useState('Bin A-05');

  // Load Inventory Data & Real-Time Sync
  useEffect(() => {
    setInventoryList([...mockStore.getInventory()]);
    setCheckoutLogs([...mockStore.getCheckouts()]);

    // Connect to Server-Sent Events SSE route
    const eventSource = new EventSource('/api/events');
    eventSource.onmessage = (event) => {
      // Re-sync store state
      setInventoryList([...mockStore.getInventory()]);
      setCheckoutLogs([...mockStore.getCheckouts()]);
    };

    return () => eventSource.close();
  }, []);

  const handleRefresh = () => {
    setInventoryList([...mockStore.getInventory()]);
    setCheckoutLogs([...mockStore.getCheckouts()]);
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

  // Calculate Metrics
  const totalItems = inventoryList.reduce((acc, i) => acc + i.totalQty, 0);
  const totalAvailable = inventoryList.reduce((acc, i) => acc + i.availableQty, 0);
  const totalBorrowed = totalItems - totalAvailable;
  const overdueCount = checkoutLogs.filter(c => c.actionType === 'CHECKOUT' && new Date(c.dueDate) < new Date()).length;

  // Add Item Handler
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

    setInventoryList([...mockStore.getInventory()]);
    setShowAddModal(false);
    setNewItemName('');
    setNewItemSku('');
  };

  // Return Checkout Item
  const handleReturnItem = (checkoutId: string) => {
    mockStore.processReturn(checkoutId);
    setInventoryList([...mockStore.getInventory()]);
    setCheckoutLogs([...mockStore.getCheckouts()]);
  };

  return (
    <div className="min-h-screen bg-space-950 text-gray-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        
        {/* Header & Metrics Dashboard */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
              <PackageSearch className="w-7 h-7 text-cyan-400" /> SpaceSync Real-Time Inventory
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              Live stock metrics, active checkouts, overdue tracking, and AI component pinouts.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleRefresh}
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
          {/* Search Input */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search component name, SKU, or bin..."
              className="w-full pl-10 pr-4 py-2 bg-space-900 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
            {['ALL', 'MICROCONTROLLER', 'SENSOR', 'ACTUATOR', 'POWER'].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-cyan-500 text-space-950 shadow-glow'
                    : 'text-gray-400 hover:text-white bg-space-900/60'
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
              <thead className="bg-space-900/90 text-gray-400 uppercase tracking-wider text-[10px] border-b border-white/10">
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
                        <span className="px-2.5 py-1 rounded-full bg-space-900 text-gray-300 border border-white/10 font-medium text-[10px]">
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

        {/* Active Checkout Logs Stream */}
        <div className="glass-panel p-6 rounded-3xl border border-white/10">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-cyan-400" /> Active Student Checkout Stream
            </h3>
            <span className="text-xs text-gray-400">{checkoutLogs.filter(c => c.actionType === 'CHECKOUT').length} Active Logs</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {checkoutLogs.map((log) => {
              const isOverdue = log.actionType === 'CHECKOUT' && new Date(log.dueDate) < new Date();

              return (
                <div
                  key={log.id}
                  className={`p-4 rounded-2xl border flex items-center justify-between transition-all ${
                    log.actionType === 'RETURN'
                      ? 'bg-space-900/40 border-white/5 opacity-60'
                      : isOverdue
                      ? 'bg-amber-500/10 border-amber-500/30'
                      : 'bg-space-900/80 border-cyan-500/20'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm">{log.itemName}</span>
                      <span className={`text-[9px] uppercase px-2 py-0.5 rounded font-bold ${
                        log.actionType === 'RETURN'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : isOverdue
                          ? 'bg-amber-500/20 text-amber-400'
                          : 'bg-cyan-500/20 text-cyan-400'
                      }`}>
                        {log.actionType === 'RETURN' ? 'Returned' : isOverdue ? 'Overdue' : 'Active Checkout'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-300 mt-1">
                      Student: <span className="text-white font-semibold">{log.studentName}</span>
                    </p>
                    <p className="text-[10px] text-gray-400 font-mono mt-0.5">
                      Due: {new Date(log.dueDate).toLocaleDateString()}
                    </p>
                  </div>

                  {log.actionType === 'CHECKOUT' && (
                    <button
                      onClick={() => handleReturnItem(log.id)}
                      className="glass-button-primary px-3 py-1.5 rounded-xl text-xs"
                    >
                      Return Item
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Component Spec Detail Modal */}
        {selectedItem && (
          <div className="fixed inset-0 z-50 bg-space-950/80 backdrop-blur-md flex items-center justify-center p-4">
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
                  <p className="p-3 rounded-xl bg-space-900 border border-white/10 text-gray-300 font-mono">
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

        {/* Add Component Modal */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 bg-space-950/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="glass-panel p-6 rounded-3xl max-w-md w-full border border-white/20 shadow-glass animate-scaleUp">
              <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Plus className="w-5 h-5 text-cyan-400" /> Add New STEM Hardware Component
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
                    className="w-full px-3 py-2 rounded-xl bg-space-900 border border-white/10 text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-gray-400 font-semibold block mb-1">SKU Identifier</label>
                    <input
                      type="text"
                      required
                      value={newItemSku}
                      onChange={(e) => setNewItemSku(e.target.value)}
                      placeholder="MCU-PICO-W"
                      className="w-full px-3 py-2 rounded-xl bg-space-900 border border-white/10 text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="text-gray-400 font-semibold block mb-1">Category</label>
                    <select
                      value={newItemCategory}
                      onChange={(e: any) => setNewItemCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-space-900 border border-white/10 text-white focus:outline-none focus:border-cyan-400"
                    >
                      <option value="Microcontroller">Microcontroller</option>
                      <option value="Sensor">Sensor</option>
                      <option value="Actuator">Actuator</option>
                      <option value="Power">Power</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-gray-400 font-semibold block mb-1">Total Quantity</label>
                    <input
                      type="number"
                      min={1}
                      value={newItemQty}
                      onChange={(e) => setNewItemQty(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-space-900 border border-white/10 text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="text-gray-400 font-semibold block mb-1">Voltage</label>
                    <input
                      type="text"
                      value={newItemVoltage}
                      onChange={(e) => setNewItemVoltage(e.target.value)}
                      placeholder="3.3V / 5V"
                      className="w-full px-3 py-2 rounded-xl bg-space-900 border border-white/10 text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="text-gray-400 font-semibold block mb-1">Storage Bin</label>
                    <input
                      type="text"
                      value={newItemBin}
                      onChange={(e) => setNewItemBin(e.target.value)}
                      placeholder="Bin A-05"
                      className="w-full px-3 py-2 rounded-xl bg-space-900 border border-white/10 text-white focus:outline-none focus:border-cyan-400"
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
