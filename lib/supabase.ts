import { createClient } from '@supabase/supabase-js';
import { INITIAL_INVENTORY_SEED, INITIAL_STUDENTS_SEED, INITIAL_CHECKOUTS_SEED, InventoryItem, StudentRecord, CheckoutLogRecord } from './seed-data';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// In-Memory Fallback State Handler for Zero-Config Offline / Demo execution
class MockSpaceSyncStore {
  private inventory: InventoryItem[] = [...INITIAL_INVENTORY_SEED];
  private students: StudentRecord[] = [...INITIAL_STUDENTS_SEED];
  private checkouts: CheckoutLogRecord[] = [...INITIAL_CHECKOUTS_SEED];

  getInventory(): InventoryItem[] {
    return this.inventory;
  }

  getStudents(): StudentRecord[] {
    return this.students;
  }

  getCheckouts(): CheckoutLogRecord[] {
    return this.checkouts;
  }

  addInventoryItem(item: Omit<InventoryItem, 'id'>): InventoryItem {
    const newItem: InventoryItem = {
      ...item,
      id: `inv-custom-${Date.now()}`,
    };
    this.inventory.unshift(newItem);
    return newItem;
  }

  updateStock(inventoryId: string, delta: number): InventoryItem | null {
    const item = this.inventory.find(i => i.id === inventoryId);
    if (!item) return null;
    item.availableQty = Math.max(0, Math.min(item.totalQty, item.availableQty + delta));
    return item;
  }

  processCheckout(studentId: string, inventoryId: string, snapshotUrl?: string): CheckoutLogRecord | null {
    if (!studentId || !studentId.trim()) return null;
    const student = this.students.find(s => s.id === studentId || s.studentId === studentId);
    const item = this.inventory.find(i => i.id === inventoryId);
    if (!item || item.availableQty <= 0) return null;

    item.availableQty -= 1;

    const log: CheckoutLogRecord = {
      id: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      studentId: student ? student.id : studentId,
      studentName: student ? student.fullName : 'Guest Student',
      inventoryId: item.id,
      itemName: item.name,
      actionType: 'CHECKOUT',
      timestamp: new Date().toISOString(),
      dueDate: new Date(Date.now() + 86400000 * 7).toISOString(), // 7 days default
      conditionStatus: 'Verified Good Condition (AI Vision Checked)',
      snapshotUrl,
    };

    this.checkouts.unshift(log);
    return log;
  }

  processReturn(checkoutId: string): CheckoutLogRecord | null {
    const log = this.checkouts.find(c => c.id === checkoutId);
    if (!log || log.actionType === 'RETURN') return null;

    const item = this.inventory.find(i => i.id === log.inventoryId);
    if (item) {
      item.availableQty = Math.min(item.totalQty, item.availableQty + 1);
    }

    log.actionType = 'RETURN';
    return log;
  }

  resetToInitialSeed(): void {
    this.inventory = INITIAL_INVENTORY_SEED.map(item => ({ ...item }));
    this.students = INITIAL_STUDENTS_SEED.map(s => ({ ...s }));
    this.checkouts = INITIAL_CHECKOUTS_SEED.map(c => ({ ...c }));
  }

  emergencyResetStock(): void {
    this.inventory = INITIAL_INVENTORY_SEED.map(item => ({ ...item }));
  }

  quickRestockAll(amount: number = 5): void {
    this.inventory.forEach(item => {
      item.totalQty += amount;
      item.availableQty += amount;
    });
  }

  clearActiveCheckouts(): number {
    let clearedCount = 0;
    this.checkouts.forEach(log => {
      if (log.actionType === 'CHECKOUT') {
        log.actionType = 'RETURN';
        const item = this.inventory.find(i => i.id === log.inventoryId);
        if (item) {
          item.availableQty = Math.min(item.totalQty, item.availableQty + 1);
        }
        clearedCount++;
      }
    });
    return clearedCount;
  }
}

export const mockStore = new MockSpaceSyncStore();
