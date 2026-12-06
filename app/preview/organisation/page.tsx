import Link from "next/link";
import { Brand } from "@/components/brand";
export default function OrganisationPreview() {
  return <main className="role-preview-page"><header className="site-header"><Brand /><Link href="/preview">All preview views</Link></header><section className="role-preview-wrap"><p className="eyebrow">KAIZORA · ORGANISATION WORKSPACE</p><h1>Organisation workspace <span>in progress.</span></h1><p>The organisation experience is being developed separately and is not part of this public learner preview yet. Existing organisation workflows are being held back while the learner experience is tested.</p><p className="preview-pill">COMING SOON · NOT OPEN FOR LIVE USE</p><Link className="role-back-link" href="/preview">← Back to preview views</Link></section></main>;
}
