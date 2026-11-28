import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

type CertificateRecord = {
  certificate_number: string;
  learner_name_snapshot: string;
  course_title_snapshot: string;
  certificate_title: string;
  recognition_text: string;
  signatory_name: string;
  signatory_title: string;
  institution_name: string;
  issued_at: string;
};

const PAGE_WIDTH = 841.89;
const NAVY = "#142F57";
const BROWN = "#80613A";

export class CertificateTemplateNotReadyError extends Error {
  constructor() {
    super("The original Kaizora certificate artwork is missing.");
    this.name = "CertificateTemplateNotReadyError";
  }
}

function pdfHex(value: string) {
  const replacements: Record<string, number> = {
    "€": 0x80, "‚": 0x82, "ƒ": 0x83, "„": 0x84, "…": 0x85,
    "†": 0x86, "‡": 0x87, "ˆ": 0x88, "‰": 0x89, "Š": 0x8a,
    "‹": 0x8b, "Œ": 0x8c, "Ž": 0x8e, "‘": 0x91, "’": 0x92,
    "“": 0x93, "”": 0x94, "•": 0x95, "–": 0x96, "—": 0x97,
    "˜": 0x98, "™": 0x99, "š": 0x9a, "›": 0x9b, "œ": 0x9c,
    "ž": 0x9e, "Ÿ": 0x9f,
  };
  const bytes = [...value].map((character) => {
    const code = character.codePointAt(0) ?? 63;
    return code <= 255 ? code : replacements[character] ?? 63;
  });
  return `<${bytes.map((byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase()}>`;
}

function color(hex: string) {
  const value = hex.replace("#", "");
  return [0, 2, 4].map((index) => (parseInt(value.slice(index, index + 2), 16) / 255).toFixed(4)).join(" ");
}

function jpegDimensions(jpeg: Buffer) {
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8) throw new Error("The Kaizora artwork is not a valid JPEG.");
  let offset = 2;
  while (offset < jpeg.length) {
    if (jpeg[offset] !== 0xff) { offset++; continue; }
    const marker = jpeg[offset + 1];
    offset += 2;
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    const length = jpeg.readUInt16BE(offset);
    if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
      return { height: jpeg.readUInt16BE(offset + 3), width: jpeg.readUInt16BE(offset + 5) };
    }
    offset += length;
  }
  throw new Error("The dimensions of the Kaizora certificate artwork could not be read.");
}

function text(value: string, x: number, top: number, size: number, fill: string, pageHeight: number, scale: number, bold = false, maxWidth?: number) {
  const safe = pdfHex(value);
  const estimated = Math.max(1, [...value].reduce((sum, character) => sum + (/[ilI.,:;'!| ]/.test(character) ? 0.28 : /[MW@%&]/.test(character) ? 0.82 : 0.54), 0) * size);
  const horizontalScale = maxWidth ? Math.min(100, (maxWidth / estimated) * 100) : 100;
  const pdfX = x * scale;
  const pdfY = pageHeight - top * scale;
  return `${color(fill)} rg BT /${bold ? "F2" : "F1"} ${(size * scale).toFixed(2)} Tf ${horizontalScale.toFixed(2)} Tz 1 0 0 1 ${pdfX.toFixed(2)} ${pdfY.toFixed(2)} Tm ${safe} Tj ET\n`;
}

function centered(value: string, top: number, size: number, fill: string, imageWidth: number, pageHeight: number, scale: number, bold = false, maxWidth = imageWidth * 0.76) {
  const approximateWidth = Math.min(maxWidth, value.length * size * 0.53);
  return text(value, (imageWidth - approximateWidth) / 2, top, size, fill, pageHeight, scale, bold, maxWidth);
}

function buildImagePdf(jpeg: Buffer, width: number, height: number, overlay: string) {
  const pageHeight = PAGE_WIDTH * height / width;
  const imageObject = Buffer.concat([
    Buffer.from(`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, "ascii"),
    jpeg,
    Buffer.from("\nendstream", "ascii"),
  ]);
  const content = Buffer.from(`q\n${PAGE_WIDTH} 0 0 ${pageHeight.toFixed(2)} 0 0 cm /Artwork Do\nQ\n${overlay}`, "ascii");
  const contentObject = Buffer.concat([
    Buffer.from(`<< /Length ${content.length} >>\nstream\n`, "ascii"),
    content,
    Buffer.from("\nendstream", "ascii"),
  ]);
  const objects = [
    Buffer.from("<< /Type /Catalog /Pages 2 0 R >>", "ascii"),
    Buffer.from("<< /Type /Pages /Kids [3 0 R] /Count 1 >>", "ascii"),
    Buffer.from(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${pageHeight.toFixed(2)}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> /XObject << /Artwork 6 0 R >> >> /Contents 7 0 R >>`, "ascii"),
    Buffer.from("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>", "ascii"),
    Buffer.from("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>", "ascii"),
    imageObject,
    contentObject,
  ];
  const parts: Buffer[] = [Buffer.from("%PDF-1.4\n%Kaizora original artwork\n", "ascii")];
  const offsets = [0];
  let length = parts[0].length;
  objects.forEach((object, index) => {
    offsets.push(length);
    const start = Buffer.from(`${index + 1} 0 obj\n`, "ascii");
    const end = Buffer.from("\nendobj\n", "ascii");
    parts.push(start, object, end);
    length += start.length + object.length + end.length;
  });
  const xrefOffset = length;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let index = 1; index < offsets.length; index++) xref += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  parts.push(Buffer.from(`${xref}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`, "ascii"));
  return Buffer.concat(parts);
}

/**
 * The supplied JPG is the certificate itself. Its artwork, fixed wording,
 * borders and founder signature remain untouched. We only fill its blank fields.
 */
export async function renderCertificatePdf(certificate: CertificateRecord) {
  const directory = path.join(process.cwd(), "public", "certificates");
  const isAppreciation = /APPRECIATION|FOUNDING TESTER/i.test(certificate.certificate_title ?? "");
  let artwork: Buffer;
  try {
    artwork = await readFile(path.join(directory, isAppreciation
      ? "Kaizora certificate of appreciation.jpg"
      : "Kaizora certificate of completion.jpg"));
  } catch {
    throw new CertificateTemplateNotReadyError();
  }

  const { width, height } = jpegDimensions(artwork);
  const scale = PAGE_WIDTH / width;
  const pageHeight = PAGE_WIDTH * height / width;
  const issuedDate = new Date(certificate.issued_at).toLocaleDateString("en-NG", {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
  let overlay = "";

  if (isAppreciation) {
    // The appreciation artwork already states the Founding Tester recognition.
    overlay += centered(certificate.learner_name_snapshot, 422, 30, NAVY, width, pageHeight, scale, true, width * 0.72);
    overlay += text(issuedDate, 185, 650, 14, BROWN, pageHeight, scale, true, 230);
    overlay += text(certificate.certificate_number, 965, 650, 12, BROWN, pageHeight, scale, true, 190);
  } else {
    // The completion artwork's blank name and course-title spaces are the only fields filled.
    overlay += centered(certificate.learner_name_snapshot, 331, 30, NAVY, width, pageHeight, scale, true, width * 0.72);
    overlay += centered(certificate.course_title_snapshot, 438, 22, NAVY, width, pageHeight, scale, true, width * 0.70);
    overlay += text(issuedDate, 200, 680, 14, BROWN, pageHeight, scale, true, 230);
    overlay += text(certificate.certificate_number, 970, 680, 12, BROWN, pageHeight, scale, true, 190 * scale);
  }

  return buildImagePdf(artwork, width, height, overlay);
}


/**
 * The approved JPG templates already contain the founder signature. Validate
 * those original artworks rather than relying on the obsolete standalone PNG.
 */
export async function validateCertificateArtworkAssets() {
  const directory = path.join(process.cwd(), "public", "certificates");
  const files = [
    "Kaizora certificate of completion.jpg",
    "Kaizora certificate of appreciation.jpg",
  ];

  for (const file of files) {
    let artwork: Buffer;
    try {
      artwork = await readFile(path.join(directory, file));
    } catch {
      throw new CertificateTemplateNotReadyError();
    }
    jpegDimensions(artwork);
  }
}
