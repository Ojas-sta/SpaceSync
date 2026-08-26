/**
 * SpaceSync — Seed Data (Class IX A roster + STEM hardware catalog)
 * -----------------------------------------------------------------
 * Names and admission numbers are EXACT per BENCHMARK_SPEC.md §2. Do not edit.
 * All image/photo fields use inline SVG data-URI placeholders so the UI renders
 * with zero external asset files; live camera captures replace them at runtime.
 */

import type { CheckoutLogRecord, InventoryItem, StudentRecord } from '@/lib/types';

/* ------------------------------ placeholders ----------------------------- */

export const AVATAR_PLACEHOLDER =
  'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI5NiIgaGVpZ2h0PSI5NiI+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMGU3NDkwIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjN2MzYWVkIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9Ijk2IiBoZWlnaHQ9Ijk2IiByeD0iNDgiIGZpbGw9InVybCgjZykiLz48Y2lyY2xlIGN4PSI0OCIgY3k9IjM4IiByPSIxNSIgZmlsbD0iIzAwMDAwMDU1Ii8+PHBhdGggZD0iTTE4IDg4YzQtMTggMTYtMjYgMzAtMjZzMjYgOCAzMCAyNnoiIGZpbGw9IiMwMDAwMDA1NSIvPjwvc3ZnPg==';

export const FACE_PHOTO_PLACEHOLDER =
  'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMjAiIGhlaWdodD0iMjQwIj48cmVjdCB3aWR0aD0iMzIwIiBoZWlnaHQ9IjI0MCIgZmlsbD0iIzA1MDcwYyIvPjxlbGxpcHNlIGN4PSIxNjAiIGN5PSIxMjAiIHJ4PSI1MiIgcnk9IjY2IiBmaWxsPSJub25lIiBzdHJva2U9IiMyMmQzZWUiIHN0cm9rZS13aWR0aD0iMiIgb3BhY2l0eT0iMC43Ii8+PGNpcmNsZSBjeD0iMTQwIiBjeT0iMTA1IiByPSI0IiBmaWxsPSIjMjJkM2VlIi8+PGNpcmNsZSBjeD0iMTgwIiBjeT0iMTA1IiByPSI0IiBmaWxsPSIjMjJkM2VlIi8+PHRleHQgeD0iMTYwIiB5PSIyMTUiIGZvbnQtZmFtaWx5PSJtb25vc3BhY2UiIGZvbnQtc2l6ZT0iMTIiIGZpbGw9IiM2N2U4ZjkiIHRleHQtYW5jaG9yPSJtaWRkbGUiPkZBQ0UgRU5ST0xMTUVOVCBQTEFDRUhPTERFUjwvdGV4dD48L3N2Zz4=';

export const CAMERA_SNAPSHOT_PLACEHOLDER =
  'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMjAiIGhlaWdodD0iMjQwIj48cmVjdCB3aWR0aD0iMzIwIiBoZWlnaHQ9IjI0MCIgZmlsbD0iIzA1MDcwYyIvPjxyZWN0IHg9IjI0IiB5PSIyNCIgd2lkdGg9IjI3MiIgaGVpZ2h0PSIxNjgiIHJ4PSIxMiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMzRkMzk5IiBzdHJva2Utd2lkdGg9IjIiIG9wYWNpdHk9IjAuNyIgc3Ryb2tlLWRhc2hhcnJheT0iOCA2Ii8+PHRleHQgeD0iMTYwIiB5PSIyMjAiIGZvbnQtZmFtaWx5PSJtb25vc3BhY2UiIGZvbnQtc2l6ZT0iMTIiIGZpbGw9IiM2ZWU3YjciIHRleHQtYW5jaG9yPSJtaWRkbGUiPktJT1NLIENBTUVSQSBTTkFQU0hPVCBQTEFDRUhPTERFUjwvdGV4dD48L3N2Zz4=';

/* ------------------------------- constants -------------------------------- */

/** Security PIN hierarchy (BENCHMARK_SPEC.md §1 / §4). */
export const STUDENT_AUTH_PIN = '123456';
export const ADMIN_OVERRIDE_PIN = '8888';

/** Standard loan window: 7 days from issue. */
export const LOAN_PERIOD_DAYS = 7;

/* --------------------------- Class IX A roster ---------------------------- */

const qr = (admissionNo: string, schoolBarcode: string) =>
  JSON.stringify({ system: 'SpaceSync', admissionNo, schoolBarcode, className: 'Class IX A' });

const faceAngles = (): string[] => [FACE_PHOTO_PLACEHOLDER, FACE_PHOTO_PLACEHOLDER, FACE_PHOTO_PLACEHOLDER];

export const STUDENTS: StudentRecord[] = [
  {
    id: 'stu-ixa-1109',
    studentId: 'I-16/1109',
    fullName: 'ADYANSH SHARMA',
    className: 'Class IX A',
    avatarUrl: AVATAR_PLACEHOLDER,
    schoolBarcode: 'SCH-IXA-1109',
    spaceSyncBarcode: 'SPSK-IXA-1109',
    qrCodeData: qr('I-16/1109', 'SCH-IXA-1109'),
    authCode: STUDENT_AUTH_PIN,
    facePhotos: faceAngles(),
    faceRegisteredAt: '2025-08-01T08:30:00.000Z',
  },
  {
    id: 'stu-ixa-1110',
    studentId: 'I-16/1110',
    fullName: 'AKSHAJ MADIYAL',
    className: 'Class IX A',
    avatarUrl: AVATAR_PLACEHOLDER,
    schoolBarcode: 'SCH-IXA-1110',
    spaceSyncBarcode: 'SPSK-IXA-1110',
    qrCodeData: qr('I-16/1110', 'SCH-IXA-1110'),
    authCode: STUDENT_AUTH_PIN,
    facePhotos: faceAngles(),
    faceRegisteredAt: '2025-08-01T08:34:00.000Z',
  },
  {
    id: 'stu-ixa-1111',
    studentId: 'I-16/1111',
    fullName: 'AKSHAJ MAHESHWARI',
    className: 'Class IX A',
    avatarUrl: AVATAR_PLACEHOLDER,
    schoolBarcode: 'SCH-IXA-1111',
    spaceSyncBarcode: 'SPSK-IXA-1111',
    qrCodeData: qr('I-16/1111', 'SCH-IXA-1111'),
    authCode: STUDENT_AUTH_PIN,
    facePhotos: faceAngles(),
    faceRegisteredAt: '2025-08-01T08:38:00.000Z',
  },
  {
    id: 'stu-ixa-1112',
    studentId: 'I-16/1112',
    fullName: 'APOORV MADHONIA',
    className: 'Class IX A',
    avatarUrl: AVATAR_PLACEHOLDER,
    schoolBarcode: 'SCH-IXA-1112',
    spaceSyncBarcode: 'SPSK-IXA-1112',
    qrCodeData: qr('I-16/1112', 'SCH-IXA-1112'),
    authCode: STUDENT_AUTH_PIN,
    facePhotos: faceAngles(),
    faceRegisteredAt: '2025-08-01T08:42:00.000Z',
  },
  {
    id: 'stu-ixa-1113',
    studentId: 'I-16/1113',
    fullName: 'KAUSTAV CHOUDHARY',
    className: 'Class IX A',
    avatarUrl: AVATAR_PLACEHOLDER,
    schoolBarcode: 'SCH-IXA-1113',
    spaceSyncBarcode: 'SPSK-IXA-1113',
    qrCodeData: qr('I-16/1113', 'SCH-IXA-1113'),
    authCode: STUDENT_AUTH_PIN,
    facePhotos: faceAngles(),
    faceRegisteredAt: '2025-08-01T08:46:00.000Z',
  },
  {
    id: 'stu-ixa-1114',
    studentId: 'I-16/1114',
    fullName: 'OJAS SINGH',
    className: 'Class IX A',
    avatarUrl: AVATAR_PLACEHOLDER,
    schoolBarcode: 'SCH-IXA-1114',
    spaceSyncBarcode: 'SPSK-IXA-1114',
    qrCodeData: qr('I-16/1114', 'SCH-IXA-1114'),
    authCode: STUDENT_AUTH_PIN,
    facePhotos: faceAngles(),
    faceRegisteredAt: '2025-08-01T08:50:00.000Z',
  },
];

/* ------------------------- STEM hardware catalog -------------------------- */

export const INVENTORY_ITEMS: InventoryItem[] = [
  {
    id: 'inv-esp32-nodemcu',
    sku: 'SS-MCU-ESP32',
    name: 'ESP32 NodeMCU Development Board',
    category: 'Microcontroller',
    totalQty: 12,
    availableQty: 9,
    locationBin: 'BIN-A1-R2',
    operatingVoltage: '3.3V (VIN 5V via USB)',
    pinoutSummary:
      '38-pin board. GPIO 0–25 mapped to labeled pins D0–D12/D35–D36; ADC1_CH0–CH7 on GPIO 32–39; 2× DAC on GPIO 25/26; I2C default SDA=GPIO21, SCL=GPIO22; UART0 TX=GPIO1/RX=GPIO3; SPI VSPI MOSI=GPIO23, MISO=GPIO19, SCK=GPIO18, CS=GPIO5; EN button resets, BOOT (GPIO0) held low enters flash mode.',
    handlingNotes:
      'Strictly 3.3V logic — NEVER feed 5V into any GPIO. Power only from VIN or micro-USB. Hold BOOT while flashing if upload fails. Avoid static discharge on the exposed antenna area; keep metal enclosures away from the PCB Wi-Fi antenna.',
    datasheetUrl:
      'https://www.espressif.com/sites/default/files/documentation/esp32_datasheet_en.pdf',
    imageUrl: CAMERA_SNAPSHOT_PLACEHOLDER,
  },
  {
    id: 'inv-arduino-uno-r3',
    sku: 'SS-MCU-UNOR3',
    name: 'Arduino Uno R3 Microcontroller',
    category: 'Microcontroller',
    totalQty: 10,
    availableQty: 7,
    locationBin: 'BIN-A1-R1',
    operatingVoltage: '5V logic (VIN 7–12V recommended)',
    pinoutSummary:
      '14 digital I/O (D0–D13, D3/5/6/9/10/11 PWM), 6 analog inputs A0–A5 (10-bit ADC); I2C on A4=SDA / A5=SCL; SPI on D11=MOSI / D12=MISO / D13=SCK; each pin max 20mA continuous (40mA absolute), 3.3V pin supplies 50mA max, total 200mA across all pins.',
    handlingNotes:
      'Never source more than 200mA total from the 5V rail — servos and motors need external power with common GND. Disconnect shields before hot-plugging USB. Reverse-polarity on VIN will kill the regulator; double-check barrel-jack polarity before power-on.',
    datasheetUrl:
      'https://docs.arduino.cc/resources/datasheets/A000066-datasheet.pdf',
    imageUrl: CAMERA_SNAPSHOT_PLACEHOLDER,
  },
  {
    id: 'inv-mpu6050-imu',
    sku: 'SS-SEN-MPU6050',
    name: 'MPU6050 6-Axis Gyroscope & Accelerometer',
    category: 'Sensor',
    totalQty: 15,
    availableQty: 12,
    locationBin: 'BIN-B2-S4',
    operatingVoltage: '3.3V–5V (on-board regulator, logic 3.3V)',
    pinoutSummary:
      '8-pin breakout: VCC, GND, SCL (I2C clock, 400kHz max), SDA (I2C data), XDA/XCL (aux I2C pass-through for magnetometer), AD0 (address select: LOW=0x68, HIGH=0x69), INT (motion-detect interrupt output). Registers start at 0x3B (ACCEL_XOUT_H).',
    handlingNotes:
      'Do NOT drop or tap sharply — MEMS die is fragile. Keep magnets and loudspeakers ≥10cm away during calibration; place flat and still for ~5s after power-up before reading offsets. Pull AD0 to GND for default I2C address 0x68.',
    datasheetUrl:
      'https://www.invensense.com/wp-content/uploads/2015/02/MPU-6000-Datasheet1.pdf',
    imageUrl: CAMERA_SNAPSHOT_PLACEHOLDER,
  },
  {
    id: 'inv-sg90-servo',
    sku: 'SS-ACT-SG90',
    name: 'SG90 Micro Servo Motor 9g',
    category: 'Actuator',
    totalQty: 8,
    availableQty: 6,
    locationBin: 'BIN-C1-T3',
    operatingVoltage: '4.8V–6.0V DC',
    pinoutSummary:
      '3-wire lead: ORANGE = PWM signal (50Hz, 500–2400µs pulse ≈ 0°–180°), RED = V+, BROWN = GND. Control from any digital/PWM pin but signal is 3.3V/5V tolerant; stall current ≈ 650mA at 6V — always use a separate supply.',
    handlingNotes:
      'NEVER force the horn by hand beyond travel stops — strips the nylon gears instantly. Power from a dedicated 5V BEC/battery pack, never the Arduino 5V pin. Detach the signal PWM when idle for long sessions to avoid buzz-heating the motor.',
    datasheetUrl:
      'http://www.ee.ic.ac.uk/pcheung/teaching/DE1_EE/stores/sg90_datasheet.pdf',
    imageUrl: CAMERA_SNAPSHOT_PLACEHOLDER,
  },
  {
    id: 'inv-hcsr04-ultrasonic',
    sku: 'SS-SEN-HCSR04',
    name: 'HC-SR04 Ultrasonic Distance Sensor',
    category: 'Sensor',
    totalQty: 10,
    availableQty: 8,
    locationBin: 'BIN-B1-S2',
    operatingVoltage: '5V DC (logic 5V — level-shift for ESP32)',
    pinoutSummary:
      '4 pins: VCC (5V), TRIG (10µs HIGH pulse starts a burst), ECHO (goes HIGH for a duration proportional to distance: cm ≈ µs / 58), GND. Measuring range 2cm–400cm, ±3mm accuracy, beam angle ≈ 15°.',
    handlingNotes:
      'The ECHO pin outputs 5V — use a resistor divider (1kΩ/2kΩ) or level shifter before feeding an ESP32 GPIO. Do not trigger faster than every 60ms to avoid echo cross-talk. Wipe dust off the two transducer cans gently; solvents damage the mesh.',
    datasheetUrl:
      'https://cdn.sparkfun.com/datasheets/Sensors/Proximity/HCSR04.pdf',
    imageUrl: CAMERA_SNAPSHOT_PLACEHOLDER,
  },
];

/* --------------------- Loan & Return audit ledger seed -------------------- */

export const CHECKOUT_LOGS: CheckoutLogRecord[] = [
  {
    id: 'log-seed-0001',
    studentId: 'I-16/1109',
    studentName: 'ADYANSH SHARMA',
    inventoryId: 'inv-esp32-nodemcu',
    itemName: 'ESP32 NodeMCU Development Board',
    actionType: 'RETURN',
    timestamp: '2025-08-18T09:12:00.000Z',
    returnTimestamp: '2025-08-21T15:40:00.000Z',
    returnedByName: 'ADYANSH SHARMA',
    dueDate: '2025-08-25T00:00:00.000Z',
    conditionStatus: 'Good',
    snapshotUrl: CAMERA_SNAPSHOT_PLACEHOLDER,
    componentPhoto: CAMERA_SNAPSHOT_PLACEHOLDER,
    returnPhoto: CAMERA_SNAPSHOT_PLACEHOLDER,
  },
  {
    id: 'log-seed-0002',
    studentId: 'I-16/1112',
    studentName: 'APOORV MADHONIA',
    inventoryId: 'inv-mpu6050-imu',
    itemName: 'MPU6050 6-Axis Gyroscope & Accelerometer',
    actionType: 'CHECKOUT',
    timestamp: '2025-08-24T10:05:00.000Z',
    returnTimestamp: null,
    returnedByName: null,
    dueDate: '2025-08-31T00:00:00.000Z',
    conditionStatus: 'Good',
    snapshotUrl: CAMERA_SNAPSHOT_PLACEHOLDER,
    componentPhoto: null,
    returnPhoto: null,
  },
  {
    id: 'log-seed-0003',
    studentId: 'I-16/1114',
    studentName: 'OJAS SINGH',
    inventoryId: 'inv-sg90-servo',
    itemName: 'SG90 Micro Servo Motor 9g',
    actionType: 'CHECKOUT',
    timestamp: '2025-08-25T08:47:00.000Z',
    returnTimestamp: null,
    returnedByName: null,
    dueDate: '2025-09-01T00:00:00.000Z',
    conditionStatus: 'Good',
    snapshotUrl: CAMERA_SNAPSHOT_PLACEHOLDER,
    componentPhoto: null,
    returnPhoto: null,
  },
];
