import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { LearnerNavigation } from "@/components/learner-navigation";
import { createClient } from "@/lib/supabase/server";
import { submitOrganizationVerificationAction } from "../../actions";

export default async function WorkspaceVerificationPage({
  params,
  searchParams,
}: {
  params: Promise<{ organizationId: string }>;
  searchParams: Promise<{ submitted?: string; error?: string }>;
}) {
  const { organizationId } = await params;
  const query = await searchParams;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  const { data, error } = await supabase.rpc("get_organization_workspace", { p_organization_id: organizationId });
  if (error || !data?.organization || data.is_org_admin !== true) notFound();
  const organization = data.organization as {
    id: string; name: string; organization_type: "school" | "corporation";
    status: string; verification_status: string;
  };
  const verified = organization.status === "active" && organization.verification_status === "verified";

  return (
    <main className="workspace-page">
      <header className="site-header"><Brand /><LearnerNavigation /><Link className="workspace-header-link" href={`/workspace/${organizationId}`}>Back to workspace</Link></header>
      <section className="workspace-wrap">
        <div className="workspace-breadcrumb"><Link href="/workspace">Workspaces</Link><span>/</span><Link href={`/workspace/${organizationId}`}>{organization.name}</Link><span>/</span>Verification</div>
        <div className="workspace-page-heading"><div><p className="eyebrow">WORKSPACE VERIFICATION</p><h1>Verify <span>{organization.name}.</span></h1><p>Verification protects learners and organisations from impersonation. A Kaizora administrator reviews your details before invitations become active.</p></div></div>

        {query.submitted && <p className="workspace-banner workspace-banner-success" role="status">Your verification request has been received. The Kaizora team will review it and contact the named representative.</p>}
        {query.error && <p className="workspace-banner workspace-banner-error" role="alert">The verification request could not be submitted. Check the details and try again.</p>}

        {verified ? (
          <div className="workspace-empty"><h3>This workspace is verified.</h3><p>Invitation links can now be accepted. You can manage classes, teams and members from the workspace dashboard.</p><Link className="workspace-primary-link" href={`/workspace/${organizationId}`}>Return to workspace</Link></div>
        ) : organization.verification_status === "pending" ? (
          <div className="workspace-banner workspace-banner-warning"><strong>Verification is under review.</strong><span>Invitation links can be prepared, but new members cannot join until the review is complete. The Kaizora team will contact your representative.</span></div>
        ) : (
          <section className="workspace-section workspace-admin-tools">
            <div><p className="eyebrow">MANUAL VERIFICATION</p><h2>Request a verification call.</h2><p>Provide a responsible contact, your role and a real operating address. Kaizora will review the request and arrange a verification call. Do not submit passwords, payment details or private learner records.</p><p className="workspace-help">Already verified by your organisation&apos;s domain? Contact Kaizora to link that proof to this workspace.</p></div>
            <form action={submitOrganizationVerificationAction} className="workspace-form">
              <input type="hidden" name="organizationId" value={organizationId} />
              <label>Contact person&apos;s full name<input name="contactName" required minLength={2} maxLength={120} autoComplete="name" /></label>
              <label>Position in the institute or organisation<input name="position" required minLength={2} maxLength={120} placeholder="e.g. Principal, HR Lead, Director" /></label>
              <label>Operating address<textarea name="operatingAddress" required minLength={5} maxLength={500} rows={3} placeholder="Street, city and state" /></label>
              <label>Tell us about the organisation and how Kaizora will be used<textarea name="reason" required minLength={10} maxLength={2000} rows={4} placeholder="Briefly describe your institution or team and the learning programme you plan to run." /></label>
              <button type="submit">Submit verification request</button>
            </form>
          </section>
        )}
      </section>
    </main>
  );
}
