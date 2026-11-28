"use client";

import Image from "next/image";
import { useState } from "react";

type CourseCompletionBadgeProps = {
  learnerName: string;
  courseTitle: string;
  issuedAt: string;
};

const BADGE_IMAGE = "/certificates/Kaizora%20Badge%20Of%20Completion.jpg";

function fitText(context: CanvasRenderingContext2D, value: string, family: string, weight: string, size: number, maxWidth: number) {
  let fontSize = size;
  context.font = `${weight} ${fontSize}px ${family}`;
  while (context.measureText(value).width > maxWidth && fontSize > 16) {
    fontSize -= 1;
    context.font = `${weight} ${fontSize}px ${family}`;
  }
  return fontSize;
}

export function CourseCompletionBadge({ learnerName, courseTitle, issuedAt }: CourseCompletionBadgeProps) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  const date = new Date(issuedAt).toLocaleDateString("en-NG", {
    day: "numeric", month: "long", year: "numeric",
  });

  async function downloadBadgeImage() {
    setDownloading(true);
    setDownloadError("");
    try {
      const artwork = new window.Image();
      artwork.src = BADGE_IMAGE;
      await new Promise<void>((resolve, reject) => {
        artwork.onload = () => resolve();
        artwork.onerror = () => reject(new Error("The original badge artwork could not be loaded."));
      });

      const canvas = document.createElement("canvas");
      canvas.width = artwork.naturalWidth;
      canvas.height = artwork.naturalHeight;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Image rendering is unavailable in this browser.");
      context.drawImage(artwork, 0, 0, canvas.width, canvas.height);
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillStyle = "#49301d";

      const centerX = canvas.width / 2;
      const maxWidth = canvas.width * 0.80;
      const nameSize = fitText(context, learnerName, "Georgia, serif", "700", canvas.width * 0.041, maxWidth);
      context.font = `700 ${nameSize}px Georgia, serif`;
      context.fillText(learnerName, centerX, canvas.height * 0.565, maxWidth);

      const courseSize = fitText(context, courseTitle, "Arial, sans-serif", "600", canvas.width * 0.027, maxWidth);
      context.font = `600 ${courseSize}px Arial, sans-serif`;
      context.fillText(courseTitle, centerX, canvas.height * 0.625, maxWidth);

      context.font = `700 ${Math.max(14, canvas.width * 0.017)}px Arial, sans-serif`;
      context.fillText(`COMPLETED · ${date}`.toUpperCase(), centerX, canvas.height * 0.69, maxWidth);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((result) => result ? resolve(result) : reject(new Error("The badge image could not be exported.")), "image/png");
      });
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const safeName = learnerName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "learner";
      anchor.href = objectUrl;
      anchor.download = `kaizora-badge-of-completion-${safeName}.png`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      setDownloadError(error instanceof Error ? error.message : "The badge image could not be downloaded.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <section
      className="kaizora-badge-wrap"
      aria-label={`Badge of Completion for ${courseTitle}, awarded to ${learnerName}`}
    >
      <div className="kaizora-badge-artwork">
        <Image
          className="kaizora-badge-background"
          src={BADGE_IMAGE}
          alt=""
          width={1024}
          height={1024}
          unoptimized
        />
        <div className="kaizora-badge-details">
          <p className="kaizora-badge-name">{learnerName}</p>
          <p className="kaizora-badge-course">{courseTitle}</p>
          <p className="kaizora-badge-date">COMPLETED · {date}</p>
        </div>
      </div>
      <button className="kaizora-badge-download" type="button" onClick={downloadBadgeImage} disabled={downloading}>
        {downloading ? "Preparing badge…" : "Download badge image"}
      </button>
      {downloadError && <p className="kaizora-badge-error" role="alert">{downloadError}</p>}
      <style>{`
        .kaizora-badge-wrap{width:min(100%,420px);margin:20px auto;line-height:1.2;text-align:center}
        .kaizora-badge-artwork{position:relative;width:100%;aspect-ratio:1/1;overflow:hidden}
        .kaizora-badge-background{display:block;width:100%;height:100%;object-fit:contain}
        .kaizora-badge-details{position:absolute;inset:43% 10% 18%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#49301d}
        .kaizora-badge-name{font:700 clamp(17px,4vw,25px)/1.2 Georgia,serif;margin:0 0 12px;max-width:100%;overflow-wrap:anywhere}
        .kaizora-badge-course{font:600 clamp(12px,2.8vw,17px)/1.3 Arial,sans-serif;margin:0;max-width:90%;overflow-wrap:anywhere}
        .kaizora-badge-date{font:700 clamp(9px,2vw,12px)/1.2 Arial,sans-serif;letter-spacing:.04em;margin:14px 0 0}
        .kaizora-badge-download{margin-top:12px;border:0;border-radius:6px;padding:11px 15px;background:#17365f;color:#fff;font-size:12px;font-weight:700;cursor:pointer}
        .kaizora-badge-download:disabled{opacity:.65;cursor:wait}
        .kaizora-badge-error{font-size:12px;color:#a12d2d}
        @media print{.kaizora-badge-wrap{width:100%;max-width:420px}.kaizora-badge-download{display:none}}
      `}</style>
    </section>
  );
}
