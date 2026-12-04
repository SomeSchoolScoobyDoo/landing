import Link from "next/link";
import { redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { LearnerNavigation } from "@/components/learner-navigation";
import { createClient } from "@/lib/supabase/server";
import { createOrganizationAction } from "./actions";

type Workspace = {
  id: string;
  name: string;
  organization_type: "school" | "corporation";
  status: string;
  verification_status: string;
  plan_tier: string;
  membership_role: string;
  can_administer: boolean;
  created_at: string;
};

export default async function WorkspaceIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; type?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  const { data, error } = await supabase.rpc("get_my_organization_workspaces");
  if (error) throw new Error("Your organisation workspaces could not be loaded. Please refresh.");
  const workspaces = (Array.isArray(data) ? data : []) as Workspace[];

  return (
    <main className="workspace-page">
      <header className="site-header">
        <Brand />
        <LearnerNavigation />
        <Link className="workspace-header-link" href="/dashboard">Learner dashboard</Link>
      </header>
      <section className="workspace-wrap">
        <div className="workspace-page-heading">
          <p className="eyebrow">KAIZORA WORKSPACES</p>
          <h1>Learning happens <span>together.</span></h1>
          <p>Manage your institute classes or organisation teams, invite people and follow learning progress in one place.</p>
        </div>

        {params.error && <p className="workspace-banner workspace-banner-error" role="alert">We couldn&apos;t create that workspace. Check the details and try again.</p>}

        <section className="workspace-section">
          <div className="workspace-section-heading">
            <div><p className="eyebrow">YOUR WORKSPACES</p><h2>Where you belong</h2></div>
            <span>{workspaces.length} workspace{workspaces.length === 1 ? "" : "s"}</span>
          </div>
          {workspaces.length > 0 ? (
            <div className="workspace-card-grid">
              {workspaces.map((workspace) => (
                <Link className="workspace-card" href={workspace.can_administer ? `/workspace/${workspace.id}` : "/dashboard"} key={workspace.id}>
                  <span className="workspace-card-type">{workspace.organization_type === "school" ? "INSTITUTE" : "ORGANISATION"}</span>
                  <h3>{workspace.name}</h3>
                  <p>{workspace.membership_role.replaceAll("_", " ")}</p>
                  <div className="workspace-card-meta">
                    <span data-status={workspace.status}>{workspace.status}</span>
                    <span>{workspace.plan_tier} plan</span>
                  </div>
                  {workspace.verification_status !== "verified" && <small>Verification: {workspace.verification_status.replaceAll("_", " ")}</small>}
                  <strong>{workspace.can_administer ? "Open workspace" : "Open learner dashboard"} <span aria-hidden="true">→</span></strong>
                </Link>
              ))}
            </div>
          ) : (
            <div className="workspace-empty">
              <h3>No institute or organisation workspace yet.</h3>
              <p>Create one for your school, training centre or company. Your first account becomes its general administrator.</p>
            </div>
          )}
        </section>

        <section className="workspace-section workspace-create-section">
          <div><p className="eyebrow">START A WORKSPACE</p><h2>Set up an institute or organisation.</h2><p>New workspaces start on the Free plan. You can add classes or teams, then invite learners and staff once the organisation is verified.</p></div>
          <form action={createOrganizationAction} className="workspace-form workspace-create-form">
            <label>Workspace name<input name="name" required minLength={2} maxLength={160} placeholder="e.g. Bright Future Institute" /></label>
            <label>Workspace type<select name="organizationType" defaultValue={params.type === "corporation" ? "corporation" : "school"}><option value="school">Institute / school</option><option value="corporation">Company / organisation</option></select></label>
            <button type="submit">Create workspace</button>
          </form>
          <Link className="workspace-pricing-link" href="/pricing">Compare Free, Basic, Premium and Custom plans →</Link>
        </section>
      </section>
    </main>
  );
}
