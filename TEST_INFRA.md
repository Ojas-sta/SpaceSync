# Test Infrastructure & Execution Architecture (SpaceSync)

## 1. Overview & Test Philosophy
SpaceSync employs an **opaque-box CLI-driven test runner architecture** designed to validate the entire STEM Lab Kiosk & Inventory Management system without requiring heavy browser dependencies, third-party cloud services, or external network connectivity.

### Core Testing Pillars:
1. **Opaque-Box Verification**: The test suite exercises public HTTP API contracts, business state operations, DOM layout dimensions, and security boundaries from an external vantage point.
2. **Deterministic & Zero-Flake**: Uses seeded in-memory state models and synthetic multimodal vision engines to ensure 100% reproducible execution across local development and CI/CD pipelines.
3. **Multi-Tiered Coverage**:
   - **Tier 1**: Feature Coverage (≥5 tests per requirement R1-R5 = 25 tests)
   - **Tier 2**: Boundary & Corner Cases (≥5 tests per requirement R1-R5 = 25 tests)
   - **Tier 3**: Cross-Feature Interaction Combinations (5 tests)
   - **Tier 4**: Real-World Application Workflows (5 tests)
   - **Total**: 60 Comprehensive Test Cases

---

## 2. Test Execution Command & Environment

### Primary Test Execution:
```bash
# Execute full opaque-box E2E test suite
npx tsx scripts/run-e2e-tests.ts
```

### Supplementary Verification Commands:
```bash
# TypeScript compiler verification (zero syntax / type errors)
npx tsc --noEmit

# Production Next.js build verification
npm run build
```

---

## 3. Test Runner Architecture

```
                               +-------------------------------------+
                               |   scripts/run-e2e-tests.ts          |
                               |   (CLI Opaque-Box Test Runner)      |
                               +------------------+------------------+
                                                  |
                     +----------------------------+----------------------------+
                     |                            |                            |
         +-----------v-----------+    +-----------v-----------+    +-----------v-----------+
         | Tier 1: Feature Tests |    | Tier 2: Boundary Tests|    | Tier 3: Combinations  |
         | (25 Test Cases)       |    | (25 Test Cases)       |    | & Tier 4: Scenarios   |
         | R1 - R5 Full Scope    |    | Edge & Stress Logic   |    | (10 Test Cases)       |
         +-----------+-----------+    +-----------+-----------+    +-----------+-----------+
                     |                            |                            |
                     +----------------------------+----------------------------+
                                                  |
                               +------------------v------------------+
                               |   System Under Test (SUT) Modules   |
                               |-------------------------------------|
                               | • /app/api/recognize-component      |
                               | • /app/api/events (SSE Stream)      |
                               | • lib/supabase.ts (Store Engine)    |
                               | • lib/seed-data.ts (Catalog/Roster) |
                               | • DOM/CSS Layout Spec Assertions    |
                               +------------------+------------------+
                                                  |
                               +------------------v------------------+
                               | Test Results Reporter & Metrics     |
                               | • Colorized Terminal Output         |
                               | • Pass/Fail Execution Summary       |
                               | • test-results.json Artifact        |
                               +-------------------------------------+
```

---

## 4. Test Suite Structure & Modules

| Module / Layer | Verification Target | Method / Contract |
|---|---|---|
| **API Endpoints** | `/app/api/recognize-component`<br>`/app/api/events` | HTTP Request/Response simulation, JSON schema validation, error code validation |
| **Kiosk Security** | Admin PIN Lock Modal (`8888`) | Authorization logic, string/type sanitization, brute-force resistance |
| **Data & Inventory** | Stock counts, checkout logs, return operations | State mutation assertions, stock bounds, overdue timestamp calculus |
| **Print Station** | ISO/IEC 7810 ID-1 PVC canvas (85.60mm × 53.98mm) | Aspect ratio (1.58577), CSS `@media print` rules, Code 128 & QR payloads |
| **Design Scheme** | Apple Fluid UI tokens, Glassmorphism, Spring configs | Theme token constants, active scale styles, typography tracking |

---

## 5. Pass / Fail Criteria & Exit Codes

1. **Clean Zero-Error Exit**: The test suite exits with process code `0` if and only if **100% of the 60 test cases pass**.
2. **Any Failure Halts with Code 1**: If any assertion fails, the test runner outputs a detailed diff, stack trace, and exits with code `1`.
3. **No Uncaught Exceptions**: All async promises, fetch fallbacks, and stream connections must resolve cleanly without unhandled rejections.
4. **Performance Threshold**: The complete suite of 60 test cases must execute within **< 3.0 seconds** total execution time.
