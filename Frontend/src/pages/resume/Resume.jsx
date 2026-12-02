import { useState, useEffect, useRef } from "react";
import {
  FileText,
  UploadCloud,
  Sparkles,
  AlertCircle,
  Loader2,
  Briefcase,
  FileCheck,
  RotateCcw,
  History,
  Trash2,
  ArrowRight,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import {
  analyzeResume,
  getLatestResumeAnalysis,
} from "../../services/resumeService";

import ResumeScoreGauge from "./components/ResumeScoreGauge";
import JobAlignmentCard from "./components/JobAlignmentCard";
import ResumeFeedbackBreakdown from "./components/ResumeFeedbackBreakdown";
import ResumeHistoryView from "./components/ResumeHistoryView";

export default function Resume() {
  useAuth();

  // Active View Tab: 'analyzer' | 'history'
  const [activeTab, setActiveTab] = useState("analyzer");

  // Upload & Form state
  const [selectedFile, setSelectedFile] = useState(null);
  const [targetRole, setTargetRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [showJobInputs, setShowJobInputs] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  // Status & Analysis State
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState("");
  const [error, setError] = useState("");
  const [activeReport, setActiveReport] = useState(null);
  const [, setLoadingInitial] = useState(true);

  // Load latest analysis on initial render
  useEffect(() => {
    let isMounted = true;
    const fetchLatest = async () => {
      try {
        const response = await getLatestResumeAnalysis();
        if (isMounted && response.data) {
          setActiveReport(response.data);
        }
      } catch (err) {
        console.warn("No prior resume analysis found:", err.message);
      } finally {
        if (isMounted) setLoadingInitial(false);
      }
    };
    fetchLatest();
    return () => {
      isMounted = false;
    };
  }, []);

  // Handle file selection from local computer
  const handleFile = (file) => {
    if (!file) return;

    setError("");

    // Validate extension & MIME type
    const isPdfExt = file.name.toLowerCase().endsWith(".pdf");
    const isPdfMime = file.type === "application/pdf";

    if (!isPdfExt && !isPdfMime) {
      setError("Only PDF files are supported. Please upload a .pdf document.");
      return;
    }

    // Client-side 5 MB limit
    const MAX_SIZE = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      setError("File exceeds the 5 MB limit. Please select a smaller PDF.");
      return;
    }

    setSelectedFile(file);
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError("Please select a PDF resume to analyze.");
      return;
    }

    let stepTimer1;
    let stepTimer2;

    try {
      setAnalyzing(true);
      setError("");
      setAnalysisStep("Extracting readable text from PDF...");

      // Multi-step progress simulation for friendly user feedback
      stepTimer1 = setTimeout(() => {
        setAnalysisStep("Gemini analyzing skills, structure & impact...");
      }, 1500);

      stepTimer2 = setTimeout(() => {
        setAnalysisStep("Finalizing recommendations & score assessment...");
      }, 3500);

      const response = await analyzeResume({
        file: selectedFile,
        targetRole,
        jobDescription,
      });

      if (!response.data) {
        throw new Error("Analysis failed. No evaluation data returned.");
      }

      setActiveReport(response.data);
      setActiveTab("analyzer");
    } catch (err) {
      console.error("Resume analysis submission error:", err);
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to complete resume analysis. Please ensure your PDF is not an image-only scan and try again."
      );
    } finally {
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      setAnalyzing(false);
      setAnalysisStep("");
    }
  };

  const handleResetForNewUpload = () => {
    setSelectedFile(null);
    setActiveReport(null);
    setError("");
  };

  return (
    <div className="mx-auto max-w-[1200px] space-y-7 pb-12">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
              <FileText className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              AI Resume Analyzer
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Upload your resume in PDF format for instant AI scoring, keyword matching, gap analysis, and tailored recommendations.
          </p>
        </div>

        {/* Tab Switcher & User Badge */}
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab("analyzer")}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                activeTab === "analyzer"
                  ? "bg-white text-indigo-600 shadow-2xs dark:bg-slate-900 dark:text-indigo-400"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Analyzer</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                activeTab === "history"
                  ? "bg-white text-indigo-600 shadow-2xs dark:bg-slate-900 dark:text-indigo-400"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <History className="h-3.5 w-3.5" />
              <span>History</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Tab Content */}
      {activeTab === "history" ? (
        <ResumeHistoryView
          onLoadReport={(report) => {
            setActiveReport(report);
            setActiveTab("analyzer");
          }}
          onSwitchToUpload={() => {
            setActiveReport(null);
            setSelectedFile(null);
            setActiveTab("analyzer");
          }}
        />
      ) : (
        /* Analyzer Tab */
        <div className="space-y-7">
          {/* Active Report Header Bar when viewing evaluated resume */}
          {activeReport && !analyzing && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white font-bold text-xs shadow-xs">
                  PDF
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {activeReport.fileName}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Analyzed on{" "}
                    {new Date(
                      activeReport.analyzedAt || activeReport.createdAt
                    ).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                    {activeReport.targetRole && ` • Target: ${activeReport.targetRole}`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={handleResetForNewUpload}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Upload Another Resume</span>
                </button>
              </div>
            </div>
          )}

          {/* Upload & Setup Section (Shown when no report or user is uploading new file) */}
          {(!activeReport || analyzing) && (
            <div className="space-y-6">
              {/* Dropzone */}
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                className={`relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 sm:p-12 text-center transition-all ${
                  dragActive
                    ? "border-indigo-500 bg-indigo-50/60 dark:border-indigo-400 dark:bg-indigo-950/40"
                    : selectedFile
                    ? "border-emerald-400 bg-emerald-50/20 dark:border-emerald-800 dark:bg-emerald-950/20"
                    : "border-slate-300 bg-white dark:border-slate-800 dark:bg-slate-900 hover:border-indigo-400 dark:hover:border-indigo-500"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) => e.target.files && handleFile(e.target.files[0])}
                  className="hidden"
                />

                {selectedFile ? (
                  <div className="space-y-3">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400 shadow-2xs">
                      <FileCheck className="h-7 w-7" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {selectedFile.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {selectedFile.size < 1024 * 1024
  ? `${(selectedFile.size / 1024).toFixed(1)} KB`
  : `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB`} 
• Ready for AI analysis
                      </p>
                    </div>

                    <div className="flex items-center justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={analyzing}
                        className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                      >
                        Change File
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedFile(null)}
                        disabled={analyzing}
                        className="p-1.5 text-slate-400 hover:text-rose-500 transition cursor-pointer"
                        title="Remove file"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400 shadow-2xs">
                      <UploadCloud className="h-7 w-7" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Drag & drop your resume PDF here
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
                      Must be a valid PDF document with selectable text. Scanned and password-protected files cannot be read.
                    </p>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition cursor-pointer"
                    >
                      <UploadCloud className="h-4 w-4" />
                      <span>Browse PDF from Computer</span>
                    </button>

                    <span className="mt-3 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                      Supported format: PDF only (Maximum file size: 5 MB)
                    </span>
                  </>
                )}
              </div>

              {/* Optional Job Target & Description Collapsible Form */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setShowJobInputs(!showJobInputs)}
                  className="flex w-full items-center justify-between text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                      <Briefcase className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Target Job Description & Alignment (Optional)
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Add a job description to get keyword matching and identified skill gap feedback
                      </p>
                    </div>
                  </div>

                  <div className="rounded-lg p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                    {showJobInputs ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </div>
                </button>

                {showJobInputs && (
                  <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                        Target Job Role
                      </label>
                      <input
                        type="text"
                        value={targetRole}
                        onChange={(e) => setTargetRole(e.target.value)}
                        placeholder="e.g. Frontend Engineer Intern or Full Stack Developer"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors duration-150 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-slate-600 dark:focus:border-indigo-400 dark:focus:bg-slate-800 dark:focus:ring-2 dark:focus:ring-indigo-950/60"
                        disabled={analyzing}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                        Job Description / Requirements
                      </label>
                      <textarea
                        rows={4}
                        value={jobDescription}
                        onChange={(e) => setJobDescription(e.target.value)}
                        placeholder="Paste the requirements or job description here to check how well your resume matches the listed skills and qualifications..."
                        className="w-full resize-y min-h-[110px] rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 outline-none transition-colors duration-150 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-slate-600 dark:focus:border-indigo-400 dark:focus:bg-slate-800 dark:focus:ring-2 dark:focus:ring-indigo-950/60"
                        disabled={analyzing}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Error Banner */}
              {error && (
                <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-400">
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm">
                    <p className="font-bold">Resume Processing Alert</p>
                    <p className="mt-0.5">{error}</p>
                  </div>
                </div>
              )}

              {/* Action Submit Button */}
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={!selectedFile || analyzing}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{analysisStep || "Analyzing resume with Gemini..."}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Analyze Resume with AI</span>
                    <ArrowRight className="h-4 w-4 ml-1" />
                  </>
                )}
              </button>
            </div>
          )}

          {/* Render Full Assessment Dashboard */}
          {activeReport && !analyzing && (
            <div className="space-y-7 animate-in fade-in duration-300">
              {/* 1. Score Gauge & Summary */}
              <ResumeScoreGauge
                score={activeReport.overallScore}
                summary={activeReport.assessmentSummary}
              />

              {/* 2. Job Alignment & Gaps (Rendered when job description/role was evaluated) */}
              {activeReport.jobAlignment && (
                <JobAlignmentCard
                  targetRole={activeReport.targetRole}
                  jobAlignment={activeReport.jobAlignment}
                />
              )}

              {/* 3. Detailed Feedback Breakdown */}
              <ResumeFeedbackBreakdown data={activeReport} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
