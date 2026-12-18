import type { Metadata } from "next";
import AccountView from "./AccountView";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default function AccountPage() {
  return (
    <div className="px-4 pb-24 pt-28 sm:px-6">
      <h1 className="font-display text-center text-5xl sm:text-6xl">Your account</h1>
      <AccountView />
    </div>
  );
}
