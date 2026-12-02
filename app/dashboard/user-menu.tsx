import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "./logout-button";

export default async function UserMenu() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  return (
    <div className="flex items-center gap-4">
      <span className="hidden text-sm sm:inline">{user.email}</span>
      <LogoutButton />
    </div>
  );
}