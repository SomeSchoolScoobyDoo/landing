"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function deleteAccountAction(data: FormData) {
  if (String(data.get("confirmation") || "").trim() !== "DELETE") redirect("/settings?error=confirmation");
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) redirect("/login");
  const { error } = await supabase.functions.invoke("delete-account", { body: { confirmation: "DELETE" } });
  if (error) redirect("/settings?error=delete");
  await supabase.auth.signOut();
  redirect("/account-deleted");
}
