import Link from "next/link";
import { supabaseConfigured } from "@/lib/supabase/config";
import { requireAdminPage } from "@/lib/admin/auth";
import { signOut } from "@/lib/admin/actions";
import SetupNotice from "../SetupNotice";
import AdminNav from "./AdminNav";

export const instant = false;

export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  if (!supabaseConfigured) {
    return (
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-16">
        <SetupNotice />
      </main>
    );
  }

  const { user, isAdmin } = await requireAdminPage();

  if (!isAdmin) {
    return (
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-24 text-center">
        <h1 className="font-display text-4xl">Not an admin</h1>
        <p className="mt-4 italic text-ink-soft">{user.email} is signed in but is not on the admin list.</p>
        <form action={signOut} className="mt-8">
          <button className="btn-gold text-ink">Sign out</button>
        </form>
      </main>
    );
  }

  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <aside className="surface-dark lg:sticky lg:top-0 lg:h-svh lg:w-60 lg:shrink-0">
        <div className="flex items-center justify-between px-5 py-4 lg:block lg:py-8">
          <Link href="/admin" className="font-display text-2xl text-gold">Swastik Gold</Link>
          <p className="label-caps hidden text-parchment/60 lg:mt-1 lg:block">Back office</p>
        </div>
        <AdminNav />
        <div className="hidden border-t border-gold/30 px-5 py-5 lg:absolute lg:inset-x-0 lg:bottom-0 lg:block">
          <p className="truncate font-ui text-xs text-parchment/60">{user.email}</p>
          <form action={signOut} className="mt-2">
            <button className="label-caps link-quiet text-parchment">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-5xl">{children}</div>
        <form action={signOut} className="mt-16 border-t border-gold/40 pt-4 lg:hidden">
          <span className="font-ui text-xs text-ink-soft">{user.email} · </span>
          <button className="label-caps link-quiet">Sign out</button>
        </form>
      </main>
    </div>
  );
}
