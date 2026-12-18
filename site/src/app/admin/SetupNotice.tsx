/** Shown until the Supabase environment variables are set. */
export default function SetupNotice() {
  return (
    <div className="space-y-4 border border-gold p-6">
      <h1 className="font-display text-3xl">Connect Supabase</h1>
      <p>The admin needs a Supabase project to store products and photos. Until then the shop shows the sample catalogue.</p>
      <ol className="ml-5 list-decimal space-y-2 text-lg">
        <li>Create a project at supabase.com and run <code className="font-ui text-sm">supabase/migrations/0001_catalog.sql</code> in its SQL editor.</li>
        <li>Copy <code className="font-ui text-sm">.env.example</code> to <code className="font-ui text-sm">.env.local</code> and fill in the project URL and keys.</li>
        <li>Create the owner login with <code className="font-ui text-sm">npm run admin:create</code>, then restart the site.</li>
      </ol>
      <p className="font-ui text-xs text-ink-soft">Full steps are in the README.</p>
    </div>
  );
}
