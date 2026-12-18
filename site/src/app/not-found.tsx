import Link from "next/link";
import { Ornament } from "@/components/Ornament";

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b border-gold px-4 py-5 sm:px-10">
        <Link href="/" className="font-display text-2xl">
          Swastik Gold
        </Link>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <Ornament />
        <h1 className="font-display mt-6 text-5xl">This page is not in the ledger</h1>
        <p className="mt-3 italic text-ink-soft">It may have been moved, or the piece is no longer made.</p>
        <Link href="/" className="btn-gold mt-10 text-ink">
          Return home
        </Link>
      </main>
    </div>
  );
}
