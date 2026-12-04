import Link from "next/link";
import { createHash } from "node:crypto";
import { notFound } from "next/navigation";
import { Brand } from "@/components/brand";
import { createClient } from "@/lib/supabase/server";
import { acceptOrganizationInviteAction } from "@/app/workspace/actions";

type InvitePreview = {
  organization_id: string;
  organization_name: string;
  organization_type: "school" | "corporation";
  unit_id: string | null;
  unit_name: string | null;
  unit_type: "class" | "team" | null;
  invite_role: string;
  invited_email: string | null;
  expires_at: string;
  status: "ready" | "expired" | "revoked" | "full" | "awaiting_verification";
};

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{40,60}$/;

export default async function JoinWorkspacePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { token } = await params;
  const query = await searchParams;
  if (!TOKEN_PATTERN.test(token)) notFound();

  const tokenHash = createHash("sha256").update(token, "utf8").digest("hex");
  const supabase = await createClient();
  const [{ data: invite, error }, { data: auth }] = await Promise.all([
    supabase.rpc("preview_organization_invite", { p_token_hash: tokenHash }),
    supabase.auth.getUser(),
  ]);
  if (error || !invite) notFound();

  const details = invite as InvitePreview;
  const user = auth.user;
  const emailMismatch = Boolean(user?.email && details.invited_email
    && user.email.toLowerCase() !== details.invited_email.toLowerCase());
  const isSchool = details.organization_type === "school";

  return (
    <main className="workspace-page workspace-join-page">
      <header className="site-header"><Brand /><Link className="workspace-header-link" href="/courses">Explore courses</Link></header>
      <section className="workspace-join-card">
        <p className="eyebrow">KAIZORA WORKSPACE INVITATION</p>
        <h1>You have been invited to join <span>{details.organization_name}.</span></h1>
        <div className="workspace-invite-summary">
          <div><span>Learning group</span><strong>{details.unit_name || "General workspace administration"}</strong></div>
          <div><span>Workspace type</span><strong>{isSchool ? "Institute class" : "Organisation team"}</strong></div>
          <div><span>Your role</span><strong>{details.invite_role.replaceAll("_", " ")}</strong></div>
          <div><span>Invitation expires</span><strong>{new Date(details.expires_at).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" })}</strong></div>
        </div>

        {query.error && <p className="workspace-banner workspace-banner-error" role="alert">We could not accept this invitation. It may have expired, been revoked, reached its use limit or been issued to another email address.</p>}

        {details.status === "ready" && !user && (
          <div className="workspace-join-actions">
            <p>Sign in or create a learner account to join this {isSchool ? "class" : "team"}. Your membership will be linked to this exact group.</p>
            <Link className="workspace-primary-link" href={`/login?next=${encodeURIComponent(`/join/${token}`)}`}>Sign in to join</Link>
            <Link className="workspace-secondary-link" href={`/signup?next=${encodeURIComponent(`/join/${token}`)}`}>Create an account</Link>
          </div>
        )}

        {details.status === "ready" && user && !emailMismatch && (
          <div className="workspace-join-actions">
            <p>You are signed in as <strong>{user.email}</strong>. Accepting adds you to {details.organization_name}{details.unit_name ? ` · ${details.unit_name}` : ""} as a {details.invite_role.replaceAll("_", " ")}.</p>
            <form action={acceptOrganizationInviteAction}>
              <input type="hidden" name="token" value={token} />
              <button className="workspace-primary-button" type="submit">Accept invitation and join</button>
            </form>
          </div>
        )}

        {emailMismatch && (
          <div className="workspace-banner workspace-banner-warning">
            This invitation is restricted to <strong>{details.invited_email}</strong>. Sign out and sign in with that email address to continue.
          </div>
        )}

        {details.status !== "ready" && (
          <div className="workspace-banner workspace-banner-warning">
            <strong>{details.status === "awaiting_verification" ? "This workspace is not ready for new members yet." : details.status === "expired" ? "This invitation has expired." : details.status === "revoked" ? "This invitation has been revoked." : "This invitation has reached its use limit."}</strong>
            <span>{details.status === "awaiting_verification" ? "The organisation must complete verification and be activated before members can join." : "Ask the workspace administrator for a new invitation link."}</span>
          </div>
        )}

        <p className="workspace-join-footnote">Kaizora only adds you to the organisation and group named above. Your learning account remains yours.</p>
      </section>
    </main>
  );
}
