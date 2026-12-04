"use client";

import { useActionState } from "react";
import {
  assignCourseToUnitAction,
  createOrganizationInviteAction,
  createOrganizationUnitAction,
  revokeOrganizationInviteAction,
  type WorkspaceActionState,
} from "./actions";

type Unit = { id: string; name: string; unit_type: "class" | "team"; member_count?: number };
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

const initialState: WorkspaceActionState = {};

function ActionFeedback({ state }: { state: WorkspaceActionState }) {
  if (state.error) return <p className="workspace-feedback workspace-error" role="alert">{state.error}</p>;
  if (state.message) return <p className="workspace-feedback workspace-success" role="status">{state.message}</p>;
  return null;
}

export function CreateUnitForm({ organizationId, unitLabel }: { organizationId: string; unitLabel: string }) {
  const [state, action, pending] = useActionState(createOrganizationUnitAction, initialState);
  return (
    <form action={action} className="workspace-form">
      <input type="hidden" name="organizationId" value={organizationId} />
      <label>{unitLabel} name<input name="name" required minLength={2} maxLength={100} placeholder={unitLabel === "Class" ? "e.g. Year 1 · Group A" : "e.g. Product Team"} /></label>
      <label>Description <textarea name="description" rows={2} maxLength={500} placeholder="Optional context for this group" /></label>
      <button type="submit" disabled={pending}>{pending ? "Creating…" : `Create ${unitLabel.toLowerCase()}`}</button>
      <ActionFeedback state={state} />
    </form>
  );
}

export function CreateInviteForm({
  organizationId,
  organizationType,
  units,
  allowUnitAdmin = false,
}: {
  organizationId: string;
  organizationType: "school" | "corporation";
  units: Unit[];
  allowUnitAdmin?: boolean;
}) {
  const [state, action, pending] = useActionState(createOrganizationInviteAction, initialState);
  const isSchool = organizationType === "school";
  return (
    <form action={action} className="workspace-form">
      <input type="hidden" name="organizationId" value={organizationId} />
      <label>{isSchool ? "Class" : "Team"}
        <select name="unitId" required defaultValue="">
          <option value="" disabled>Choose a {isSchool ? "class" : "team"}</option>
          {units.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
        </select>
      </label>
      <label>Invite as
        <select name="inviteRole" defaultValue={isSchool ? "student" : "employee"}>
          {isSchool ? <>
            <option value="student">Student</option>
            <option value="lecturer">Lecturer</option>
            {allowUnitAdmin && <option value="class_admin">Class administrator</option>}
          </> : <>
            <option value="employee">Team member</option>
            {allowUnitAdmin && <option value="team_lead">Team lead</option>}
          </>}
        </select>
      </label>
      <label>Restrict to email (optional)<input name="invitedEmail" type="email" maxLength={254} placeholder="person@example.com" /></label>
      <div className="workspace-form-row">
        <label>Maximum uses<select name="maxUses" defaultValue="25"><option value="1">1 person</option><option value="10">10 people</option><option value="25">25 people</option><option value="50">50 people</option><option value="100">100 people</option></select></label>
        <label>Link expires<select name="expiryDays" defaultValue="7"><option value="1">1 day</option><option value="7">7 days</option><option value="14">14 days</option><option value="30">30 days</option></select></label>
      </div>
      <button type="submit" disabled={pending || units.length === 0}>{pending ? "Creating link…" : "Generate invitation link"}</button>
      {units.length === 0 && <p className="workspace-help">Create a {isSchool ? "class" : "team"} before generating an invitation.</p>}
      <ActionFeedback state={state} />
      {state.inviteUrl && (
        <div className="workspace-created-link">
          <label htmlFor="new-invite-link">Your invitation link</label>
          <input id="new-invite-link" value={state.inviteUrl} readOnly onFocus={(event) => event.currentTarget.select()} />
          <button type="button" onClick={() => navigator.clipboard?.writeText(state.inviteUrl ?? "")}>Copy link</button>
          <p>Send this link only to the intended people. It expires automatically and can be revoked below.</p>
        </div>
      )}
    </form>
  );
}

export function CreateGeneralAdminInviteForm({
  organizationId,
  organizationType,
}: {
  organizationId: string;
  organizationType: "school" | "corporation";
}) {
  const [state, action, pending] = useActionState(createOrganizationInviteAction, initialState);
  const role = organizationType === "school" ? "school_admin" : "corporate_admin";
  return (
    <form action={action} className="workspace-form">
      <input type="hidden" name="organizationId" value={organizationId} />
      <input type="hidden" name="unitId" value="" />
      <input type="hidden" name="inviteRole" value={role} />
      <label>Administrator email (optional)<input name="invitedEmail" type="email" maxLength={254} placeholder="colleague@example.com" /></label>
      <label>Link expires<select name="expiryDays" defaultValue="7"><option value="1">1 day</option><option value="7">7 days</option><option value="14">14 days</option><option value="30">30 days</option></select></label>
      <button type="submit" disabled={pending}>{pending ? "Creating link…" : "Invite another general administrator"}</button>
      <p className="workspace-help">This is a one-use invitation. The recipient receives the same general administrator permissions as you.</p>
      <ActionFeedback state={state} />
      {state.inviteUrl && (
        <div className="workspace-created-link">
          <label htmlFor="new-admin-invite-link">General administrator invitation</label>
          <input id="new-admin-invite-link" value={state.inviteUrl} readOnly onFocus={(event) => event.currentTarget.select()} />
          <button type="button" onClick={() => navigator.clipboard?.writeText(state.inviteUrl ?? "")}>Copy link</button>
        </div>
      )}
    </form>
  );
}

export function AssignCourseForm({
  organizationId,
  unitId,
  courses,
}: {
  organizationId: string;
  unitId: string;
  courses: Array<{ id: string; title: string; summary: string }>;
}) {
  const [state, action, pending] = useActionState(assignCourseToUnitAction, initialState);
  return (
    <form action={action} className="workspace-form">
      <input type="hidden" name="organizationId" value={organizationId} />
      <input type="hidden" name="unitId" value={unitId} />
      <label>Published course
        <select name="courseId" required defaultValue="">
          <option value="" disabled>Choose a course</option>
          {courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
        </select>
      </label>
      <label>Optional due date<input name="dueDate" type="date" min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)} /></label>
      <button type="submit" disabled={pending || courses.length === 0}>{pending ? "Assigning…" : "Assign course and enrol members"}</button>
      {courses.length === 0 && <p className="workspace-help">There are no published free courses available to assign right now.</p>}
      <ActionFeedback state={state} />
    </form>
  );
}

export function InviteList({
  organizationId,
  invites,
}: {
  organizationId: string;
  invites: Invite[];
}) {
  if (invites.length === 0) {
    return <p className="workspace-empty-inline">No invitation links yet. Create one when you are ready to add people.</p>;
  }
  return (
    <div className="workspace-invite-list">
      {invites.map((invite) => {
        const expired = new Date(invite.expires_at).getTime() <= Date.now();
        const full = invite.use_count >= invite.max_uses;
        const status = invite.revoked_at ? "Revoked" : expired ? "Expired" : full ? "Used up" : "Active";
        return (
          <article className="workspace-invite-row" key={invite.id}>
            <div>
              <strong>{invite.unit_name || "General workspace administration"}</strong>
              <span>{invite.invite_role.replaceAll("_", " ")}{invite.invited_email ? ` · ${invite.invited_email}` : " · Anyone with the link"}</span>
              <small>{invite.use_count}/{invite.max_uses} uses · expires {new Date(invite.expires_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}</small>
            </div>
            <div className="workspace-invite-status">
              <span data-status={status.toLowerCase().replaceAll(" ", "-")}>{status}</span>
              {status === "Active" && (
                <form action={revokeOrganizationInviteAction}>
                  <input type="hidden" name="organizationId" value={organizationId} />
                  <input type="hidden" name="inviteId" value={invite.id} />
                  <button type="submit">Revoke</button>
                </form>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
