import Link from "next/link";
import type { Metadata } from "next";
import styles from "./pricing.module.css";

export const metadata: Metadata = {
  title: "Plans and Pricing | Kaizora AI Academy",
  description: "Compare Free, Basic, Premium and Custom workspaces for institutes and organisations using Kaizora AI Academy.",
};

const plans = [
  {
    name: "Free",
    price: "₦0",
    period: "forever",
    description: "A practical starting point for a small class or team.",
    limit: "Up to 25 members",
    features: ["1 class or team", "2 administrator seats", "3 assigned courses per group", "Secure invitation links", "Learner progress overview", "Learner course dashboard"],
    action: "Start free",
    href: "/workspace",
    featured: false,
  },
  {
    name: "Basic",
    price: "₦15,000",
    period: "per workspace / month",
    description: "For growing institutes and teams that need more structure.",
    limit: "Up to 100 members",
    features: ["Up to 5 classes or teams", "5 administrator seats", "15 assigned courses per group", "Email-restricted invitations", "Group progress and course completion", "Class and team rosters"],
    action: "Request Basic",
    href: "mailto:kaizoraacademy@gmail.com?subject=Kaizora%20Basic%20workspace%20plan",
    featured: false,
  },
  {
    name: "Premium",
    price: "₦45,000",
    period: "per workspace / month",
    description: "For established organisations running multiple learning groups.",
    limit: "Up to 500 members",
    features: ["Up to 25 classes or teams", "20 administrator seats", "Expanded course assignments", "Organisation-wide progress overview", "Team lead and class admin roles", "Priority onboarding support"],
    action: "Request Premium",
    href: "mailto:kaizoraacademy@gmail.com?subject=Kaizora%20Premium%20workspace%20plan",
    featured: true,
  },
  {
    name: "Custom",
    price: "Let's talk",
    period: "tailored agreement",
    description: "For large institutions and organisations with specific needs.",
    limit: "More than 500 members",
    features: ["Custom member and group limits", "Custom administrator structure", "Dedicated onboarding", "Integration and reporting requirements", "Procurement and invoicing support", "Service and support arrangements"],
    action: "Discuss a custom plan",
    href: "mailto:kaizoraacademy@gmail.com?subject=Kaizora%20Custom%20workspace%20plan",
    featured: false,
  },
];

export default function PricingPage() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/"><span className={styles.brandMark}>K</span><span>KAIZORA <b>AI ACADEMY</b></span></Link>
        <nav><Link href="/courses">Courses</Link><Link href="/learners">Learners</Link><Link href="/institutes">Institutes</Link><Link href="/organisations">Organisations</Link></nav>
        <Link className={styles.headerCta} href="/workspace">Open workspace</Link>
      </header>

      <section className={styles.hero}>
        <p className={styles.eyebrow}>CLEAR PLANS. ROOM TO GROW.</p>
        <h1>Learning infrastructure that grows <em>with your people.</em></h1>
        <p>Start small, organise your classes or teams, and move up when your learning programme needs more room. Pricing is per workspace, not per learner login.</p>
        <div className={styles.heroNote}><span>✓</span> Every plan includes learner accounts, course access, secure invitations and progress tracking.</div>
      </section>

      <section className={styles.planGrid} aria-label="Workspace plans">
        {plans.map((plan) => (
          <article className={`${styles.planCard} ${plan.featured ? styles.featured : ""}`} key={plan.name}>
            {plan.featured && <span className={styles.recommended}>MOST CAPABLE</span>}
            <div className={styles.planHead}><h2>{plan.name}</h2><p>{plan.description}</p></div>
            <div className={styles.price}>{plan.price}<small>{plan.period}</small></div>
            <p className={styles.limit}>{plan.limit}</p>
            <ul>{plan.features.map((feature) => <li key={feature}><span>✓</span>{feature}</li>)}</ul>
            <Link className={plan.featured ? styles.primaryButton : styles.secondaryButton} href={plan.href}>{plan.action} <span aria-hidden="true">→</span></Link>
          </article>
        ))}
      </section>

      <section className={styles.notes}>
        <div><p className={styles.eyebrow}>HOW PRICING WORKS</p><h2>Simple enough to budget for.</h2></div>
        <div className={styles.noteGrid}>
          <article><strong>One workspace, one plan</strong><p>Institute and organisation plans are priced per workspace each month, not per learner account.</p></article>
          <article><strong>Upgrade when you need it</strong><p>Start on Free. Move to Basic or Premium when you need more groups, member capacity or administrator seats.</p></article>
          <article><strong>Certificates stay separate</strong><p>Course access and learning progress are separate from any paid certificate or assessment verification fee.</p></article>
        </div>
        <p className={styles.disclaimer}>Member limits include learners, staff and administrator accounts. These are launch pricing proposals for the Nigerian market. Online checkout and automated subscription billing are not connected yet; paid plans are activated after confirmation with Kaizora.</p>
      </section>

      <section className={styles.bottomCta}>
        <div><p className={styles.eyebrow}>NOT SURE WHERE TO START?</p><h2>Build the workspace first.</h2><p>Create a Free workspace, add a class or team and see how your people learn together.</p></div>
        <Link className={styles.primaryButton} href="/workspace">Create a workspace <span aria-hidden="true">→</span></Link>
      </section>
      <footer className={styles.footer}><span>© 2026 Kaizora AI Academy</span><Link href="/about">About Kaizora</Link><Link href="/workspace">Workspaces</Link><Link href="/courses">Course catalogue</Link></footer>
    </main>
  );
}
