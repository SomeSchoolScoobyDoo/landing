import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function verifyWebhook(rawBody: string, request: Request, secret: string) {
  const id = request.headers.get("svix-id");
  const timestamp = request.headers.get("svix-timestamp");
  const signatureHeader = request.headers.get("svix-signature");
  if (!id || !timestamp || !signatureHeader) return false;

  const timestampNumber = Number(timestamp);
  if (!Number.isFinite(timestampNumber) || Math.abs(Date.now() / 1000 - timestampNumber) > 300) return false;

  const secretValue = secret.startsWith("whsec_") ? secret.slice(6) : secret;
  let key: Buffer;
  try {
    key = Buffer.from(secretValue, "base64");
  } catch {
    return false;
  }

  const expected = createHmac("sha256", key)
    .update(`${id}.${timestamp}.${rawBody}`)
    .digest("base64");

  return signatureHeader.split(" ").some((entry) => {
    const [version, supplied] = entry.split(",");
    if (version !== "v1" || !supplied) return false;
    const expectedBuffer = Buffer.from(expected);
    const suppliedBuffer = Buffer.from(supplied);
    return expectedBuffer.length === suppliedBuffer.length && timingSafeEqual(expectedBuffer, suppliedBuffer);
  });
}

export async function POST(request: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook secret is not configured." }, { status: 503 });

  const rawBody = await request.text();
  if (!verifyWebhook(rawBody, request, secret)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  let event: {
    type?: string;
    created_at?: string;
    data?: { email_id?: string; id?: string; reason?: string; bounce?: { type?: string; message?: string } };
  };
  try {
    event = JSON.parse(rawBody) as typeof event;
  } catch {
    return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
  }

  const eventType = event.type ?? "";
  if (!["email.delivered", "email.bounced", "email.failed"].includes(eventType)) {
    return NextResponse.json({ received: true, ignored: true });
  }

  const providerMessageId = event.data?.email_id ?? event.data?.id;
  if (!providerMessageId) return NextResponse.json({ received: true, ignored: true });

  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "Supabase service role is not configured." }, { status: 503 });

  const { data: emailEvent, error: lookupError } = await admin
    .from("legacy_scholarship_email_events")
    .select("id,member_id,email_type,sent_at")
    .eq("provider_message_id", providerMessageId)
    .maybeSingle();

  if (lookupError) return NextResponse.json({ error: "Email event could not be matched." }, { status: 500 });
  if (!emailEvent) return NextResponse.json({ received: true, ignored: true });

  const occurredAt = event.created_at && !Number.isNaN(new Date(event.created_at).getTime())
    ? new Date(event.created_at).toISOString()
    : new Date().toISOString();

  if (eventType === "email.delivered") {
    const { error } = await admin
      .from("legacy_scholarship_email_events")
      .update({ status: "delivered", delivered_at: occurredAt, error_detail: "" })
      .eq("id", emailEvent.id);
    if (error) return NextResponse.json({ error: "Delivery status could not be saved." }, { status: 500 });
    if (emailEvent.email_type === "invitation" && emailEvent.sent_at) {
      const { error: memberError } = await admin
        .from("legacy_cohort_members")
        .update({
          invitation_status: "invited",
          invited_at: emailEvent.sent_at,
          invitation_failure_detail: "",
          updated_at: new Date().toISOString(),
        })
        .eq("id", emailEvent.member_id);
      if (memberError) return NextResponse.json({ error: "Delivered invitation status could not be updated." }, { status: 500 });
    }
    return NextResponse.json({ received: true, status: "delivered" });
  }

  const detail = (event.data?.bounce?.message || event.data?.reason || event.data?.bounce?.type || eventType).slice(0, 1500);
  const { error: updateError } = await admin
    .from("legacy_scholarship_email_events")
    .update({ status: "failed", failed_at: occurredAt, error_detail: detail })
    .eq("id", emailEvent.id);
  if (updateError) return NextResponse.json({ error: "Failure status could not be saved." }, { status: 500 });

  if (emailEvent.email_type === "invitation") {
    const { error: memberError } = await admin
      .from("legacy_cohort_members")
      .update({
        invitation_status: "not_invited",
        invited_at: null,
        invitation_failure_detail: `Invitation delivery failed: ${detail}`,
        updated_at: new Date().toISOString(),
      })
      .eq("id", emailEvent.member_id)
      .eq("scholarship_status", "reserved");
    if (memberError) return NextResponse.json({ error: "Invitation status could not be reset." }, { status: 500 });
  }

  return NextResponse.json({ received: true, status: "failed" });
}
