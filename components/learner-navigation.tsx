import Link from "next/link";

export function LearnerNavigation() {
  return (
    <nav className="learner-navigation" aria-label="Learner navigation">
      <Link href="/courses">Courses</Link>
      <Link href="/dashboard">My learning</Link>
      <Link href="/workspace">Workspaces</Link>
      <Link href="/certificates">Certificates</Link>
      <Link href="/settings">Settings</Link>
    </nav>
  );
}
