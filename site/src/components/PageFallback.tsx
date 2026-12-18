/** Placeholder shown for a moment while a category or product page streams in. */
export default function PageFallback() {
  return (
    <div aria-busy="true" className="flex min-h-svh items-center justify-center px-4 pt-24">
      <span className="sr-only">Loading</span>
      <span aria-hidden className="block h-px w-24 animate-pulse bg-gold" />
    </div>
  );
}
