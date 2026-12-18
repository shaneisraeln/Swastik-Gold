import Link from "next/link";
import { redirect } from "next/navigation";
import { DoubleRule } from "@/components/Ornament";
import { supabaseConfigured } from "@/lib/supabase/config";
import { getAdminSession } from "@/lib/admin/auth";
import LoginForm from "./LoginForm";
import SetupNotice from "../SetupNotice";

export const instant = false;
export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (supabaseConfigured) {
    const { user, isAdmin } = await getAdminSession();
    if (user && isAdmin) redirect("/admin");
  }

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-md">
        <p className="font-display text-center text-4xl">Swastik Gold</p>
        <p className="label-caps mt-2 text-center text-ink-soft">The back office</p>
        <DoubleRule className="my-8" />
        {supabaseConfigured ? <LoginForm /> : <SetupNotice />}
        <p className="mt-10 text-center">
          <Link href="/" className="label-caps link-quiet text-ink-soft">← Back to the shop</Link>
        </p>
      </div>
    </main>
  );
}
