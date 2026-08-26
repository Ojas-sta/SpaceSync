import { NextResponse } from "next/server";
import { INVENTORY_ITEMS } from "@/lib/seed-data";

/**
 * POST /api/recognize-component — AI Vision Component Inspector endpoint.
 *
 * Accepts a JSON body `{ image?: string; snapshot?: string; hint?: string }`
 * where `image`/`snapshot` is a base64 (optionally data-URL prefixed) camera
 * capture. Returns a structured recognition result:
 *
 *   { partName, operatingVoltage, pinouts[], handlingPrecautions[], troubleshooting[] }
 *
 * Recognition is a DETERMINISTIC heuristic matcher against the seed catalog:
 *   1. Optional free-text hint keywords are matched first (e.g. "esp32").
 *   2. Otherwise an FNV-1a hash of the snapshot bytes deterministically picks
 *      a catalog entry — same photo always yields the same component.
 * No external API keys or network calls are involved.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RecognizeRequestBody {
  image?: string;
  snapshot?: string;
  hint?: string;
}

interface ComponentRecognition {
  partName: string;
  operatingVoltage: string;
  pinouts: string[];
  handlingPrecautions: string[];
  troubleshooting: string[];
}

/** FNV-1a 32-bit hash — stable across processes, no crypto dependency needed. */
function fnv1a(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/** Strip data-URL prefix and keep only valid base64 characters. */
function normalizeBase64(raw: string): string {
  const commaIndex = raw.indexOf(",");
  const payload = commaIndex >= 0 ? raw.slice(commaIndex + 1) : raw;
  return payload.replace(/[^A-Za-z0-9+/=]/g, "");
}

/** Split a seed summary sentence into clean bullet fragments. */
function toBullets(summary: string): string[] {
  return summary
    .split(/[;,]|\s*\|\s*|\.\s+/)
    .map((part) => part.trim().replace(/\.$/, ""))
    .filter((part) => part.length > 0);
}

const HINT_KEYWORDS: Record<string, string> = {
  esp32: "ESP32",
  nodemcu: "ESP32",
  esp: "ESP32",
  arduino: "Arduino",
  uno: "Arduino",
  mpu6050: "MPU6050",
  mpu: "MPU6050",
  gyroscope: "MPU6050",
  gyro: "MPU6050",
  accelerometer: "MPU6050",
  sg90: "SG90",
  servo: "SG90",
  "hc-sr04": "HC-SR04",
  hcsr04: "HC-SR04",
  ultrasonic: "HC-SR04",
};

/** Deterministic per-category troubleshooting playbook. */
function buildTroubleshooting(name: string, category: string, voltage: string): string[] {
  const base = [
    `Confirm the ${name} is seated firmly in its breadboard header with correct polarity before applying ${voltage}.`,
    "Swap the USB cable and port first — flaky power delivery is the most common root cause.",
  ];
  if (/microcontroller/i.test(category)) {
    base.push(
      "If the onboard LED never blinks, re-flash the bootloader and verify the correct board + port is selected.",
      "Check that peripherals on the bus do not exceed the rated logic level of the board.",
    );
  } else if (/sensor/i.test(category)) {
    base.push(
      "Read raw sensor output over I2C/GPIO before trusting library values to isolate wiring vs. software faults.",
      "Keep leads short and add a 100nF decoupling capacitor across VCC-GND to reject noise spikes.",
    );
  } else if (/actuator/i.test(category)) {
    base.push(
      "Power servos from a dedicated 5V supply, never from the microcontroller regulator, to avoid brown-outs.",
      "If the actuator jitters, center it with a neutral-width pulse before re-attaching the load.",
    );
  } else {
    base.push(
      "Verify supply voltage matches the component rating with a multimeter before deeper debugging.",
    );
  }
  return base;
}

export async function POST(request: Request): Promise<Response> {
  let body: RecognizeRequestBody;
  try {
    body = (await request.json()) as RecognizeRequestBody;
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const rawSnapshot = body.image ?? body.snapshot ?? "";
  const snapshot = normalizeBase64(rawSnapshot);
  if (snapshot.length < 16) {
    return NextResponse.json(
      { error: "A base64 camera snapshot (field 'image' or 'snapshot') is required." },
      { status: 400 },
    );
  }

  // Pass 1: optional hint keyword match against catalog names.
  const hint = (body.hint ?? "").toLowerCase();
  let match = INVENTORY_ITEMS.find((item) => {
    const nameLower = item.name.toLowerCase();
    return Object.entries(HINT_KEYWORDS).some(
      ([keyword, fragment]) => hint.includes(keyword) && nameLower.includes(fragment.toLowerCase()),
    );
  });

  // Pass 2: deterministic fingerprint of the snapshot bytes -> catalog index.
  if (!match) {
    const index = fnv1a(snapshot) % INVENTORY_ITEMS.length;
    match = INVENTORY_ITEMS[index];
  }

  const recognition: ComponentRecognition = {
    partName: match.name,
    operatingVoltage: match.operatingVoltage,
    pinouts: toBullets(match.pinoutSummary),
    handlingPrecautions: toBullets(match.handlingNotes),
    troubleshooting: buildTroubleshooting(match.name, match.category, match.operatingVoltage),
  };

  return NextResponse.json(recognition);
}
