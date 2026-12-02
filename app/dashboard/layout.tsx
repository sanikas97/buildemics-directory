import { Suspense } from "react";
import Link from "next/link";
import UserMenu from "./user-menu";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-brand-lavender text-brand-ink">
      <header className="border-b border-brand-lilac/40 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-lg font-bold text-brand-deep">
            Buildemics
          </Link>
          <Suspense fallback={<div className="h-9 w-24" />}>
            <UserMenu />
          </Suspense>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">{children}</main>
    </div>
  );
}