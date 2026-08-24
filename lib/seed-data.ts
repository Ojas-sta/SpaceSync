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
  studentId: string;
  fullName: string;
  className: string;
  avatarUrl: string;
  qrCodeData: string;
}

export interface CheckoutLogRecord {
  id: string;
  studentId: string;
  studentName: string;
  inventoryId: string;
  itemName: string;
  actionType: 'CHECKOUT' | 'RETURN';
  timestamp: string;
  dueDate: string;
  conditionStatus: string;
  snapshotUrl?: string;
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
    id: 'stu-8a-001',
    studentId: 'STU-8A-001',
    fullName: 'Alex Chen',
    className: 'Class 8A',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    qrCodeData: 'STU-8A-001-ALEX',
  },
  {
    id: 'stu-8a-002',
    studentId: 'STU-8A-002',
    fullName: 'Maya Lin',
    className: 'Class 8A',
    avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=200&q=80',
    qrCodeData: 'STU-8A-002-MAYA',
  },
  {
    id: 'stu-8a-003',
    studentId: 'STU-8A-003',
    fullName: 'Liam Patel',
    className: 'Class 8A',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    qrCodeData: 'STU-8A-003-LIAM',
  },
  {
    id: 'stu-8a-004',
    studentId: 'STU-8A-004',
    fullName: 'Sophia Rodriguez',
    className: 'Class 8A',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
    qrCodeData: 'STU-8A-004-SOPHIA',
  },
];

export const INITIAL_CHECKOUTS_SEED: CheckoutLogRecord[] = [
  {
    id: 'chk-101',
    studentId: 'stu-8a-001',
    studentName: 'Alex Chen',
    inventoryId: 'inv-esp32-001',
    itemName: 'ESP32 NodeMCU Development Board',
    actionType: 'CHECKOUT',
    timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
    dueDate: new Date(Date.now() + 86400000 * 5).toISOString(),
    conditionStatus: 'Good Working Order',
  },
  {
    id: 'chk-102',
    studentId: 'stu-8a-002',
    studentName: 'Maya Lin',
    inventoryId: 'inv-mpu6050-003',
    itemName: 'MPU6050 6-Axis Gyroscope & Accelerometer',
    actionType: 'CHECKOUT',
    timestamp: new Date(Date.now() - 86400000 * 6).toISOString(),
    dueDate: new Date(Date.now() - 86400000 * 1).toISOString(), // Overdue
    conditionStatus: 'Minor Pin Bending',
  },
];
