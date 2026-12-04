import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const directory = path.join(process.cwd(), "content", "courses");
const files = (await readdir(directory)).filter((file) => file.endsWith(".json")).sort();
const videos = [];
const invalid = [];

for (const file of files) {
  const course = JSON.parse(await readFile(path.join(directory, file), "utf8"));
  for (const courseModule of course.modules ?? []) {
    for (const lesson of courseModule.lessons ?? []) {
      if (!lesson.youtube_url) continue;
      let url;
      try {
        url = new URL(lesson.youtube_url);
      } catch {
        invalid.push({ file, lesson: lesson.lesson_title, url: lesson.youtube_url, reason: "invalid URL" });
        continue;
      }
      const host = url.hostname.replace(/^www\./, "");
      if (host !== "youtube.com" && host !== "youtu.be" && host !== "youtube-nocookie.com") {
        invalid.push({ file, lesson: lesson.lesson_title, url: lesson.youtube_url, reason: "not a YouTube URL" });
      }
      videos.push({
        course: course.title,
        file,
        lesson: lesson.lesson_title,
        url: lesson.youtube_url,
        declaredLanguage: lesson.video_language ?? lesson.youtube_language ?? null,
      });
    }
  }
}

console.log(JSON.stringify({ courseFiles: files.length, videoCount: videos.length, invalid, videos }, null, 2));
if (invalid.length) process.exitCode = 1;
