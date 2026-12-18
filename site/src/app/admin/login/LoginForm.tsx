"use client";

import { useActionState } from "react";
import { signIn, type FormState } from "@/lib/admin/actions";

export default function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(signIn, {});
  return (
    <form action={action} className="space-y-5">
      <h1 className="font-display text-3xl">Sign in</h1>
      <div>
        <label htmlFor="email" className="label-caps mb-2 block">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" className="field" defaultValue={state.email} required />
      </div>
      <div>
        <label htmlFor="password" className="label-caps mb-2 block">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" className="field" required />
      </div>
      {state.error && (
        <p role="alert" className="border border-oxblood/50 px-3 py-2 text-oxblood">{state.error}</p>
      )}
      <button type="submit" className="btn-solid w-full" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
