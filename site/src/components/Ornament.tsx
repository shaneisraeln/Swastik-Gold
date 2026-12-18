/** Small printer's ornament divider: rule, lozenge, rule. */
export function Ornament({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-3 text-gold ${className}`} aria-hidden>
      <span className="h-px w-12 bg-current opacity-70 sm:w-20" />
      <svg width="34" height="14" viewBox="0 0 34 14" fill="none">
        <path d="M17 1 L23 7 L17 13 L11 7 Z" stroke="currentColor" strokeWidth="1" />
        <circle cx="17" cy="7" r="1.6" fill="currentColor" />
        <circle cx="5" cy="7" r="1.2" fill="currentColor" />
        <circle cx="29" cy="7" r="1.2" fill="currentColor" />
      </svg>
      <span className="h-px w-12 bg-current opacity-70 sm:w-20" />
    </div>
  );
}

/** Thin double rule like a printed page. */
export function DoubleRule({ className = "" }: { className?: string }) {
  return <div className={`rule-double text-gold ${className}`} aria-hidden />;
}

/** Section heading set between double rules. */
export function RuledHeading({
  children,
  as: Tag = "h2",
  className = "",
  id,
}: {
  children: React.ReactNode;
  as?: "h1" | "h2" | "h3";
  className?: string;
  id?: string;
}) {
  return (
    <div className={`text-center ${className}`}>
      <DoubleRule className="mx-auto max-w-xs" />
      <Tag id={id} className="font-display my-4 text-4xl text-ink sm:text-5xl">
        {children}
      </Tag>
      <DoubleRule className="mx-auto max-w-xs" />
    </div>
  );
}
