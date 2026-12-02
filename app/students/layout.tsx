import Link from "next/link";

export default function StudentsLayout({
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
          <nav className="flex items-center gap-4 text-sm font-semibold">
            <Link href="/students" className="text-brand-deep hover:underline">
              Directory
            </Link>
            <Link
              href="/login"
              className="rounded-lg border border-brand-purple px-4 py-2 text-brand-purple transition hover:bg-brand-chalk"
            >
              Student login
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">{children}</main>
    </div>
  );
}