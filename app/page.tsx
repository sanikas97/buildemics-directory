import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-brand-lavender text-brand-ink">
      <section className="mx-auto max-w-5xl px-6 py-20">
        <p className="mb-3 inline-block rounded-full bg-brand-lilac/30 px-3 py-1 text-sm font-medium text-brand-deep">
          Buildemics
        </p>

        <h1 className="text-4xl font-bold text-brand-deep sm:text-5xl">
          Student Public Directory
        </h1>

        <p className="mt-4 max-w-2xl text-lg">
          Discover talented students, explore their projects, and connect with
          the next generation of builders.
        </p>

        <div className="mt-8 flex flex-wrap gap-4">
          <Link
            href="/students"
            className="rounded-lg bg-brand-purple px-6 py-3 font-semibold text-white transition hover:bg-brand-deep"
          >
            Browse Directory
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-brand-purple px-6 py-3 font-semibold text-brand-purple transition hover:bg-brand-chalk"
          >
            Student Login
          </Link>
        </div>
      </section>
    </main>
  );
}