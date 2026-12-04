import Link from "next/link";
import { AuthForm, AuthShell, Field } from "@/app/auth/auth-form";
import { signUpAction } from "@/app/auth/actions";

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const params = await searchParams;
  const nextPath = params.next && params.next.startsWith("/") && !params.next.startsWith("//") && !params.next.includes(String.fromCharCode(92)) ? params.next : "/dashboard";
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  return <AuthShell title="Start learning." description="Create your Kaizora learner account and build practical skills." footer={<>Already have an account? <Link href={`/login?next=${encodeURIComponent(nextPath)}`}>Sign in</Link>.</>}>
    {configured ? <AuthForm action={signUpAction} submitLabel="Create account">
      <input type="hidden" name="next" value={nextPath} />
      <Field label="Full name" name="fullName" autoComplete="name" />
      <Field label="Email address" name="email" type="email" autoComplete="email" />
      <Field label="Password" name="password" type="password" autoComplete="new-password" />
      <p className="auth-description">Use at least 12 characters. We will send a confirmation link to your email.</p>
    </AuthForm> : <p className="form-alert" role="status">Account registration will be available when this preview is connected to the Kaizora development database.</p>}
  </AuthShell>;
}
