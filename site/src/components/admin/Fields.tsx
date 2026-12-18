"use client";

import { useTransition } from "react";

export function Field({
  label,
  name,
  error,
  hint,
  children,
}: {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={`f-${name}`} className="label-caps mb-2 block">
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1 font-ui text-xs text-oxblood" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 font-ui text-xs text-ink-soft">{hint}</p>
      ) : null}
    </div>
  );
}

export function Check({ name, label, defaultChecked, hint }: { name: string; label: string; defaultChecked: boolean; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-1.5 h-4 w-4 accent-[#1C140D]" />
      <span>
        <span className="block text-lg">{label}</span>
        {hint && <span className="block font-ui text-xs text-ink-soft">{hint}</span>}
      </span>
    </label>
  );
}

export function Panel({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="border border-gold/60 bg-parchment p-5 [background-image:var(--grain)] sm:p-6">
      <div className="mb-5 flex items-baseline justify-between gap-4 border-b border-gold/50 pb-2">
        <h2 className="font-display text-2xl">{title}</h2>
        {aside}
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

/** A button that runs a Server Action after the owner confirms. */
export function ConfirmButton({
  action,
  confirmText,
  children,
  className = "label-caps link-quiet text-oxblood",
}: {
  action: () => Promise<unknown>;
  confirmText: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className={className}
      onClick={() => {
        if (window.confirm(confirmText)) {
          start(async () => {
            const result = await action();
            if (result && typeof result === "object" && "error" in result && result.error) window.alert(String(result.error));
          });
        }
      }}
    >
      {pending ? "Working…" : children}
    </button>
  );
}

/** Small inline button for a Server Action (reorder, publish toggle). */
export function ActionButton({ action, children, className, label }: { action: () => Promise<unknown>; children: React.ReactNode; className?: string; label?: string }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" aria-label={label} disabled={pending} className={className} onClick={() => start(async () => void (await action()))}>
      {children}
    </button>
  );
}
