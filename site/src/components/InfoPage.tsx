import { DoubleRule, Ornament } from "./Ornament";

/** Shared printed-page layout for About, Care guide, Shipping and returns, Contact, Privacy. */
export default function InfoPage({
  title,
  lead,
  children,
}: {
  title: string;
  lead: string;
  children: React.ReactNode;
}) {
  return (
    <article className="px-4 pb-24 pt-28 sm:px-6">
      <header className="mx-auto max-w-2xl text-center">
        <DoubleRule className="mx-auto max-w-xs" />
        <h1 className="font-display my-5 text-5xl sm:text-6xl">{title}</h1>
        <DoubleRule className="mx-auto max-w-xs" />
      </header>
      <div className="mx-auto mt-12 max-w-2xl space-y-6 text-xl leading-relaxed [&_h2]:font-display [&_h2]:mt-12 [&_h2]:text-3xl [&_li]:ml-5 [&_li]:list-[square] [&_li]:marker:text-gold [&_ul]:space-y-2">
        <p className="drop-cap">{lead}</p>
        {children}
      </div>
      <Ornament className="mt-16" />
    </article>
  );
}
