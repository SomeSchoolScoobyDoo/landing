"use client";

import { useState } from "react";

type CourseCompletionBadgeProps = {
  learnerName: string;
  courseTitle: string;
  issuedAt: string;
};

const NAVY = "#112E5D";
const ORANGE = "#FBA11B";
const WHITE = "#FFFFFF";

function drawWrappedText(
  context: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
) {
  const words = value.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);

  const visibleLines = lines.slice(0, maxLines);
  if (lines.length > maxLines && visibleLines.length) {
    let last = visibleLines[visibleLines.length - 1];
    while (last.length > 3 && context.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1);
    }
    visibleLines[visibleLines.length - 1] = `${last.trimEnd()}…`;
  }

  visibleLines.forEach((text, index) => context.fillText(text, x, y + index * lineHeight));
}

export function CourseCompletionBadge({ learnerName, courseTitle, issuedAt }: CourseCompletionBadgeProps) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const parsedDate = new Date(issuedAt);
  const date = Number.isNaN(parsedDate.getTime())
    ? "Date unavailable"
    : parsedDate.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });

  const downloadBadgeImage = async () => {
    setDownloading(true);
    setDownloadError("");

    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 1200;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Your browser could not prepare the badge image.");

      context.fillStyle = WHITE;
      context.fillRect(0, 0, 1200, 1200);
      context.fillStyle = NAVY;
      context.fillRect(0, 0, 1200, 300);
      context.fillStyle = ORANGE;
      context.fillRect(0, 300, 1200, 18);

      context.textAlign = "center";
      context.textBaseline = "alphabetic";
      context.fillStyle = WHITE;
      context.font = "700 34px Arial, sans-serif";
      context.letterSpacing = "5px";
      context.fillText("KAIZORA AI ACADEMY", 600, 105);
      context.letterSpacing = "2px";
      context.font = "700 66px Arial, sans-serif";
      context.fillText("BADGE OF", 600, 195);
      context.fillText("COMPLETION", 600, 265);

      context.fillStyle = NAVY;
      context.letterSpacing = "3px";
      context.font = "700 28px Arial, sans-serif";
      context.fillText("AWARDED TO", 600, 430);

      context.fillStyle = NAVY;
      context.letterSpacing = "0px";
      context.font = "700 66px Arial, sans-serif";
      drawWrappedText(context, learnerName || "Learner", 600, 535, 980, 78, 2);

      context.fillStyle = "#53647B";
      context.font = "400 28px Arial, sans-serif";
      context.fillText("FOR COMPLETING", 600, 720);

      context.fillStyle = NAVY;
      context.font = "700 46px Arial, sans-serif";
      drawWrappedText(context, courseTitle || "Course completion", 600, 805, 980, 58, 3);

      context.fillStyle = "#53647B";
      context.font = "600 27px Arial, sans-serif";
      context.letterSpacing = "2px";
      context.fillText(`DATE AWARDED  ·  ${date.toUpperCase()}`, 600, 1085);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((result) => result ? resolve(result) : reject(new Error("The badge image could not be exported.")), "image/png");
      });
      const safeName = (learnerName || "learner").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "learner";
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `kaizora-completion-badge-${safeName}.png`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      setDownloadError(error instanceof Error ? error.message : "The badge image could not be downloaded.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section className="kaizora-badge-wrap" aria-label={`Badge of Completion for ${courseTitle}, awarded to ${learnerName}`}>
      <div className="kaizora-badge-artwork">
        <header className="kaizora-badge-header">
          <p className="kaizora-badge-brand">KAIZORA AI ACADEMY</p>
          <h3>Badge of<br />Completion</h3>
        </header>
        <div className="kaizora-badge-content">
          <p className="kaizora-badge-eyebrow">AWARDED TO</p>
          <p className="kaizora-badge-name">{learnerName || "Learner"}</p>
          <div className="kaizora-badge-rule" />
          <p className="kaizora-badge-for">FOR COMPLETING</p>
          <p className="kaizora-badge-course">{courseTitle || "Course completion"}</p>
          <p className="kaizora-badge-date"><span>DATE AWARDED</span>{date}</p>
        </div>
      </div>
      <button className="kaizora-badge-download" type="button" onClick={downloadBadgeImage} disabled={downloading}>
        {downloading ? "Preparing badge…" : "Download badge"}
      </button>
      {downloadError && <p className="kaizora-badge-error" role="alert">{downloadError}</p>}
      <style jsx>{`
        .kaizora-badge-wrap{width:min(100%,280px);margin:16px auto 20px;line-height:1.25;text-align:center}
        .kaizora-badge-artwork{width:100%;aspect-ratio:1/1;background:${WHITE};overflow:hidden;display:flex;flex-direction:column;text-align:center}
        .kaizora-badge-header{height:27%;flex:0 0 27%;box-sizing:border-box;background:${NAVY};border-bottom:5px solid ${ORANGE};color:${WHITE};display:flex;flex-direction:column;align-items:center;justify-content:center;padding:8px 12px}
        .kaizora-badge-brand{font:700 clamp(8px,2.3vw,10px)/1.2 Arial,sans-serif;letter-spacing:.13em;margin:0 0 7px}
        .kaizora-badge-header h3{font:700 clamp(17px,5vw,22px)/1.08 Arial,sans-serif;letter-spacing:.025em;text-transform:uppercase;margin:0}
        .kaizora-badge-content{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:10px 18px 12px;color:${NAVY}}
        .kaizora-badge-eyebrow,.kaizora-badge-for{font:700 9px/1.2 Arial,sans-serif;letter-spacing:.14em;margin:0;color:#53647B}
        .kaizora-badge-name{font:700 clamp(17px,5vw,22px)/1.15 Arial,sans-serif;overflow-wrap:anywhere;margin:7px 0 9px;max-width:100%;color:${NAVY}}
        .kaizora-badge-rule{width:34px;height:3px;background:${ORANGE};margin:0 0 9px}
        .kaizora-badge-course{font:700 clamp(12px,3.6vw,15px)/1.2 Arial,sans-serif;overflow-wrap:anywhere;margin:5px 0 12px;max-width:100%;color:${NAVY}}
        .kaizora-badge-date{font:600 10px/1.2 Arial,sans-serif;margin:0;color:#53647B}
        .kaizora-badge-date span{font-size:8px;letter-spacing:.1em;margin-right:6px;color:${NAVY}}
        .kaizora-badge-download{margin-top:10px;border:0;border-radius:6px;padding:9px 13px;background:${NAVY};color:${WHITE};font-size:12px;font-weight:700;cursor:pointer}
        .kaizora-badge-download:disabled{opacity:.65;cursor:wait}
        .kaizora-badge-error{font-size:12px;color:#a12d2d}
      `}</style>
    </section>
  );
}
