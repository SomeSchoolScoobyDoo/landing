import { NextResponse } from "next/server";
import { getEagleEyeOwner } from "@/lib/eagle-eye/auth";
import { renderCertificatePdf } from "@/lib/certificates/pdf";

export const runtime = "nodejs";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ testerId: string }> },
) {
  const owner = await getEagleEyeOwner();
  if (!owner) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const { testerId } = await params;
  if (!UUID_PATTERN.test(testerId)) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const { data: tester, error } = await owner.admin
    .from("beta_testers")
    .select("full_name, tester_status, certificate_status, certificate_number, certificate_issued_at")
    .eq("id", testerId)
    .maybeSingle();

  if (error || !tester || tester.tester_status !== "active" ||
      tester.certificate_status !== "issued" || !tester.certificate_number || !tester.certificate_issued_at) {
    return NextResponse.json({ error: "Certificate not found." }, { status: 404 });
  }

  try {
    const pdf = await renderCertificatePdf({
      certificate_number: tester.certificate_number,
      learner_name_snapshot: tester.full_name,
      course_title_snapshot: "",
      certificate_title: "CERTIFICATE OF APPRECIATION",
      recognition_text: "In appreciation of your contribution as a founding beta tester of Kaizora AI Academy.",
      signatory_name: "Chisom Okafor",
      signatory_title: "Founder",
      institution_name: "Kaizora AI Academy",
      issued_at: tester.certificate_issued_at,
    });
    return new Response(new Uint8Array(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${tester.certificate_number}-appreciation.pdf"`,
        "Cache-Control": "private, no-store, max-age=0",
      },
    });
  } catch {
    return NextResponse.json({ error: "The appreciation certificate could not be generated." }, { status: 500 });
  }
}
