import { Target, CheckCircle2, AlertCircle, Percent } from "lucide-react";

export default function JobAlignmentCard({ targetRole, jobAlignment }) {
  if (!jobAlignment) return null;

  const match = Math.min(
    100,
    Math.max(0, Math.round(jobAlignment.matchPercentage || 0))
  );

  return (
    <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-white via-indigo-50/20 to-teal-50/30 p-6 shadow-xs dark:border-indigo-900/60 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950/20 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-indigo-100/80 dark:border-indigo-900/40 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            <Target className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Target Job Alignment & Skill Gap Analysis
            </h3>
            {targetRole && (
              <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                Targeted Role: <span className="font-semibold">{targetRole}</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center gap-1.5 rounded-full bg-indigo-600 px-3.5 py-1 text-xs font-bold text-white shadow-xs">
            <Percent className="h-3.5 w-3.5" />
            <span>{match}% Alignment Match</span>
          </div>
        </div>
      </div>

      {/* Alignment Summary */}
      {jobAlignment.alignmentSummary && (
        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {jobAlignment.alignmentSummary}
        </p>
      )}

      {/* Matched Keywords vs Missing Keywords Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
        {/* Matched Requirements */}
        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="flex items-center gap-2 mb-3 text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>Matched Qualifications ({jobAlignment.matchedKeywords?.length || 0})</span>
          </div>
          {jobAlignment.matchedKeywords && jobAlignment.matchedKeywords.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {jobAlignment.matchedKeywords.map((kw, idx) => (
                <span
                  key={idx}
                  className="rounded-lg bg-emerald-100/80 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200"
                >
                  {kw}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400 italic">
              No direct keyword matches explicitly identified in description.
            </p>
          )}
        </div>

        {/* Missing / Gap Requirements */}
        <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-4 dark:border-rose-900/60 dark:bg-rose-950/30">
          <div className="flex items-center gap-2 mb-3 text-xs font-bold uppercase tracking-wider text-rose-800 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            <span>Identified Skill Gaps ({jobAlignment.missingKeywords?.length || 0})</span>
          </div>
          {jobAlignment.missingKeywords && jobAlignment.missingKeywords.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {jobAlignment.missingKeywords.map((kw, idx) => (
                <span
                  key={idx}
                  className="rounded-lg bg-rose-100/80 px-2.5 py-1 text-xs font-semibold text-rose-800 dark:bg-rose-900/60 dark:text-rose-200"
                >
                  {kw}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400 italic">
              No significant keyword gaps identified.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
