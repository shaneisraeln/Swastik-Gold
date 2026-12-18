import type { Metadata } from "next";

// Admin pages read the session on every request; they may block rather than prerender.
export const instant = false;

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin · Swastik Gold" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return <div className="flex min-h-svh flex-col">{children}</div>;
}
