import Link from "next/link";

export default function ProfileNotFound() {
  return (
    <div className="rounded-2xl bg-white p-8 text-center shadow">
      <h1 className="text-2xl font-bold text-brand-deep">
        This profile is not available
      </h1>
      <p className="mt-3">
        The link may be wrong, or the student may have unpublished their
        profile.
      </p>
      <Link
        href="/students"
        className="mt-5 inline-block rounded-lg bg-brand-purple px-6 py-3 font-semibold text-white transition hover:bg-brand-deep"
      >
        Browse the directory
      </Link>
    </div>
  );
}