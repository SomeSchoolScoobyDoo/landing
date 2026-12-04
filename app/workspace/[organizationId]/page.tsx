import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { LearnerNavigation } from "@/components/learner-navigation";
import { createClient } from "@/lib/supabase/server";
import { CreateGeneralAdminInviteForm, CreateInviteForm, CreateUnitForm, InviteList } from "../workspace-controls";

type Unit = {
  id: string;
  name: string;
  unit_type: "class" | "team";
  description: string;
  status: string;
  member_count: number;
  active_learners: number;
  completed_lessons: number;
};
type WorkspaceData = {
  organization: {
    id: string;
    name: string;
    organization_type: "school" | "corporation";
    status: string;
    verification_status: string;
    plan_tier: "free" | "basic" | "premium" | "custom";
    billing_status: string;
  };
  is_org_admin: boolean;
  member_count: number | null;
  active_enrolments: number | null;
  completed_lessons: number | null;
  units: Unit[];
};
type Invite = {
  id: string;
  unit_id: string;
  unit_name: string;
  invite_role: string;
  invited_email: string | null;
  max_uses: number;
  use_count: number;
  expires_at: string;
  revoked_at: string | null;
  created_at: string;
};

export default async function OrganizationWorkspacePage({
  params,
  searchParams,
}: {
  params: Promise<{ organizationId: string }>;
  searchParams: Promise<{ created?: string; invite?: string; error?: string }>;
}) {
  const { organizationId } = await params;
  const query = await searchParams;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  const { data, error } = await supabase.rpc("get_organization_workspace", {
    p_organization_id: organizationId,
  });
  if (error || !data?.organization) notFound();
  const workspace = data as WorkspaceData;
  const unitType = workspace.organization.organization_type === "school" ? "class" : "team";
  const unitLabel = unitType === "class" ? "Class" : "Team";
  const pluralLabel = unitType === "class" ? "Classes" : "Teams";
  const inviteRole = unitType === "class" ? "students" : "team members";
  const { data: inviteData, error: inviteError } = await supabase.rpc("list_organization_invites", {
    p_organization_id: organizationId,
  });
  const invites = (Array.isArray(inviteData) ? inviteData : []) as Invite[];
  const units = (Array.isArray(workspace.units) ? workspace.units : []) as Unit[];
  const isAdmin = workspace.is_org_admin === true;
  const showUnitRoster = !isAdmin || workspace.organization.organization_type === "school";

  return (
    <main className="workspace-page">
      <header className="site-header">
        <Brand />
        <LearnerNavigation />
        <Link className="workspace-header-link" href="/workspace">All workspaces</Link>
      </header>
      <section className="workspace-wrap">
        <div className="workspace-breadcrumb"><Link href="/workspace">Workspaces</Link><span>/</span>{workspace.organization.name}</div>
        <div className="workspace-page-heading workspace-detail-heading">
          <div>
            <p className="eyebrow">{unitType === "class" ? "INSTITUTE WORKSPACE" : "ORGANISATION WORKSPACE"}</p>
            <h1>{workspace.organization.name}</h1>
            <p>{isAdmin
              ? "Your general administrator view. Manage classes or teams, invite people and review progress across the workspace."
              : `Your assigned ${unitType} administrator view. You can manage invitations and see the people and learning activity in your own group.`}</p>
          </div>
          <div className="workspace-plan-chip"><span>{workspace.organization.plan_tier} plan</span><Link href="/pricing">Compare plans</Link></div>
        </div>

        {query.created && <p className="workspace-banner workspace-banner-success" role="status">Workspace created. Complete verification to activate membership invitations.</p>}
        {query.invite === "revoked" && <p className="workspace-banner workspace-banner-success" role="status">Invitation revoked. The link can no longer be used.</p>}
        {query.error && <p className="workspace-banner workspace-banner-error" role="alert">That action could not be completed. Please refresh and try again.</p>}
        {inviteError && <p className="workspace-banner workspace-banner-error" role="alert">Invitation records could not be loaded.</p>}

        {workspace.organization.status !== "active" || workspace.organization.verification_status !== "verified" ? (
          <div className="workspace-banner workspace-banner-warning">
            <strong>Verification is still required.</strong>
            <span>Your workspace is {workspace.organization.status} and verification is {workspace.organization.verification_status}. You can prepare classes and teams now. Invitation links will only be accepted after the workspace is verified and activated.</span>
            {isAdmin && <Link href={`/workspace/${organizationId}/verification`}>Complete workspace verification →</Link>}
          </div>
        ) : null}

        {isAdmin && (
          <section className="workspace-metrics" aria-label="Workspace progress overview">
            <article><span>People in workspace</span><strong>{workspace.member_count ?? 0}</strong><small>Verified organisation membership</small></article>
            <article><span>Active course enrolments</span><strong>{workspace.active_enrolments ?? 0}</strong><small>Across all members</small></article>
            <article><span>Lessons completed</span><strong>{workspace.completed_lessons ?? 0}</strong><small>Combined learning activity</small></article>
            <article><span>{pluralLabel}</span><strong>{units.length}</strong><small>Active learning groups</small></article>
          </section>
        )}

        <section className="workspace-section">
          <div className="workspace-section-heading">
            <div><p className="eyebrow">{isAdmin ? "GROUP MANAGEMENT" : "YOUR ASSIGNMENT"}</p><h2>{isAdmin ? pluralLabel : `Your ${unitLabel.toLowerCase()}`}</h2></div>
            <span>{units.length} visible</span>
          </div>
          {units.length ? (
            <div className="workspace-unit-grid">
              {units.map((unit) => {
                const cardContent = (
                  <>
                    <span className="workspace-card-type">{unit.unit_type.toUpperCase()}</span>
                    <h3>{unit.name}</h3>
                    <p>{unit.description || (unitType === "class" ? "A class in your institute." : "A team in your organisation.")}</p>
                    <div className="workspace-unit-stats"><span><strong>{unit.member_count}</strong> people</span><span><strong>{unit.active_learners}</strong> active learners</span><span><strong>{unit.completed_lessons}</strong> lessons completed</span></div>
                    <strong className="workspace-open-link">{showUnitRoster ? `Open ${unitLabel.toLowerCase()} roster →` : "Team progress overview"}</strong>
                  </>
                );
                return showUnitRoster ? (
                  <Link className="workspace-unit-card" href={`/workspace/${organizationId}/units/${unit.id}`} key={unit.id}>{cardContent}</Link>
                ) : (
                  <article className="workspace-unit-card" key={unit.id}>{cardContent}</article>
                );
              })}
            </div>
          ) : (
            <div className="workspace-empty"><h3>{isAdmin ? `No ${pluralLabel.toLowerCase()} yet.` : "No assigned groups yet."}</h3><p>{isAdmin ? `Create your first ${unitLabel.toLowerCase()} to organise ${inviteRole} and assign a class administrator or team lead.` : "A general administrator will assign you to a class or team."}</p></div>
          )}
        </section>

        {isAdmin && (
          <section className="workspace-section workspace-admin-tools">
            <div><p className="eyebrow">BUILD YOUR STRUCTURE</p><h2>Create a {unitLabel.toLowerCase()}.</h2><p>{unitType === "class" ? "Institutes can create multiple classes, each with its own student roster and class administrator." : "Organisations can create multiple teams, each with its own team lead and member roster."}</p></div>
            <CreateUnitForm organizationId={organizationId} unitLabel={unitLabel} />
          </section>
        )}

        <section className="workspace-section workspace-admin-tools">
          <div><p className="eyebrow">ADD PEOPLE</p><h2>Invite {inviteRole}.</h2><p>Generate a secure, expiring link for a class or team. You can restrict a link to one email address, limit its uses and revoke it at any time.</p></div>
          <CreateInviteForm organizationId={organizationId} organizationType={workspace.organization.organization_type} units={units} allowUnitAdmin={isAdmin} />
        </section>

        {isAdmin && (
          <section className="workspace-section workspace-admin-tools">
            <div><p className="eyebrow">SHARE ADMINISTRATION</p><h2>Appoint another general administrator.</h2><p>Give a trusted colleague full institute or organisation oversight. This invitation is single-use and can be restricted to their email.</p></div>
            <CreateGeneralAdminInviteForm organizationId={organizationId} organizationType={workspace.organization.organization_type} />
          </section>
        )}

        <section className="workspace-section">
          <div className="workspace-section-heading"><div><p className="eyebrow">ACCESS CONTROL</p><h2>Invitation links</h2></div><span>{invites.length} created</span></div>
          <InviteList organizationId={organizationId} invites={invites} />
        </section>

        <div className="workspace-footer-actions"><Link href="/dashboard">Return to learner dashboard</Link><Link href="/pricing">Plans and pricing</Link></div>
      </section>
    </main>
  );
}
