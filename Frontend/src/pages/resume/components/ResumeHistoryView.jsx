import { useState, useEffect, useCallback } from "react";
import {
  History,
  Trash2,
  Eye,
  TrendingUp,
  FileText,
  Calendar,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import {
  getResumeHistory,
  deleteResumeAnalysis,
} from "../../../services/resumeService";

export default function ResumeHistoryView({ onLoadReport, onSwitchToUpload }) {
  const [historyList, setHistoryList] = useState([]);
  const [summary, setSummary] = useState({
    totalAnalyses: 0,
    latestScore: null,
    averageScore: 0,
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const fetchHistory = useCallback(async (targetPage = 1) => {
    try {
      setLoading(true);
      setError("");
      const response = await getResumeHistory({ page: targetPage, limit: 6 });
      setHistoryList(response.data || []);
      setSummary(
        response.summary || {
          totalAnalyses: 0,
          latestScore: null,
          averageScore: 0,
        }
      );
      setPage(response.page || 1);
      setTotalPages(response.totalPages || 1);
    } catch (err) {
      console.error("Fetch resume history error:", err);
      setError(
        err.response?.data?.message ||
          "Unable to load resume analysis history right now."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory(page);
  }, [fetchHistory, page]);

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this analysis report?")) {
      return;
    }

    try {
      setDeletingId(id);
      setError("");
      await deleteResumeAnalysis(id);
      const nextPage = historyList.length === 1 && page > 1 ? page - 1 : page;
      if (nextPage !== page) {
        setPage(nextPage);
      } else {
        await fetchHistory(page);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete analysis record.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Total Resumes Analyzed
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
              {summary.totalAnalyses}
            </span>
            <span className="text-xs text-slate-400">
              {summary.totalAnalyses === 1 ? "evaluation" : "evaluations"}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Latest Score
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
              {summary.latestScore !== null ? `${summary.latestScore}` : "--"}
            </span>
            <span className="text-xs text-slate-400">/ 100</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Average Score
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-teal-600 dark:text-teal-400">
              {summary.averageScore ? `${summary.averageScore}` : "--"}
            </span>
            <span className="text-xs text-slate-400">/ 100</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-400">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* History List or Skeleton */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 animate-pulse space-y-3"
            >
              <div className="h-5 w-2/3 rounded-lg bg-slate-200 dark:bg-slate-700" />
              <div className="h-4 w-1/3 rounded-lg bg-slate-100 dark:bg-slate-800" />
              <div className="h-10 w-full rounded-lg bg-slate-100 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      ) : historyList.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-12 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
            <History className="h-7 w-7" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              No Previous Analyses Found
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              You haven't analyzed any resumes yet. Upload your first PDF to generate score breakdowns and actionable recommendations.
            </p>
          </div>
          <button
            type="button"
            onClick={onSwitchToUpload}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            <span>Analyze a Resume Now</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {historyList.map((record) => {
            const formattedDate = new Date(
              record.analyzedAt || record.createdAt
            ).toLocaleDateString(undefined, {
              year: "numeric",
              month: "short",
              day: "numeric",
            });

            return (
              <div
                key={record._id}
                onClick={() => onLoadReport(record)}
                className="group relative flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:border-indigo-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-600 cursor-pointer"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 font-bold text-xs dark:bg-indigo-950 dark:text-indigo-400">
                        PDF
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate max-w-[200px] sm:max-w-[240px]">
                          {record.fileName}
                        </h4>
                        <div className="flex items-center gap-2 text-[11px] text-slate-400">
                          <Calendar className="h-3 w-3" />
                          <span>{formattedDate}</span>
                          {record.targetRole && (
                            <>
                              <span>•</span>
                              <span className="text-indigo-600 dark:text-indigo-400 font-medium truncate max-w-[120px]">
                                {record.targetRole}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 px-2.5 py-1 text-right dark:border-indigo-950 dark:bg-indigo-950/40">
                        <span className="text-sm font-extrabold text-indigo-700 dark:text-indigo-300">
                          {record.overallScore}
                        </span>
                        <span className="text-[10px] text-indigo-400">/100</span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => handleDelete(record._id, e)}
                        disabled={deletingId === record._id}
                        className="p-1.5 text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 transition cursor-pointer"
                        title="Delete report"
                      >
                        {deletingId === record._id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400 line-clamp-2">
                    {record.assessmentSummary}
                  </p>

                  {record.jobAlignment?.matchPercentage !== undefined &&
                    record.jobAlignment?.matchPercentage !== null && (
                      <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                        <TrendingUp className="h-3 w-3" />
                        <span>
                          {record.jobAlignment.matchPercentage}% Job Alignment
                        </span>
                      </div>
                    )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  <span className="flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" />
                    <span>View Full Breakdown</span>
                  </span>
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity">
                    →
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Page {page} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1 || loading}
              className="flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages || loading}
              className="flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
