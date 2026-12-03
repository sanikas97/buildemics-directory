import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-lavender px-6 text-brand-ink">
      <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow">
        <h1 className="text-3xl font-bold text-brand-deep">Page not found</h1>
        <p className="mt-3">
          The page you are looking for does not exist or has moved.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded-lg bg-brand-purple px-5 py-2 font-semibold text-white transition hover:bg-brand-deep"
          >
            Go home
          </Link>
          <Link
            href="/students"
            className="rounded-lg border border-brand-purple px-5 py-2 font-semibold text-brand-purple transition hover:bg-brand-chalk"
          >
            Browse the directory
          </Link>
        </div>
      </div>
    </main>
  );
}