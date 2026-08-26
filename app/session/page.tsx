import type { Metadata } from "next";
import SessionWorkspace from "@/components/session/SessionWorkspace";

export const metadata: Metadata = {
  title: "Session Workspace — SpaceSync STEM Lab",
  description: "Borrow, return, photo-audit ledger, and AI component inspector.",
};

/**
 * Server wrapper: resolves `?studentId=` before handing off to the client
 * workspace. Keeps `useSearchParams` out of the static prerender path so the
 * route builds without a Suspense boundary requirement.
 */
export default function SessionPage({
  searchParams,
}: {
  searchParams?: { [key: string]: string | string[] | undefined };
}) {
  const raw = searchParams?.studentId;
  const studentId = Array.isArray(raw) ? raw[0] : raw;
  return <SessionWorkspace initialStudentId={studentId ?? ""} />;
}
