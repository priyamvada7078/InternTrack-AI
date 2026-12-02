import {
  Code,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  FileCode,
  Layers,
  HelpCircle,
} from "lucide-react";

export default function ResumeFeedbackBreakdown({ data }) {
  if (!data) return null;

  const {
    technicalSkills = [],
    strengths = [],
    weaknesses = [],
    missingSkills = [],
    experienceFeedback = [],
    formattingFeedback = [],
    actionableRecommendations = [],
  } = data;

  return (
    <div className="space-y-6">
      {/* 1. Technical Skills Identified */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
            <Code className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Technical Skills Identified
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Verified skills detected in your resume text
            </p>
          </div>
        </div>

        {technicalSkills.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {technicalSkills.map((skill, index) => (
              <span
                key={index}
                className="inline-flex items-center rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200"
              >
                {skill}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 dark:text-slate-500 italic">
            No clear technical skills could be indexed from this document.
          </p>
        )}
      </div>

      {/* 2. Strengths & Weaknesses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Strengths */}
        <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs dark:border-emerald-950/60 dark:bg-slate-900">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Key Strengths
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Aspects that stood out positively
              </p>
            </div>
          </div>

          <ul className="space-y-3">
            {strengths.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Weaknesses */}
        <div className="rounded-2xl border border-amber-100 bg-white p-6 shadow-xs dark:border-amber-950/60 dark:bg-slate-900">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Areas for Improvement
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Weak points or missed opportunities
              </p>
            </div>
          </div>

          <ul className="space-y-3">
            {weaknesses.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 3. Missing Skills & Project Feedback Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Missing or Underrepresented Skills */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950 dark:text-rose-400">
              <HelpCircle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Missing or Underrepresented Skills
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Valuable technical proficiencies to consider adding
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {missingSkills.map((skill, idx) => (
              <span
                key={idx}
                className="inline-flex items-center rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
              >
                + {skill}
              </span>
            ))}
          </div>
        </div>

        {/* Project & Experience Feedback */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950 dark:text-teal-400">
              <FileCode className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Projects & Experience Critique
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Action-driven impact & metrics recommendations
              </p>
            </div>
          </div>

          <ul className="space-y-3">
            {experienceFeedback.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 4. Formatting and Content Suggestions */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950 dark:text-violet-400">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Formatting & Readability Suggestions
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Structural advice to make your resume skim-friendly for recruiters
            </p>
          </div>
        </div>

        <ul className="space-y-3">
          {formattingFeedback.map((item, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300"
            >
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* 5. Actionable Next Steps (Recommendations) */}
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50/60 via-slate-50 to-teal-50/50 p-6 shadow-xs dark:border-indigo-900/60 dark:from-indigo-950/20 dark:via-slate-900 dark:to-teal-950/20">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
            <Lightbulb className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Prioritized Action Steps
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Recommended edits to implement before sending out your next batch of applications
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {actionableRecommendations.map((step, idx) => (
            <div
              key={idx}
              className="flex items-start gap-3 rounded-xl border border-indigo-100 bg-white/80 p-4 shadow-2xs dark:border-indigo-900/40 dark:bg-slate-800/80"
            >
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                {idx + 1}
              </div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                {step}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
