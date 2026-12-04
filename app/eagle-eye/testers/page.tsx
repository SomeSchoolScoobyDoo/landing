import { ActionSubmitButton } from "@/components/action-submit-button";
import { notFound } from "next/navigation";
import { getEagleEyeOwner } from "@/lib/eagle-eye/auth";
import { markTesterCertificateEligibleAction, issueTesterAppreciationCertificateAction } from "../actions";

type Tester = {
  id: string;
  full_name: string;
  contact_email: string | null;
  tester_status: "active" | "completed" | "withdrawn";
  certificate_status: "pending_launch" | "eligible" | "issued" | "withheld";
  certificate_number: string | null;
  certificate_issued_at: string | null;
  notes: string;
  created_at: string;
};

function date(value: string | null) {
  if (!value) return "Not issued";
  return new Date(value).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" });
}

export default async function EagleEyeTestersPage({
  searchParams,
}: {
  searchParams: Promise<{ tester?: string }>;
}) {
  const owner = await getEagleEyeOwner();
  if (!owner) notFound();

  const [{ data, error }, { data: release }, params] = await Promise.all([
    owner.admin.from("beta_testers")
      .select("id, full_name, contact_email, tester_status, certificate_status, certificate_number, certificate_issued_at, notes, created_at")
      .order("created_at", { ascending: true }),
    owner.admin.from("beta_tester_certificate_release")
      .select("public_launch_live")
      .eq("id", true)
      .maybeSingle(),
    searchParams,
  ]);

  if (error) throw new Error("The beta tester registry could not be loaded.");
  const testers = (data ?? []) as Tester[];
  const launchLive = release?.public_launch_live === true;

  return (
    <main className="eagle-testers-page">
      <header className="eagle-testers-header">
        <div>
          <p className="eyebrow">KAIZORA AI ACADEMY · PRIVATE OWNER CONSOLE</p>
          <h1>Beta tester recognition</h1>
          <p>Owner controls for beta tester recognition. These records are separate from learner enrolments and course certificates.</p>
        </div>
        <a href="/eagle-eye">Back to Eagle Eye</a>
      </header>

      {params.tester === "launch-locked" && <p className="notice" role="status">Appreciation certificates remain locked until the public launch gate is enabled.</p>}
      {!launchLive && <p className="notice" role="status">Public launch is not marked live. Tester eligibility and appreciation certificate issuance are locked.</p>}
      {params.tester === "eligible" && <p className="notice" role="status">Tester marked eligible. Certificate issuance remains a separate manual action.</p>}
      {params.tester === "issued" && <p className="notice" role="status">Appreciation certificate issued and recorded.</p>}

      <section className="registry">
        <div className="section-heading">
          <div><p className="eyebrow">RECOGNITION REGISTRY</p><h2>Beta testers</h2></div>
          <span>{testers.length} registered</span>
        </div>
        {testers.length === 0 ? <p className="empty">No beta testers have been registered yet.</p> : (
          <div className="tester-list">
            {testers.map((tester) => (
              <article className="tester-card" key={tester.id}>
                <div className="tester-top">
                  <div><h3>{tester.full_name}</h3><p>{tester.contact_email || "No email recorded"}</p></div>
                  <span className={`status status-${tester.certificate_status}`}>{tester.certificate_status.replaceAll("_", " ")}</span>
                </div>
                <p className="tester-notes">{tester.notes || "No additional notes."}</p>
                <div className="tester-meta">
                  <span>Tester: {tester.tester_status}</span>
                  <span>Issued: {date(tester.certificate_issued_at)}</span>
                  {tester.certificate_number && <span>Certificate: {tester.certificate_number}</span>}
                </div>
                <div className="tester-actions">
                  {tester.tester_status !== "active" && <span className="muted">Inactive testers cannot receive certificates.</span>}
                  {tester.tester_status === "active" && tester.certificate_status !== "issued" && !launchLive && <span className="muted">Locked until public launch.</span>}
                  {tester.tester_status === "active" && tester.certificate_status === "pending_launch" && launchLive && (
                    <form action={markTesterCertificateEligibleAction}>
                      <input type="hidden" name="testerId" value={tester.id} />
                      <ActionSubmitButton className="secondary" pendingLabel="Updating tester eligibility…">Mark eligible after launch</ActionSubmitButton>
                    </form>
                  )}
                  {tester.tester_status === "active" && tester.certificate_status === "eligible" && launchLive && (
                    <form action={issueTesterAppreciationCertificateAction}>
                      <input type="hidden" name="testerId" value={tester.id} />
                      <ActionSubmitButton pendingLabel="Issuing appreciation certificate…">Issue appreciation certificate</ActionSubmitButton>
                    </form>
                  )}
                  {tester.certificate_status === "issued" && tester.certificate_number && (
                    <a className="download" href={`/eagle-eye/testers/${tester.id}/certificate`}>Download appreciation certificate</a>
                  )}
                  {tester.certificate_status === "withheld" && <span className="muted">Recognition has been withheld.</span>}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <style>{`
        .eagle-testers-page{min-height:100vh;background:#f5f6f8;color:#182337;padding:clamp(22px,5vw,64px);font-family:Arial,sans-serif}
        .eagle-testers-header,.section-heading,.tester-top,.tester-meta,.tester-actions{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}
        .eagle-testers-header{max-width:1100px;margin:0 auto 34px}
        .eagle-testers-header h1{font-size:clamp(34px,5vw,48px);margin:8px 0;color:#102b53}
        .eagle-testers-header p:not(.eyebrow){max-width:650px;color:#68778c;line-height:1.7}
        .eagle-testers-header>a,.download{color:#17365f;font-weight:700}
        .eyebrow{font-size:10px;letter-spacing:1.4px;font-weight:800;color:#b17919}
        .registry{max-width:1100px;margin:auto}
        .section-heading{margin-bottom:16px}.section-heading h2{margin:0;color:#142f57;font-size:24px}.section-heading>span{color:#758297;font-size:12px}
        .tester-list{display:grid;gap:14px}.tester-card{background:#fff;border:1px solid #e1e6ed;border-radius:10px;padding:20px}
        .tester-top h3{margin:0 0 5px;color:#18355c}.tester-top p,.tester-notes{margin:0;color:#728096;font-size:13px;line-height:1.6}
        .tester-notes{margin:15px 0}.tester-meta{justify-content:flex-start;font-size:11px;color:#68778c;padding-top:12px;border-top:1px solid #edf0f4}
        .status{font-size:10px;text-transform:uppercase;letter-spacing:.7px;padding:7px 10px;border-radius:20px;background:#edf0f4;color:#526176}
        .status-issued{background:#e8f4ed;color:#276344}.status-eligible{background:#fff3df;color:#805a1b}.status-withheld{background:#f8e9e9;color:#8b3434}
        .tester-actions{justify-content:flex-start;margin-top:15px}
        button,.download{border:0;border-radius:6px;padding:11px 14px;background:#17365f;color:#fff;font-size:12px;font-weight:700;text-decoration:none;cursor:pointer}
        button.secondary{background:#e9edf3;color:#17365f}.muted,.empty{font-size:12px;color:#78869a}
        .notice{max-width:1100px;margin:0 auto 18px;padding:13px 16px;background:#e8f4ed;color:#276344;border-radius:7px;font-size:13px}
        @media(max-width:560px){.eagle-testers-page{padding:22px 15px}.tester-card{padding:16px}}
      `}</style>
    </main>
  );
}
