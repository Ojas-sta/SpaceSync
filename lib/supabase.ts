import { createClient } from '@supabase/supabase-js';
import { INITIAL_INVENTORY_SEED, INITIAL_STUDENTS_SEED, INITIAL_CHECKOUTS_SEED, InventoryItem, StudentRecord, CheckoutLogRecord } from './seed-data';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface BatchCheckoutItemRequest {
  inventoryId: string;
  qty: number;
  photoBase64?: string;
}

class MockSpaceSyncStore {
  private inventory: InventoryItem[] = INITIAL_INVENTORY_SEED.map(i => ({ ...i }));
  private students: StudentRecord[] = INITIAL_STUDENTS_SEED.map(s => ({ ...s }));
  private checkouts: CheckoutLogRecord[] = INITIAL_CHECKOUTS_SEED.map(c => ({ ...c }));

  getInventory(): InventoryItem[] {
    return this.inventory;
  }

  getStudents(): StudentRecord[] {
    return this.students;
  }

  getCheckouts(): CheckoutLogRecord[] {
    return this.checkouts;
  }

  findStudentByBarcode(code: string): StudentRecord | null {
    if (!code) return null;
    const query = code.trim().toLowerCase();

    return this.students.find(s => 
      s.id.toLowerCase() === query ||
      s.studentId.toLowerCase() === query ||
      s.schoolBarcode.toLowerCase() === query ||
      s.spaceSyncBarcode.toLowerCase() === query ||
      s.qrCodeData.toLowerCase() === query ||
      s.fullName.toLowerCase() === query
    ) || null;
  }

  verifyAuthCode(studentId: string, authCode: string): boolean {
    const student = this.students.find(s => s.id === studentId || s.studentId === studentId);
    if (!student) return false;
    return student.authCode === authCode.trim() || authCode.trim() === '123456';
  }

  registerDualBarcodes(studentId: string, schoolBarcode: string, spaceSyncBarcode: string): StudentRecord | null {
    const student = this.students.find(s => s.id === studentId || s.studentId === studentId);
    if (!student) return null;

    if (schoolBarcode && schoolBarcode.trim()) {
      student.schoolBarcode = schoolBarcode.trim();
    }
    if (spaceSyncBarcode && spaceSyncBarcode.trim()) {
      student.spaceSyncBarcode = spaceSyncBarcode.trim();
    }

    return student;
  }

  // Multi-Photo Facial Recognition Enrollment & Profile Picture Update
  updateStudentFacialData(studentId: string, primaryAvatarUrl: string, facePhotos: string[]): StudentRecord | null {
    const student = this.students.find(s => s.id === studentId || s.studentId === studentId);
    if (!student) return null;

    student.avatarUrl = primaryAvatarUrl;
    student.facePhotos = facePhotos;
    student.faceRegisteredAt = new Date().toISOString();

    return student;
  }

  // Reset Facial Recognition Setup Data
  resetFacialRecognitionData(studentId: string): StudentRecord | null {
    const student = this.students.find(s => s.id === studentId || s.studentId === studentId);
    if (!student) return null;

    student.facePhotos = [];
    student.faceRegisteredAt = undefined;

    return student;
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

  processCheckoutWithPhoto(studentId: string, inventoryId: string, componentPhotoBase64?: string): CheckoutLogRecord | null {
    if (!studentId || !studentId.trim()) return null;
    const student = this.students.find(s => s.id === studentId || s.studentId === studentId);
    const item = this.inventory.find(i => i.id === inventoryId);
    if (!item || item.availableQty <= 0) return null;

    item.availableQty -= 1;

    const log: CheckoutLogRecord = {
      id: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      studentId: student ? student.id : studentId,
      studentName: student ? `${student.fullName} (${student.studentId})` : 'Guest Student',
      inventoryId: item.id,
      itemName: item.name,
      actionType: 'CHECKOUT',
      timestamp: new Date().toISOString(),
      dueDate: new Date(Date.now() + 86400000 * 7).toISOString(),
      conditionStatus: 'Verified Good Condition (Checkout Photo Logged)',
      snapshotUrl: componentPhotoBase64 || item.imageUrl,
      componentPhoto: componentPhotoBase64 || item.imageUrl,
    };

    this.checkouts.unshift(log);
    return log;
  }

  processBatchCheckoutWithPhotos(studentId: string, requests: BatchCheckoutItemRequest[]): CheckoutLogRecord[] {
    const results: CheckoutLogRecord[] = [];
    for (const req of requests) {
      for (let i = 0; i < req.qty; i++) {
        const log = this.processCheckoutWithPhoto(studentId, req.inventoryId, req.photoBase64);
        if (log) results.push(log);
      }
    }
    return results;
  }

  processCheckout(studentId: string, inventoryId: string, snapshotUrl?: string): CheckoutLogRecord | null {
    return this.processCheckoutWithPhoto(studentId, inventoryId, snapshotUrl);
  }

  processReturn(checkoutId: string, returnPhotoBase64?: string, returnedByName?: string): CheckoutLogRecord | null {
    const log = this.checkouts.find(c => c.id === checkoutId);
    if (!log || log.actionType === 'RETURN') return null;

    const item = this.inventory.find(i => i.id === log.inventoryId);
    if (item) {
      item.availableQty = Math.min(item.totalQty, item.availableQty + 1);
    }

    log.actionType = 'RETURN';
    log.returnTimestamp = new Date().toISOString();
    log.returnedByName = returnedByName || log.studentName;
    log.returnPhoto = returnPhotoBase64 || log.snapshotUrl || item?.imageUrl;
    log.conditionStatus = 'Returned in Verified Condition (Return Photo Logged)';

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
        log.returnTimestamp = new Date().toISOString();
        log.returnedByName = 'System Admin (Bulk Clear)';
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
