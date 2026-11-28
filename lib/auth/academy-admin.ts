import "server-only";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requireAcademyAdmin() {
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError || !authData.user) {
    redirect("/login");
  }

  const { data: isAdmin, error } = await supabase.rpc("is_academy_admin");
  if (error) {
    throw new Error("Academy administrator access could not be verified.");
  }
  if (isAdmin !== true) {
    redirect("/dashboard");
  }

  return { supabase, user: authData.user };
}
