import { Sparkles, Info, Award } from "lucide-react";

export default function ResumeScoreGauge({ score, summary }) {
  const normalizedScore = Math.min(100, Math.max(0, Math.round(score || 0)));

  const getScoreTier = (val) => {
    if (val >= 85) {
      return {
        label: "Highly Competitive",
        color: "text-emerald-600 dark:text-emerald-400",
        bg: "bg-emerald-50 dark:bg-emerald-950/50",
        border: "border-emerald-200 dark:border-emerald-800",
        barGradient: "from-teal-500 to-emerald-500",
      };
    }
    if (val >= 70) {
      return {
        label: "Strong Foundation",
        color: "text-indigo-600 dark:text-indigo-400",
        bg: "bg-indigo-50 dark:bg-indigo-950/50",
        border: "border-indigo-200 dark:border-indigo-800",
        barGradient: "from-indigo-500 to-teal-500",
      };
    }
    if (val >= 50) {
      return {
        label: "Needs Improvement",
        color: "text-amber-600 dark:text-amber-400",
        bg: "bg-amber-50 dark:bg-amber-950/50",
        border: "border-amber-200 dark:border-amber-800",
        barGradient: "from-amber-500 to-orange-500",
      };
    }
    return {
      label: "Needs Significant Polish",
      color: "text-rose-600 dark:text-rose-400",
      bg: "bg-rose-50 dark:bg-rose-950/50",
      border: "border-rose-200 dark:border-rose-800",
      barGradient: "from-rose-500 to-red-600",
    };
  };

  const tier = getScoreTier(normalizedScore);

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400 shadow-2xs">
            <Award className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              AI Resume Assessment Score
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Evaluated based on technical depth, impact quantification, and industry readiness
            </p>
          </div>
        </div>

        <div className="flex items-baseline gap-1.5 self-start sm:self-auto">
          <span className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {normalizedScore}
          </span>
          <span className="text-sm font-semibold text-slate-400 dark:text-slate-500">
            / 100
          </span>
          <span
            className={`ml-3 rounded-full border px-3 py-1 text-xs font-bold ${tier.bg} ${tier.color} ${tier.border}`}
          >
            {tier.label}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${tier.barGradient} transition-all duration-1000 ease-out`}
            style={{ width: `${normalizedScore}%` }}
          />
        </div>
        <div className="flex justify-between text-[11px] font-medium text-slate-400 dark:text-slate-500">
          <span>0 (Draft)</span>
          <span>50 (Developing)</span>
          <span>75 (Competitive)</span>
          <span>100 (Exceptional)</span>
        </div>
      </div>

      {/* Assessment Executive Summary */}
      {summary && (
        <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 mb-1.5">
            <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Executive Evaluation Summary
            </h3>
          </div>
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {summary}
          </p>
        </div>
      )}

      {/* Non-official ATS Disclaimer */}
      <div className="flex items-start gap-2 rounded-xl border border-slate-200/60 bg-slate-50/50 p-3 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-800/30 dark:text-slate-400">
        <Info className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" />
        <p>
          <strong>Notice:</strong> This is an <strong>AI-generated resume assessment</strong> created to help candidates polish their application materials. It is not an official proprietary ATS score and does not guarantee employer hiring decisions.
        </p>
      </div>
    </div>
  );
}
