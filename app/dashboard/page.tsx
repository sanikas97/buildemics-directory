import { connection } from "next/server";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "./logout-button";

async function DashboardContent() {
  await connection();
  
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return (
    <>
      <p className="mt-2">Logged in as {user.email}</p>
      <LogoutButton />
    </>
  );
}

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-brand-lavender px-6 py-16 text-brand-ink">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold text-brand-deep">Dashboard</h1>
        <Suspense fallback={<p className="mt-2">Loading...</p>}>
          <DashboardContent />
        </Suspense>
      </div>
    </main>
  );
}