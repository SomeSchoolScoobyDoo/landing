# Kaizora Legacy Scholarship and C08

## Programme rules

- The scholarship is reserved for the 16 former Kaizora Cohort 2 students already listed in `public.legacy_cohort_members`.
- The scholarship course is C08, **Workflow and Business Process Automation**.
- The course remains a paid course in the public catalogue. The scholarship is a private 100% fee-waiver entitlement and must not change the course's public price or access type.
- An account must use the same verified email address that received the invitation.
- Creating an account links the profile name and user ID to the cohort record. It does not redeem the scholarship or grant course access.
- The 42-day redemption window starts from the successful invitation send timestamp stored in `invited_at`.
- An unredeemed scholarship expires after 42 days. A redeemed scholarship does not expire and course completion has no six-week deadline.
- An academy admin can reinstate an expired reservation by setting `redemption_deadline_override`. Reinstatement does not send an email.
- Course access is created only by `public.redeem_legacy_scholarship()`, which checks the verified account email, invitation status, redemption deadline and published C08 course.
- The public RPC is an invoker-only wrapper. Privileged logic is in the non-exposed `private` schema.

## Approved email sequence

The email ledger enforces one record per member and email type:

1. Invitation on launch.
2. Four-weeks-remaining reminder at day 14, only if the scholarship is still unredeemed.
3. Two-weeks-remaining reminder at day 28, only if the scholarship is still unredeemed.
4. One **Happy learning!** email immediately after redemption.

No other learning reminders, progress emails, newsletters or post-redemption messages are part of this workflow. The email event table has a unique constraint on `(member_id, email_type)`; provider requests reuse a stable idempotency key.

The invitation timestamp is written only after Resend accepts the email. Network or transient provider outcomes stay pending until they can be safely reconciled. A pending outcome older than 23 hours is not blindly retried because the provider's idempotency window may have expired.

The Resend webhook records delivered and failed outcomes. If an invitation bounces, the member is returned to `not_invited` and the redemption clock is cleared.

## Launch controls

The separate `legacy_scholarship_settings` row starts with:

- `public_launch_at = null`
- `invitations_enabled = false`

This is intentionally separate from the beta-tester certificate release flag. Invitations require all three conditions:

1. The actual public launch timestamp has been recorded and is in the past.
2. Scholarship invitations are enabled by an academy admin.
3. C08 has been published.

The admin route is `/eagle-eye/legacy-scholarship`. It does not send anything merely by opening the page. An admin must explicitly submit the invitation action.

## C08 course

Source: `content/courses/C08_Workflow_and_Business_Process_Automation.json`

- 8 modules
- 24 lessons
- 24-28 hours of estimated learning time
- 24 lesson knowledge checks with 4 questions each (96 total)
- 8 module quizzes with 8 questions each (64 total)
- 1 final assessment with 40 questions
- 200 assessment questions with protected answer keys stored separately from learner-visible question data
- 1 optional Google Colab data-validation lab in lesson 4.2; learners may use a local Python environment instead
- 1 required capstone practical verification at lesson 8.2

Regular lesson exercises are practice-only for C08. Lesson 8.2 requires an approved practical submission. Learners can upload a workflow export, screenshots or test evidence to the private `course-practical-submissions` bucket. Academy admins review submissions at `/eagle-eye/practical-reviews`. A certificate is not eligible until the required capstone is approved, every published lesson is completed and every required assessment is passed.

The lesson 4.2 Colab lab is a separate optional data exercise. It uses fictional service-request records and a short-lived, one-time verification token. Passing its checks records the lab evidence and completes that lesson, but it does not replace the required C08 capstone review. No other C08 lesson requires Colab.

The course is currently seeded as a **draft paid course** in the development database. It is not publicly available and no learner has been enrolled through the scholarship.

The private owner review page is `/eagle-eye/courses/c08`. It shows the full module outline and checks the required content and credential counts. Publishing requires an explicit typed confirmation (`PUBLISH C08`) and a database-side admin check. Publishing the course does not enable scholarship invitations or send any emails.

## Required environment configuration

Configure these server-side environment variables in the LMS deployment:

- `SUPABASE_SERVICE_ROLE_KEY`: required for private admin and email ledger operations.
- `RESEND_API_KEY`: Resend API key.
- `CERTIFICATE_FROM_EMAIL`: verified Resend sender used for academy mail.
- `NEXT_PUBLIC_APP_URL`: absolute public LMS URL used in scholarship links.
- `CRON_SECRET`: secret used by Vercel Cron to call the reminder endpoint.
- `RESEND_WEBHOOK_SECRET`: signing secret for the Resend webhook.

Configure the Resend webhook URL as `/api/webhooks/resend` and subscribe to `email.delivered`, `email.bounced` and `email.failed`.

The Vercel cron runs daily at 13:00 UTC (14:00 in Nigeria). It checks the invitation timestamp and only sends a reminder once its 14- or 28-day threshold has passed.

## Development workflow

Validate the course JSON:

```bash
npm run validate:course
```

Import or refresh the course from the JSON source when a server-side Supabase service key is available:

```bash
npm run import:course
```

The importer refuses to rewrite assessment questions after learner attempts exist and preserves published status on repeat runs.

Do not publish C08 or enable invitation sending until the course content, practical review experience, email configuration, webhook and reminder scheduler have been reviewed. Do not use production for these development changes.
