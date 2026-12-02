"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LogoutButton() {
  const router = useRouter();

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      onClick={handleLogout}
      className="mt-6 rounded-lg border border-brand-purple px-5 py-2 font-semibold text-brand-purple transition hover:bg-brand-chalk"
    >
      Log out
    </button>
  );
}