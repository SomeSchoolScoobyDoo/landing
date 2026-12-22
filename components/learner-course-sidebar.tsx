"use client";

import Link from "next/link";
import { useState } from "react";

type LessonItem = {
  id: string;
  lesson_number: string;
  title: string;
  completed: boolean;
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
  completedLessonCount: number;
  totalLessonCount: number;
};

export function LearnerCourseSidebar({
  courseSlug,
  modules,
  activeLessonId,
  completedLessonCount,
  totalLessonCount,
}: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const [expandedModules, setExpandedModules] = useState<number[]>(() =>
    modules.map((module) => module.module_number),
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const percentage = totalLessonCount
    ? Math.round((completedLessonCount / totalLessonCount) * 100)
    : 0;

  function toggleModule(moduleNumber: number) {
    setExpandedModules((current) =>
      current.includes(moduleNumber)
        ? current.filter((item) => item !== moduleNumber)
        : [...current, moduleNumber],
    );
  }

  return (
    <>
      <button
        className="learner-sidebar-mobile-toggle"
        type="button"
        aria-expanded={mobileOpen}
        onClick={() => setMobileOpen((open) => !open)}
      >
        {mobileOpen ? "Hide course contents" : "Course contents"}
        <span aria-hidden="true">{mobileOpen ? "−" : "+"}</span>
      </button>
      <aside
        className={`learner-course-sidebar${collapsed ? " is-collapsed" : ""}${mobileOpen ? " is-mobile-open" : ""}`}
        aria-label="Course contents"
      >
        <div className="learner-sidebar-top">
          <div className="learner-sidebar-heading">
            <span className="eyebrow">YOUR COURSE</span>
            {!collapsed && <strong>Course contents</strong>}
          </div>
          <button
            className="learner-sidebar-collapse"
            type="button"
            aria-label={collapsed ? "Expand course sidebar" : "Collapse course sidebar"}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed((value) => !value)}
          >
            <span aria-hidden="true">{collapsed ? "›" : "‹"}</span>
          </button>
        </div>

        {!collapsed && (
          <div className="learner-sidebar-progress" aria-label={`Course progress: ${percentage}%`}>
            <div className="learner-sidebar-progress-copy">
              <span>Course progress</span>
              <strong>{percentage}%</strong>
            </div>
            <div
              className="learner-sidebar-progress-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percentage}
            >
              <span style={{ width: `${percentage}%` }} />
            </div>
            <small>{completedLessonCount} of {totalLessonCount} lessons completed</small>
          </div>
        )}

        <nav className="learner-sidebar-modules">
          {modules.map((module) => {
            const expanded = expandedModules.includes(module.module_number);
            const moduleCompleted = module.lessons.length > 0 &&
              module.lessons.every((lesson) => lesson.completed);

            return (
              <section className="learner-sidebar-module" key={module.id}>
                <button
                  className="learner-sidebar-module-toggle"
                  type="button"
                  onClick={() => toggleModule(module.module_number)}
                  aria-expanded={expanded}
                  title={`Module ${module.module_number}: ${module.title}`}
                >
                  <span className="learner-sidebar-module-name">
                    <strong>Module {module.module_number}</strong>
                    {!collapsed && <span>{module.title}</span>}
                  </span>
                  {!collapsed && (
                    <span className="learner-sidebar-module-meta">
                      {moduleCompleted ? <span className="learner-sidebar-check" aria-label="Module completed">✓</span> : null}
                      <span aria-hidden="true">{expanded ? "⌄" : "›"}</span>
                    </span>
                  )}
                </button>

                {expanded && (
                  <div className="learner-sidebar-lessons">
                    {module.lessons.map((lesson) => {
                      const active = lesson.id === activeLessonId;
                      return (
                        <Link
                          className={`learner-sidebar-lesson${active ? " is-active" : ""}`}
                          href={`/learn/${courseSlug}/${lesson.id}`}
                          key={lesson.id}
                          aria-current={active ? "page" : undefined}
                          title={lesson.title}
                          onClick={() => setMobileOpen(false)}
                        >
                          <span className="learner-sidebar-lesson-title">
                            <span className="learner-sidebar-lesson-number">{lesson.lesson_number}</span>
                            <span className="learner-sidebar-lesson-text">{lesson.title}</span>
                          </span>
                          <span className="learner-sidebar-lesson-status">
                            {lesson.completed ? <span className="learner-sidebar-check" aria-label="Completed">✓</span> : null}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
