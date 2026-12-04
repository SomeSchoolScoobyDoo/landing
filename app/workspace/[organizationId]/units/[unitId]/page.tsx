import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { LearnerNavigation } from "@/components/learner-navigation";
import { createClient } from "@/lib/supabase/server";
import { AssignCourseForm, CreateInviteForm } from "../../../workspace-controls";

type RosterData = {
  organization: { id: string; name: string; organization_type: "school" | "corporation" };
  unit: { id: string; name: string; unit_type: "class" | "team"; description: string };
  members: Array<{
    user_id: string;
    name: string;
    email: string;
    membership_role: string;
    active_courses: number;
    completed_lessons: number;
    last_active: string | null;
  }>;
};
type AssignedCourse = {
  assignment_id: string;
  course_id: string;
  slug: string;
  title: string;
  summary: string;
  due_at: string | null;
  assigned_at: string;
  member_count: number;
  enrolled_count: number;
  completed_members: number;
};

export default async function OrganizationUnitPage({
  params,
  searchParams,
}: {
  params: Promise<{ organizationId: string; unitId: string }>;
  searchParams: Promise<{ joined?: string }>;
}) {
  const { organizationId, unitId } = await params;
  const query = await searchParams;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  const [{ data, error }, { data: workspaceData }, { data: assignedData }, { data: availableCourses }] = await Promise.all([
    supabase.rpc("get_organization_unit_roster", { p_unit_id: unitId }),
    supabase.rpc("get_organization_workspace", { p_organization_id: organizationId }),
    supabase.rpc("list_organization_unit_courses", { p_unit_id: unitId }),
    supabase.from("courses").select("id, title, summary").eq("status", "published").eq("access_type", "free").order("title"),
  ]);
  if (error || !data?.unit || data.organization?.id !== organizationId) notFound();
  const roster = data as RosterData;
  const members = Array.isArray(roster.members) ? roster.members : [];
  const assignedCourses = (Array.isArray(assignedData) ? assignedData : []) as AssignedCourse[];
  const courses = availableCourses ?? [];
  const isSchool = roster.organization.organization_type === "school";
  const unitLabel = isSchool ? "class" : "team";
  const memberLabel = isSchool ? "students" : "team members";
  const completedTotal = members.reduce((sum, member) => sum + Number(member.completed_lessons || 0), 0);
  const activeCoursesTotal = members.reduce((sum, member) => sum + Number(member.active_courses || 0), 0);

  return (
    <main className="workspace-page">
      <header className="site-header">
        <Brand />
        <LearnerNavigation />
        <Link className="workspace-header-link" href={`/workspace/${organizationId}`}>Workspace overview</Link>
      </header>
      <section className="workspace-wrap">
        <div className="workspace-breadcrumb"><Link href="/workspace">Workspaces</Link><span>/</span><Link href={`/workspace/${organizationId}`}>{roster.organization.name}</Link><span>/</span>{roster.unit.name}</div>
        {query.joined && <p className="workspace-banner workspace-banner-success" role="status">You have joined {roster.unit.name}. Your membership is now connected to this {unitLabel}.</p>}
        <div className="workspace-page-heading workspace-detail-heading">
          <div>
            <p className="eyebrow">{isSchool ? "CLASS ADMINISTRATION" : "TEAM LEAD WORKSPACE"}</p>
            <h1>{roster.unit.name}</h1>
            <p>{roster.unit.description || (isSchool ? "Manage this class roster, invite students and support their learning progress." : "Follow your team members, invite colleagues and support their learning progress.")}</p>
          </div>
          <span className="workspace-plan-chip">{roster.organization.name}</span>
        </div>

        <section className="workspace-metrics workspace-unit-metrics" aria-label={`${unitLabel} progress overview`}>
          <article><span>{isSchool ? "Students" : "Team members"}</span><strong>{members.length}</strong><small>People assigned to this {unitLabel}</small></article>
          <article><span>Active course enrolments</span><strong>{activeCoursesTotal}</strong><small>Across this group</small></article>
          <article><span>Lessons completed</span><strong>{completedTotal}</strong><small>Combined member activity</small></article>
        </section>

        <section className="workspace-section">
          <div className="workspace-section-heading"><div><p className="eyebrow">PEOPLE</p><h2>{isSchool ? "Student roster" : "Team members"}</h2></div><span>{members.length} people</span></div>
          {members.length === 0 ? (
            <div className="workspace-empty"><h3>This {unitLabel} is ready for people.</h3><p>Generate an invitation link below and send it to the people who belong here.</p></div>
          ) : (
            <div className="workspace-roster-wrap">
              <table className="workspace-roster">
                <thead><tr><th>{isSchool ? "Student" : "Member"}</th><th>Role</th><th>Active courses</th><th>Lessons completed</th><th>Last learning activity</th></tr></thead>
                <tbody>
                  {members.map((member) => (
                    <tr key={member.user_id}>
                      <td><strong>{member.name}</strong><span>{member.email}</span></td>
                      <td><span className="workspace-role-pill">{member.membership_role.replaceAll("_", " ")}</span></td>
                      <td>{member.active_courses}</td>
                      <td>{member.completed_lessons}</td>
                      <td>{member.last_active ? new Date(member.last_active).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) : "No activity yet"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="workspace-section">
          <div className="workspace-section-heading"><div><p className="eyebrow">LEARNING PATHWAY</p><h2>Assigned courses</h2></div><span>{assignedCourses.length} active</span></div>
          {assignedCourses.length ? (
            <div className="workspace-course-grid">
              {assignedCourses.map((course) => {
                const progress = course.enrolled_count ? Math.round((course.completed_members / course.enrolled_count) * 100) : 0;
                return (
                  <article className="workspace-course-card" key={course.assignment_id}>
                    <div className="workspace-course-card-top"><span className="workspace-card-type">ASSIGNED COURSE</span>{course.due_at && <span>Due {new Date(course.due_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}</span>}</div>
                    <h3>{course.title}</h3>
                    <p>{course.summary}</p>
                    <div className="workspace-course-progress"><span>{course.enrolled_count} of {course.member_count} members enrolled</span><strong>{progress}% completed</strong></div>
                    <div className="workspace-progress-track"><span style={{ width: `${progress}%` }} /></div>
                    <Link href={`/courses/${course.slug}`}>Open course →</Link>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="workspace-empty"><h3>No courses assigned yet.</h3><p>Choose a published course below. Current members will be enrolled automatically, and future members will receive the same learning pathway when they join.</p></div>
          )}
        </section>

        <section className="workspace-section workspace-admin-tools">
          <div><p className="eyebrow">SET THE LEARNING PATH</p><h2>Assign a course to this {unitLabel}.</h2><p>Only published free courses can be assigned automatically. Each member gets an enrolment in their learner dashboard.</p></div>
          <AssignCourseForm organizationId={organizationId} unitId={unitId} courses={courses} />
        </section>

        <section className="workspace-section workspace-admin-tools">
          <div><p className="eyebrow">GROW THIS {unitLabel.toUpperCase()}</p><h2>Invite {memberLabel}.</h2><p>New members will join this exact {unitLabel}, not just the wider organisation. Links can be email-restricted, limited and revoked.</p></div>
          <CreateInviteForm organizationId={organizationId} organizationType={roster.organization.organization_type} units={[{ id: roster.unit.id, name: roster.unit.name, unit_type: roster.unit.unit_type }]} allowUnitAdmin={workspaceData?.is_org_admin === true} />
        </section>
        <div className="workspace-footer-actions"><Link href={`/workspace/${organizationId}`}>← Back to workspace</Link><Link href="/dashboard">Learner dashboard</Link></div>
      </section>
    </main>
  );
}
