// Create (or promote) an admin login for the back office.
// Usage: npm run admin:create -- owner@example.com
// Asks for a password if the user doesn't exist yet. Needs SUPABASE_SERVICE_ROLE_KEY in .env.local.
import { createClient } from "@supabase/supabase-js";
import { createInterface } from "node:readline/promises";
import { stdin, stdout, exit } from "node:process";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.");
  exit(1);
}

const email = (process.argv[2] ?? "").trim().toLowerCase();
if (!/^\S+@\S+\.\S+$/.test(email)) {
  console.error("Usage: npm run admin:create -- owner@example.com");
  exit(1);
}

const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

async function findUser(address) {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const hit = data.users.find((u) => u.email?.toLowerCase() === address);
    if (hit) return hit;
    if (data.users.length < 200) return null;
  }
  return null;
}

let user = await findUser(email);
if (!user) {
  const rl = createInterface({ input: stdin, output: stdout });
  const password = process.env.ADMIN_PASSWORD || (await rl.question(`New password for ${email} (min 10 characters): `));
  rl.close();
  if (password.length < 10) {
    console.error("Use a password of at least 10 characters.");
    exit(1);
  }
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) {
    console.error(`Could not create the user: ${error.message}`);
    exit(1);
  }
  user = data.user;
  console.log(`Created login for ${email}.`);
} else {
  console.log(`${email} already has a login; adding it to the admin list.`);
}

const { error } = await db.from("admins").upsert({ user_id: user.id, email });
if (error) {
  console.error(`Could not add to admins (did you run supabase/migrations/0001_catalog.sql?): ${error.message}`);
  exit(1);
}
console.log(`${email} is now an admin. Sign in at /admin/login.`);
