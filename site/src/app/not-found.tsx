import Link from "next/link";
import { Ornament } from "@/components/Ornament";

export default function NotFound() {
  return (
    <div className="flex min-h-[70svh] flex-col items-center justify-center px-6 pt-24 text-center">
      <Ornament />
      <h1 className="font-display mt-6 text-5xl">This page is not in the ledger</h1>
      <p className="mt-3 italic text-ink-soft">It may have been moved, or the piece is no longer made.</p>
      <Link href="/" className="btn-gold mt-10 text-ink">
        Return home
      </Link>
    </div>
  );
}
