"use client";

import { useState } from "react";
import { submitTrainingRequestAction } from "@/app/training/actions";

type TrainingRequestFormProps = {
  organizationId?: string;
  organizationName?: string;
};

export function TrainingRequestForm({
  organizationId,
  organizationName,
}: TrainingRequestFormProps) {
  const institutional = Boolean(organizationId);
  const [deliveryMode, setDeliveryMode] = useState("live_virtual");
  const needsLocation = deliveryMode !== "live_virtual";

  return (
    <form action={submitTrainingRequestAction} className="training-form">
      {organizationId && <input type="hidden" name="organizationId" value={organizationId} />}
      <div className="training-form-grid">
        {!institutional && (
          <label>
            I am requesting as
            <select name="requestType" defaultValue="individual" required>
              <option value="individual">An individual learner</option>
              <option value="school">A school or educational institution</option>
              <option value="corporation">A company or organisation</option>
            </select>
          </label>
        )}
        {!institutional && (
          <label>
            School / organisation name <span className="training-optional">If applicable</span>
            <input name="organizationName" maxLength={180} placeholder="Your organisation's name" />
          </label>
        )}
        {institutional && (
          <div className="training-context">
            <span>REQUESTING FOR</span>
            <strong>{organizationName}</strong>
            <small>This request will be visible to authorised administrators of this workspace.</small>
          </div>
        )}
        <label>
          Contact person&apos;s name
          <input name="contactName" autoComplete="name" minLength={2} maxLength={120} required placeholder="Full name" />
        </label>
        <label>
          Work or contact email
          <input name="contactEmail" type="email" autoComplete="email" maxLength={254} required placeholder="name@example.com" />
        </label>
        <label>
          Phone / WhatsApp number
          <input name="contactPhone" type="tel" autoComplete="tel" minLength={5} maxLength={40} required placeholder="+234..." />
        </label>
        <label>
          What kind of training do you need?
          <select name="engagementType" defaultValue="private_lessons" required>
            <option value="private_lessons">Personalised private lessons</option>
            <option value="cohort_training">Training for a group or cohort</option>
            <option value="workshop">Practical workshop</option>
            <option value="seminar">Seminar or speaking session</option>
          </select>
        </label>
        <label>
          Preferred delivery
          <select name="deliveryMode" value={deliveryMode} onChange={(event) => setDeliveryMode(event.target.value)} required>
            <option value="live_virtual">Live online</option>
            <option value="in_person">In person / physical</option>
            <option value="hybrid">Hybrid (in person and online)</option>
          </select>
        </label>
        <label>
          Subject or topic
          <input name="subject" minLength={2} maxLength={180} required placeholder="e.g. Cybersecurity awareness, AI automation..." />
        </label>
        <label>
          Participants&apos; current level
          <select name="audienceLevel" defaultValue="">
            <option value="">Not sure / mixed levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
            <option value="mixed">Mixed experience</option>
          </select>
        </label>
        <label>
          Number of learners / employees
          <input name="participantCount" type="number" min={1} max={10000} defaultValue={1} required />
        </label>
        <label>
          Expected duration
          <select name="durationDays" defaultValue="1" required>
            <option value="1">One day</option>
            <option value="2">Two days</option>
            <option value="3">Three days</option>
            <option value="5">One working week</option>
            <option value="10">Two working weeks</option>
            <option value="15">Three working weeks</option>
            <option value="30">One month / ongoing programme</option>
          </select>
        </label>
        <label className="training-full">
          What should participants be able to do after the training?
          <textarea name="objectives" minLength={10} maxLength={4000} rows={4} required placeholder="Tell us about the skills, outcomes or problems this training should address." />
        </label>
        <label className="training-full">
          Preferred dates or schedule <span className="training-optional">Optional</span>
          <input name="preferredDates" maxLength={500} placeholder="e.g. Weekdays in February, or dates you have in mind" />
        </label>
        <div className="training-full training-logistics">
          <h3>Location and practical arrangements</h3>
          <p>For physical or hybrid sessions, location helps us assess instructor travel, accommodation and other logistics. These are considered in your tailored proposal.</p>
        </div>
        <label>
          Country
          <input name="locationCountry" required={needsLocation} maxLength={100} placeholder="e.g. Nigeria" />
        </label>
        <label>
          State / region
          <input name="locationState" required={needsLocation} maxLength={100} placeholder="e.g. Lagos" />
        </label>
        <label>
          City / town
          <input name="locationCity" required={needsLocation} maxLength={100} placeholder="e.g. Ikeja" />
        </label>
        <label>
          Venue address <span className="training-optional">Optional</span>
          <input name="venueAddress" maxLength={500} placeholder="Venue or area, if known" />
        </label>
        <div className="training-full training-checks">
          <label><input type="checkbox" name="accommodationNeeded" value="yes" /> Accommodation may be needed for the instructor(s)</label>
          <label><input type="checkbox" name="mealsNeeded" value="yes" /> Meals / feeding should be included in the proposal</label>
        </div>
        <label className="training-full">
          Other logistics or accessibility details <span className="training-optional">Optional</span>
          <textarea name="logisticsNotes" rows={3} maxLength={2000} placeholder="Travel arrangements, venue facilities, equipment, accessibility, breaks or other details." />
        </label>
        <label>
          Indicative budget <span className="training-optional">Optional</span>
          <input name="budgetRange" maxLength={120} placeholder="A range is enough, if available" />
        </label>
        <label>
          Preferred follow-up channel
          <select name="followUpChannel" defaultValue="email" required>
            <option value="email">Email</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="phone">Phone call</option>
          </select>
        </label>
      </div>
      <label className="training-honeypot" aria-hidden="true">
        Leave this field empty
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <div className="training-form-footer">
        <p>There is no one-size-fits-all price. Kaizora reviews the subject, preparation, delivery time, participant count and any travel, accommodation or meal requirements before preparing a proposal.</p>
        <button className="button button-primary" type="submit">Submit training request <span>→</span></button>
      </div>
      <style>{`
        .training-form{background:var(--paper,#fff);border:1px solid var(--line,#e6ebf1);border-radius:10px;padding:clamp(20px,4vw,34px);color:var(--ink,#14233b)}
        .training-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:19px}
        .training-form label{display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:700;color:var(--ink,#14233b);min-width:0}
        .training-form input:not([type=checkbox]),.training-form select,.training-form textarea{width:100%;min-width:0;border:1px solid var(--line,#dce2ea);border-radius:6px;padding:12px 13px;background:var(--paper,#fff);color:var(--ink,#14233b);font:inherit;font-size:13px;line-height:1.5}
        .training-form textarea{resize:vertical}
        .training-form input:focus,.training-form select:focus,.training-form textarea:focus{outline:2px solid var(--orange,#fba11b);outline-offset:2px}
        .training-optional{font-size:10px;font-weight:400;color:var(--muted,#65738a)}
        .training-full{grid-column:1/-1}
        .training-context{grid-column:1/-1;display:flex;flex-direction:column;gap:6px;padding:16px;background:var(--soft,#f5f7fa);border-radius:7px}
        .training-context span{font-size:9px;letter-spacing:1.4px;color:var(--muted,#65738a)}
        .training-context strong{font-size:17px}.training-context small{font-size:11px;color:var(--muted,#65738a)}
        .training-logistics{border-top:1px solid var(--line,#e6ebf1);padding-top:18px}
        .training-logistics h3{margin:0 0 6px;font:700 17px Manrope,Arial,sans-serif}
        .training-logistics p,.training-form-footer p{margin:0;color:var(--muted,#65738a);font-size:12px;line-height:1.75}
        .training-checks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
        .training-form .training-checks label{flex-direction:row;align-items:flex-start;font-weight:500;line-height:1.5}
        .training-form .training-checks input{margin-top:2px;accent-color:var(--navy,#112e5d)}
        .training-form-footer{display:flex;justify-content:space-between;align-items:center;gap:22px;margin-top:26px;padding-top:20px;border-top:1px solid var(--line,#e6ebf1)}
        .training-form-footer p{max-width:580px}
        .training-form-footer button{white-space:nowrap;border:0;cursor:pointer}
        .training-honeypot{position:absolute!important;left:-10000px!important;width:1px!important;height:1px!important;overflow:hidden!important}
        @media(max-width:640px){.training-form-grid{grid-template-columns:minmax(0,1fr)}.training-full{grid-column:auto}.training-checks{grid-template-columns:1fr}.training-form-footer{align-items:stretch;flex-direction:column}.training-form-footer button{justify-content:center}}
      `}</style>
    </form>
  );
}
