import { ActionSubmitButton } from "@/components/action-submit-button";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "@/app/auth/actions";
import { deleteAccountAction } from "./actions";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  return <main className="dashboard-page">
    <header className="site-header"><Brand /><nav aria-label="Learner navigation"><Link href="/dashboard">My dashboard</Link><Link href="/courses">Explore courses</Link><Link href="/badges">Certificates & badges</Link></nav><form action={signOutAction}><ActionSubmitButton className="signout-button" pendingLabel="Signing out…">Sign out</ActionSubmitButton></form></header>
    <section className="learner-dashboard">
      <div className="learner-dashboard-heading"><div><p className="eyebrow">ACCOUNT</p><h1>Settings<span>.</span></h1><p>Manage your Kaizora learner account.</p></div></div>
      <section className="dashboard-section" aria-labelledby="account-details-heading"><div className="dashboard-section-heading"><div><p className="eyebrow">YOUR DETAILS</p><h2 id="account-details-heading">Account information</h2></div></div><p className="dashboard-muted">Signed in as <strong>{auth.user.email}</strong></p></section>
      <section className="dashboard-section" aria-labelledby="delete-account-heading">
        <div className="dashboard-section-heading"><div><p className="eyebrow">IRREVERSIBLE ACTION</p><h2 id="delete-account-heading">Delete account</h2></div></div>
        <p className="dashboard-muted">Permanently delete your Kaizora account. You will lose access to enrolled courses, saved progress, assessment history, certificates and badges. This action cannot be undone.</p>
        {params.error === "confirmation" && <p className="form-alert form-error" role="alert">Type DELETE exactly to confirm account deletion.</p>}
        {params.error === "delete" && <p className="form-alert form-error" role="alert">We could not delete your account. No successful deletion was reported. Please try again later or contact Kaizora support.</p>}
        <form action={deleteAccountAction} className="auth-form" style={{maxWidth:"520px"}}><label className="auth-field"><span>Type DELETE to confirm</span><input name="confirmation" required minLength={6} maxLength={6} pattern="DELETE" autoComplete="off" /></label><ActionSubmitButton className="auth-submit" pendingLabel="Deleting your account…">Permanently delete my account</ActionSubmitButton></form>
      </section>
    </section>
  </main>;
}
