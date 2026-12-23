"use client";

import Link from "next/link";
import { useState } from "react";

type ActivityItem = { key: string; title: string; completed: boolean };
type LessonItem = {
  id: string;
  lesson_number: string;
  title: string;
  completed: boolean;
  activities: ActivityItem[];
};
type ModuleItem = {
  id: string;
  module_number: number;
  title: string;
  lessons: LessonItem[];
};
type Props = {
  courseSlug: string;
  modules: ModuleItem[];
  activeLessonId: string;
  activeActivityKey: string;
};

export function LearnerCourseSidebar({ courseSlug, modules, activeLessonId, activeActivityKey }: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const [expandedModules, setExpandedModules] = useState<number[]>(() => modules.map((module) => module.module_number));
  const [expandedLessons, setExpandedLessons] = useState<string[]>(() => modules.flatMap((module) => module.lessons.map((lesson) => lesson.id)));
  const [mobileOpen, setMobileOpen] = useState(false);

  function toggleModule(moduleNumber: number) {
    setExpandedModules((current) => current.includes(moduleNumber)
      ? current.filter((item) => item !== moduleNumber)
      : [...current, moduleNumber]);
  }
  function toggleLesson(lessonId: string) {
    setExpandedLessons((current) => current.includes(lessonId)
      ? current.filter((item) => item !== lessonId)
      : [...current, lessonId]);
  }

  return (
    <>
      <button className="learner-sidebar-mobile-toggle" type="button" aria-expanded={mobileOpen} onClick={() => setMobileOpen((open) => !open)}>
        {mobileOpen ? "Hide course contents" : "Course contents"}
        <span aria-hidden="true">{mobileOpen ? "−" : "+"}</span>
      </button>
      <aside className={`learner-course-sidebar${collapsed ? " is-collapsed" : ""}${mobileOpen ? " is-mobile-open" : ""}`} aria-label="Course contents">
        <div className="learner-sidebar-top">
          <div className="learner-sidebar-heading">
            <span className="eyebrow">YOUR COURSE</span>
            {!collapsed && <strong>Course contents</strong>}
          </div>
          <button className="learner-sidebar-collapse" type="button" aria-label={collapsed ? "Expand course sidebar" : "Collapse course sidebar"} aria-expanded={!collapsed} onClick={() => setCollapsed((value) => !value)}>
            <span aria-hidden="true">{collapsed ? "›" : "‹"}</span>
          </button>
        </div>
        <nav className="learner-sidebar-modules">
          {modules.map((module) => {
            const expanded = expandedModules.includes(module.module_number);
            const moduleActivities = module.lessons.flatMap((lesson) => lesson.activities);
            const moduleCompleted = moduleActivities.length > 0 && moduleActivities.every((activity) => activity.completed);
            return (
              <section className="learner-sidebar-module" key={module.id}>
                <button className="learner-sidebar-module-toggle" type="button" onClick={() => toggleModule(module.module_number)} aria-expanded={expanded} title={`Module ${module.module_number}: ${module.title}`}>
                  <span className="learner-sidebar-module-name">
                    <strong>Module {module.module_number}</strong>
                    {!collapsed && <span>{module.title}</span>}
                  </span>
                  {!collapsed && <span className="learner-sidebar-module-meta">
                    {moduleCompleted && <span className="learner-sidebar-check" aria-label="Module completed">✓</span>}
                    <span aria-hidden="true">{expanded ? "⌄" : "›"}</span>
                  </span>}
                </button>
                {expanded && <div className="learner-sidebar-lessons">
                  {module.lessons.map((lesson) => {
                    const lessonExpanded = expandedLessons.includes(lesson.id);
                    const lessonActive = lesson.id === activeLessonId;
                    return (
                      <section className="learner-sidebar-lesson-group" key={lesson.id}>
                        <button className={`learner-sidebar-lesson-heading${lessonActive ? " is-active" : ""}`} type="button" onClick={() => toggleLesson(lesson.id)} aria-expanded={lessonExpanded} title={lesson.title}>
                          <span className="learner-sidebar-lesson-name">
                            <span className="learner-sidebar-lesson-number">{lesson.lesson_number}</span>
                            <span className="learner-sidebar-lesson-text">{lesson.title}</span>
                          </span>
                          <span className="learner-sidebar-lesson-status">
                            {lesson.completed && <span className="learner-sidebar-check" aria-label="Lesson completed">✓</span>}
                            <span aria-hidden="true">{lessonExpanded ? "⌄" : "›"}</span>
                          </span>
                        </button>
                        {lessonExpanded && <div className="learner-sidebar-activities">
                          {lesson.activities.map((activity) => {
                            const active = lessonActive && activity.key === activeActivityKey;
                            return (
                              <Link
                                className={`learner-sidebar-activity${active ? " is-active" : ""}`}
                                href={`/learn/${courseSlug}/${lesson.id}?activity=${activity.key}`}
                                key={activity.key}
                                aria-current={active ? "page" : undefined}
                                title={activity.title}
                                onClick={() => setMobileOpen(false)}
                              >
                                <span className="learner-sidebar-activity-title">{activity.title}</span>
                                <span className="learner-sidebar-activity-status">
                                  {activity.completed && <span className="learner-sidebar-check" aria-label="Completed">✓</span>}
                                </span>
                              </Link>
                            );
                          })}
                        </div>}
                      </section>
                    );
                  })}
                </div>}
              </section>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
