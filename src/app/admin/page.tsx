import type { Metadata } from "next";
import Link from "next/link";
import { AdminPanel } from "@/components/AdminPanel";

export const metadata: Metadata = {
  title: "Organizer · EzyAgric End of Year Awards",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-10 pt-8 sm:pt-14">
      <header className="text-center">
        <h1 className="font-display text-4xl font-bold text-gold-400">Organizer</h1>
        <p className="mt-1 text-pine-100">
          Turnout, totals and the reveal.{" "}
          <Link href="/" className="font-bold underline underline-offset-2">
            Back to voting
          </Link>
        </p>
      </header>
      <div className="mt-8 rounded-[28px] bg-cream p-5 shadow-clay sm:p-7">
        <AdminPanel />
      </div>
    </main>
  );
}
