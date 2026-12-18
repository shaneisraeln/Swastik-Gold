/** Paragraph whose first letter is a large antique-gold drop cap. */
export default function DropCap({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <p className={`drop-cap ${className}`}>{children}</p>;
}
