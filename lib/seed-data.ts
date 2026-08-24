export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: 'Microcontroller' | 'Sensor' | 'Actuator' | 'Power' | 'Module';
  totalQty: number;
  availableQty: number;
  locationBin: string;
  operatingVoltage: string;
  pinoutSummary: string;
  handlingNotes: string;
  datasheetUrl: string;
  imageUrl: string;
}

export interface StudentRecord {
  id: string;
  studentId: string; // Admission Number e.g. I-16/1109
  fullName: string;
  className: string; // Class IX A
  avatarUrl: string;
  schoolBarcode: string; // Given by school
  spaceSyncBarcode: string; // Printable SpaceSync Barcode / QR
  qrCodeData: string;
  authCode: string; // 6-digit auth PIN (default: 123456)
  facePhotos?: string[]; // Array of multi-angle facial recognition photos
  faceRegisteredAt?: string;
}

export interface CheckoutLogRecord {
  id: string;
  studentId: string;
  studentName: string; // Who issued / borrowed
  inventoryId: string;
  itemName: string;
  actionType: 'CHECKOUT' | 'RETURN';
  timestamp: string; // Issued timestamp
  returnTimestamp?: string; // Returned timestamp
  returnedByName?: string; // Who returned / verified return
  dueDate: string;
  conditionStatus: string;
  snapshotUrl?: string; // High-res checkout photo
  componentPhoto?: string; // High-res component snapshot during checkout
  returnPhoto?: string; // High-res component snapshot during return
}

export const INITIAL_INVENTORY_SEED: InventoryItem[] = [
  {
    id: 'inv-esp32-001',
    sku: 'MCU-ESP32-DEV',
    name: 'ESP32 NodeMCU Development Board',
    category: 'Microcontroller',
    totalQty: 15,
    availableQty: 12,
    locationBin: 'Bin A-01',
    operatingVoltage: '3.3V (5V USB)',
    pinoutSummary: 'Dual-core Xtensa 32-bit LX6, 36 GPIOs, 12-bit ADC, Capacitive Touch, Wi-Fi 802.11 b/g/n & Bluetooth v4.2 BR/EDR/BLE.',
    handlingNotes: 'ESD sensitive. Operate IO at 3.3V max; 5V directly on GPIO will permanently damage pin logic gates.',
    datasheetUrl: 'https://www.espressif.com/sites/default/files/documentation/esp32_datasheet_en.pdf',
    imageUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'inv-ard-uno-002',
    sku: 'MCU-ARD-UNO-R3',
    name: 'Arduino Uno R3 Microcontroller',
    category: 'Microcontroller',
    totalQty: 20,
    availableQty: 18,
    locationBin: 'Bin A-02',
    operatingVoltage: '5V (7-12V Vin)',
    pinoutSummary: 'ATmega328P, 14 Digital IO (6 PWM), 6 Analog Inputs, 16 MHz Crystal Oscillator, USB Type-B Interface.',
    handlingNotes: 'Sturdy 5V tolerant board. Ensure DC power jack supply does not exceed 12V DC to prevent voltage regulator overheating.',
    datasheetUrl: 'https://docs.arduino.cc/resources/datasheets/A000066-datasheet.pdf',
    imageUrl: 'https://images.unsplash.com/photo-1553406830-ef2513450d76?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'inv-mpu6050-003',
    sku: 'SEN-IMU-6050',
    name: 'MPU6050 6-Axis Gyroscope & Accelerometer',
    category: 'Sensor',
    totalQty: 12,
    availableQty: 9,
    locationBin: 'Bin B-04',
    operatingVoltage: '3.3V - 5V (Onboard Regulator)',
    pinoutSummary: 'I2C Interface (Address 0x68/0x69). 3-axis Gyro (+-250/500/1000/2000dps) + 3-axis Accelerometer (+-2g/4g/8g/16g).',
    handlingNotes: 'Connect VCC to 3.3V or 5V, SDA to I2C Data, SCL to I2C Clock. Avoid mechanical drops during calibration.',
    datasheetUrl: 'https://invensense.tdk.com/wp-content/uploads/2015/02/MPU-6000-Datasheet1.pdf',
    imageUrl: 'https://images.unsplash.com/photo-1608564697071-ddf911d81370?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'inv-sg90-004',
    sku: 'ACT-SER-SG90',
    name: 'SG90 Micro Servo Motor 9g',
    category: 'Actuator',
    totalQty: 30,
    availableQty: 24,
    locationBin: 'Bin C-01',
    operatingVoltage: '4.8V - 6.0V',
    pinoutSummary: 'Orange = PWM Control Signal, Red = VCC (5V), Brown = Ground (GND). Rotation angle: 180 degrees.',
    handlingNotes: 'Do not force rotation manually when unpowered to prevent internal nylon gear stripping. Use external power source for heavy loads.',
    datasheetUrl: 'http://www.ee.ic.ac.uk/pcheung/teaching/DE1_EE/stores/sg90_datasheet.pdf',
    imageUrl: 'https://images.unsplash.com/photo-1563770660941-20978e870e26?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'inv-hcsr04-005',
    sku: 'SEN-ULT-HCSR04',
    name: 'HC-SR04 Ultrasonic Distance Sensor',
    category: 'Sensor',
    totalQty: 25,
    availableQty: 20,
    locationBin: 'Bin B-02',
    operatingVoltage: '5V DC',
    pinoutSummary: 'VCC = 5V, Trig = Trigger Input (10us pulse), Echo = Echo Output (Pulse width proportional to distance), GND = Ground.',
    handlingNotes: 'Effective range: 2cm to 400cm. Ensure clear line of sight. Echo pin outputs 5V TTL pulse.',
    datasheetUrl: 'https://cdn.sparkfun.com/datasheets/Sensors/Proximity/HCSR04.pdf',
    imageUrl: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=400&q=80',
  },
];

export const INITIAL_STUDENTS_SEED: StudentRecord[] = [
  {
    id: 'stu-ixa-001',
    studentId: 'I-16/1109',
    fullName: 'ADYANSH SHARMA',
    className: 'Class IX A',
    avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80',
    schoolBarcode: 'SCH-IXA-1109',
    spaceSyncBarcode: 'SPSK-IXA-1109',
    qrCodeData: 'I-16/1109-ADYANSH',
    authCode: '123456',
    facePhotos: [
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80',
    ],
  },
  {
    id: 'stu-ixa-002',
    studentId: 'I-16/1110',
    fullName: 'AKSHAJ MADIYAL',
    className: 'Class IX A',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    schoolBarcode: 'SCH-IXA-1110',
    spaceSyncBarcode: 'SPSK-IXA-1110',
    qrCodeData: 'I-16/1110-AKSHAJ-M',
    authCode: '123456',
    facePhotos: [
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    ],
  },
  {
    id: 'stu-ixa-003',
    studentId: 'I-16/1111',
    fullName: 'AKSHAJ MAHESHWARI',
    className: 'Class IX A',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
    schoolBarcode: 'SCH-IXA-1111',
    spaceSyncBarcode: 'SPSK-IXA-1111',
    qrCodeData: 'I-16/1111-AKSHAJ-MAH',
    authCode: '123456',
    facePhotos: [
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
    ],
  },
  {
    id: 'stu-ixa-004',
    studentId: 'I-16/1112',
    fullName: 'APOORV MADHONIA',
    className: 'Class IX A',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    schoolBarcode: 'SCH-IXA-1112',
    spaceSyncBarcode: 'SPSK-IXA-1112',
    qrCodeData: 'I-16/1112-APOORV',
    authCode: '123456',
    facePhotos: [
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    ],
  },
  {
    id: 'stu-ixa-005',
    studentId: 'I-16/1113',
    fullName: 'KAUSTAV CHOUDHARY',
    className: 'Class IX A',
    avatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=200&q=80',
    schoolBarcode: 'SCH-IXA-1113',
    spaceSyncBarcode: 'SPSK-IXA-1113',
    qrCodeData: 'I-16/1113-KAUSTAV',
    authCode: '123456',
    facePhotos: [
      'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=200&q=80',
    ],
  },
  {
    id: 'stu-ixa-006',
    studentId: 'I-16/1114',
    fullName: 'OJAS SINGH',
    className: 'Class IX A',
    avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=200&q=80',
    schoolBarcode: 'SCH-IXA-1114',
    spaceSyncBarcode: 'SPSK-IXA-1114',
    qrCodeData: 'I-16/1114-OJAS',
    authCode: '123456',
    facePhotos: [
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=200&q=80',
    ],
  },
];

export const INITIAL_CHECKOUTS_SEED: CheckoutLogRecord[] = [
  {
    id: 'chk-101',
    studentId: 'stu-ixa-006',
    studentName: 'OJAS SINGH',
    inventoryId: 'inv-esp32-001',
    itemName: 'ESP32 NodeMCU Development Board',
    actionType: 'CHECKOUT',
    timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
    dueDate: new Date(Date.now() + 86400000 * 5).toISOString(),
    conditionStatus: 'Good Working Order (Checkout Photo Logged)',
    snapshotUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=400&q=80',
    componentPhoto: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'chk-102',
    studentId: 'stu-ixa-001',
    studentName: 'ADYANSH SHARMA',
    inventoryId: 'inv-mpu6050-003',
    itemName: 'MPU6050 6-Axis Gyroscope & Accelerometer',
    actionType: 'RETURN',
    timestamp: new Date(Date.now() - 86400000 * 6).toISOString(),
    returnTimestamp: new Date(Date.now() - 86400000 * 1).toISOString(),
    returnedByName: 'ADYANSH SHARMA (I-16/1109)',
    dueDate: new Date(Date.now() - 86400000 * 1).toISOString(),
    conditionStatus: 'Returned in Verified Condition (Return Photo Logged)',
    snapshotUrl: 'https://images.unsplash.com/photo-1608564697071-ddf911d81370?auto=format&fit=crop&w=400&q=80',
    componentPhoto: 'https://images.unsplash.com/photo-1608564697071-ddf911d81370?auto=format&fit=crop&w=400&q=80',
    returnPhoto: 'https://images.unsplash.com/photo-1608564697071-ddf911d81370?auto=format&fit=crop&w=400&q=80',
  },
];
