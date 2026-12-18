import { redirect } from "next/navigation";
import { serverClient } from "@/lib/supabase/server";

/**
 * Data Access Layer for the admin: resolves the signed-in user and whether they are listed in
 * public.admins. Pages call it to guard rendering; every Server Action calls it again, so
 * authorisation never relies on the UI. Row level security enforces the same rule in the database.
 */
export async function getAdminSession() {
  const supabase = await serverClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, isAdmin: false } as const;
  const { data } = await supabase.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
  return { supabase, user, isAdmin: Boolean(data) } as const;
}

/** For pages: send signed-out visitors to the login page. */
export async function requireAdminPage() {
  const session = await getAdminSession();
  if (!session.user) redirect("/admin/login");
  return session;
}

/** For Server Actions: throw unless the caller is an admin. */
export async function requireAdminAction() {
  const session = await getAdminSession();
  if (!session.user || !session.isAdmin) throw new Error("Not authorised");
  return session;
}
