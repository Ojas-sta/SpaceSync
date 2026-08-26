import Link from "next/link";
import {
  ScanFace,
  Keyboard,
  Barcode,
  Boxes,
  Users,
  Cpu,
  PackageCheck,
  Activity,
  ArrowUpRight,
  ShieldCheck,
  GraduationCap,
} from "lucide-react";
import { getInventory } from "@/lib/supabase";
import { STUDENTS } from "@/lib/seed-data";

const ACCESS_CARDS = [
  {
    href: "/scan",
    icon: ScanFace,
    title: "Face Scan Kiosk",
    description:
      "Biometric sign-in with facial recognition or dual-barcode scan at the lab entrance kiosk.",
    accent: "cyan",
  },
  {
    href: "/manual-entry",
    icon: Keyboard,
    title: "Manual Entry",
    description:
      "Instructor command center for manual admission-ID entry and quick roster selection.",
    accent: "violet",
  },
  {
    href: "/register-barcode",
    icon: Barcode,
    title: "Register Barcode",
    description:
      "Bind School ID-1 barcodes to SpaceSync credentials with Code128 + QR rendering.",
    accent: "emerald",
  },
  {
    href: "/inventory",
    icon: Boxes,
    title: "Live Inventory",
    description:
      "Real-time stock dashboard with SSE live sync across every connected kiosk.",
    accent: "amber",
  },
] as const;

export default function LandingPage() {
  const inventory = getInventory();

  const totalItems = inventory.reduce((sum, item) => sum + item.totalQty, 0);
  const stockAvailable = inventory.reduce((sum, item) => sum + item.availableQty, 0);
  const activeLoans = Math.max(totalItems - stockAvailable, 0);
  const rosterCount = STUDENTS.length;

  const metrics = [
    { label: "Total Items", value: totalItems, icon: Cpu },
    { label: "Stock Available", value: stockAvailable, icon: PackageCheck },
    { label: "Active Loans", value: activeLoans, icon: Activity },
    { label: "Class Roster", value: rosterCount, icon: Users },
  ];

  return (
    <main className="page-shell">
      <section className="hero-section">
        <span className="shimmer-badge">SpaceSync · Autonomous STEM Lab</span>
        <h1 className="hero-title">
          Class IX A <span className="text-gradient-cyan">STEM Robotics</span> Portal
        </h1>
        <p className="hero-subtitle">
          Face-scan authentication, dual-barcode identity binding, live inventory sync,
          and a full photo-audit trail for every component issued by the robotics lab.
        </p>
      </section>

      <section className="metrics-grid" aria-label="Lab metrics">
        {metrics.map((metric) => (
          <div key={metric.label} className="glass-card metric-card">
            <div className="metric-icon">
              <metric.icon size={20} strokeWidth={1.8} />
            </div>
            <div>
              <p className="metric-value">{metric.value}</p>
              <p className="metric-label">{metric.label}</p>
            </div>
          </div>
        ))}
      </section>

      <section aria-label="Access points" className="access-grid">
        {ACCESS_CARDS.map((card) => (
          <Link key={card.href} href={card.href} className="glass-card access-card">
            <div className={`access-icon access-icon-${card.accent}`}>
              <card.icon size={26} strokeWidth={1.6} />
            </div>
            <h2 className="access-title">{card.title}</h2>
            <p className="access-description">{card.description}</p>
            <span className="access-link">
              Open <ArrowUpRight size={15} strokeWidth={2} />
            </span>
          </Link>
        ))}
      </section>

      <section aria-label="Class IX A roster preview" className="roster-section">
        <div className="section-heading">
          <GraduationCap size={20} strokeWidth={1.8} />
          <h2>Class IX A Roster</h2>
          <ShieldCheck size={16} strokeWidth={1.8} className="heading-trust" />
        </div>
        <div className="roster-grid">
          {STUDENTS.map((student) => (
            <article key={student.id} className="glass-card roster-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={student.avatarUrl}
                alt={student.fullName}
                className="roster-avatar"
              />
              <div className="roster-info">
                <p className="roster-name">{student.fullName}</p>
                <p className="roster-admission">{student.studentId}</p>
                <p className="roster-barcodes">
                  <span>{student.schoolBarcode}</span>
                  <span>{student.spaceSyncBarcode}</span>
                </p>
              </div>
              <span className={`roster-status ${student.facePhotos.length > 0 ? "is-registered" : ""}`}>
                {student.facePhotos.length > 0 ? "Face Registered" : "Pending"}
              </span>
            </article>
          ))}
        </div>
      </section>

      <footer className="landing-footer">
        <p>SpaceSync Kiosk · Privacy Access Control Stream active — checkout ledgers are restricted to /session and /admin.</p>
      </footer>
    </main>
  );
}
