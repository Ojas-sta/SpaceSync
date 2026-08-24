import assert from 'node:assert';
import { mockStore } from '../../lib/supabase';
import { POST as recognizePOST } from '../../app/api/recognize-component/route';

async function runAdversarialStressSuite() {
  console.log('--- Starting Auditor Adversarial Stress Suite ---');

  // Test 1: Concurrency & Boundary on Stock
  mockStore.resetToInitialSeed();
  const esp32 = mockStore.getInventory().find(i => i.id === 'inv-esp32-001')!;
  esp32.availableQty = 1;
  const c1 = mockStore.processCheckout('stu-8a-001', esp32.id);
  const c2 = mockStore.processCheckout('stu-8a-002', esp32.id);
  assert.ok(c1 !== null, 'c1 checkout must succeed');
  assert.strictEqual(c2, null, 'c2 checkout must be rejected when stock is 0');
  assert.strictEqual(esp32.availableQty, 0, 'stock must remain 0');

  // Test 2: Injections & Exotic Payloads to Vision API
  const injectionPayloads = [
    { itemName: "'; DROP TABLE inventory; --", sku: "<script>alert(1)</script>" },
    { itemName: null, sku: undefined, category: 'Unknown' },
    { imageBase64: 'data:image/png;base64,INVALID_BASE_64_CONTENT' },
    { itemName: '🔥 Laser Cutter 9000 🚀', sku: 'ACT-LASER-99' },
    { itemName: 'A'.repeat(5000), sku: 'B'.repeat(500) },
  ];

  for (const payload of injectionPayloads) {
    const req = new Request('http://localhost:3000/api/recognize-component', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const res = await recognizePOST(req);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok(data.analysis.partName);
    assert.ok(data.analysis.operatingVoltage);
    assert.ok(Array.isArray(data.analysis.handlingWarnings));
  }

  // Test 3: Emergency reset and quick restock
  mockStore.quickRestockAll(10);
  const esp32AfterRestock = mockStore.getInventory().find(i => i.id === 'inv-esp32-001')!;
  assert.strictEqual(esp32AfterRestock.availableQty, 10);
  assert.strictEqual(esp32AfterRestock.totalQty, 25);

  mockStore.emergencyResetStock();
  const esp32AfterReset = mockStore.getInventory().find(i => i.id === 'inv-esp32-001')!;
  assert.strictEqual(esp32AfterReset.availableQty, 12);
  assert.strictEqual(esp32AfterReset.totalQty, 15);

  console.log('✅ ALL ADVERSARIAL STRESS TESTS COMPLETED SUCCESSFULLY');
}

runAdversarialStressSuite().catch((err) => {
  console.error('❌ Adversarial stress test error:', err);
  process.exit(1);
});
