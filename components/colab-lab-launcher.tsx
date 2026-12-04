"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { startColabLabAction, type ColabLaunchState } from "@/app/learn/colab-actions";

type ColabLab = {
  title?: string;
  description?: string;
  tasks?: string[];
  starter_code?: string;
  submit_code?: string;
};

function LaunchButton() {
  const { pending } = useFormStatus();
  return <button className="button button-primary" type="submit" disabled={pending}>{pending ? "Preparing Colab session…" : "Prepare Colab session →"}</button>;
}

export function ColabLabLauncher({ lessonId, lab }: { lessonId: string; lab: ColabLab }) {
  const [state, action] = useActionState<ColabLaunchState | null, FormData>(startColabLabAction, null);
  const notebookCode = state?.ok
    ? (lab.submit_code ?? "")
        .replaceAll("__KAIZORA_TOKEN__", state.token)
        .replaceAll("__KAIZORA_ENDPOINT__", state.endpoint)
    : "";
  const copyCode = async (value: string) => {
    if (!value || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // The code remains visible for manual copying when clipboard access is unavailable.
    }
  };

  return (
    <section className="colab-lab-panel" aria-labelledby="colab-lab-title">
      <div className="colab-lab-heading">
        <p className="eyebrow">OPTIONAL HANDS-ON NOTEBOOK</p>
        <h3 id="colab-lab-title">{lab.title || "Google Colab practical lab"}</h3>
        {lab.description && <p>{lab.description}</p>}
      </div>
      {Array.isArray(lab.tasks) && lab.tasks.length > 0 && (
        <ol className="colab-lab-tasks">{lab.tasks.map((task, index) => <li key={index}>{task}</li>)}</ol>
      )}
      <form action={action}>
        <input type="hidden" name="lessonId" value={lessonId} />
        <LaunchButton />
      </form>
      {state && !state.ok && <p className="colab-lab-error" role="alert">{state.message}</p>}
      {state?.ok && (
        <div className="colab-lab-session" aria-live="polite">
          <p className="colab-lab-success">Your one-time lab session is ready. It expires in 30 minutes.</p>
          <a className="button button-primary" href="https://colab.research.google.com/#create=true" target="_blank" rel="noreferrer">Open a notebook in Colab ↗</a>
          <p>Copy the starter cell into Colab, complete the TODOs and run it. Then copy and run the final verification cell separately. Keep the one-time token private.</p>
          <div className="colab-lab-code-group">
            <h4>1. Starter cell</h4>
            <pre className="colab-lab-code"><code>{lab.starter_code || "# Add your practical work here."}</code></pre>
            <button type="button" className="button button-secondary" onClick={() => void copyCode(lab.starter_code || "")}>Copy starter cell</button>
          </div>
          <div className="colab-lab-code-group">
            <h4>2. Final verification cell</h4>
            <pre className="colab-lab-code"><code>{notebookCode}</code></pre>
            <button type="button" className="button button-secondary" onClick={() => void copyCode(notebookCode)}>Copy verification cell</button>
          </div>
          <p className="colab-lab-expiry">Session expires: {new Date(state.expiresAt).toLocaleTimeString()}</p>
        </div>
      )}
    </section>
  );
}
