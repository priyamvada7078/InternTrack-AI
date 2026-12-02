import { useState, useEffect, useCallback } from "react";
import internshipService from "../../../services/internshipService";
import { getCompanyName, normalizeStatus, pluralize } from "../../../utils/formatters";

function timeAgo(dateString) {
  if (!dateString) return "Recently";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "Recently";
  const now = new Date();
  const diffInMs = Math.max(0, now - date);
  const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
  const diffInHours = Math.floor(diffInMinutes / 60);
  const diffInDays = Math.floor(diffInHours / 24);

  if (diffInMinutes < 1) return "Just now";
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  if (diffInHours < 24) return `${diffInHours}h ago`;
  if (diffInDays === 1) return "Yesterday";
  if (diffInDays < 30) return `${diffInDays} days ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function buildMomentumMessaging({
  totalCount,
  oaCount,
  interviewCount,
  offerCount,
  acceptedCount,
  momentumScore,
}) {
  if (totalCount === 0) {
    return {
      statusText: "Ready to start your journey.",
      aiExplanation:
        "Add your first internship application to start tracking your pipeline and momentum.",
    };
  }

  const summaryParts = [
    pluralize(totalCount, "application"),
    pluralize(interviewCount, "active interview"),
    pluralize(offerCount, "pending offer"),
  ];
  if (acceptedCount > 0) {
    summaryParts.push(`${acceptedCount} accepted`);
  }

  if (totalCount < 3) {
    return {
      statusText: "Early stage — add more applications.",
      aiExplanation: `You have logged ${summaryParts.join(", ")}. Add at least 3 applications before drawing conversion conclusions.`,
    };
  }

  let statusText = "Building momentum — focus on responses.";
  if (momentumScore >= 80) {
    statusText = "Exceptional momentum!";
  } else if (momentumScore >= 60) {
    statusText = "Strong momentum.";
  } else if (momentumScore >= 40) {
    statusText = "Steady progress.";
  }

  const responses = oaCount + interviewCount + offerCount + acceptedCount;
  let aiExplanation = `Across ${pluralize(totalCount, "application")}, you have ${pluralize(responses, "response")} (${pluralize(oaCount, "OA")}, ${pluralize(interviewCount, "interview")}, ${pluralize(offerCount, "offer")}${acceptedCount > 0 ? `, ${acceptedCount} accepted` : ""}).`;

  if (responses === 0) {
    aiExplanation += " Keep refining your resume and targeting roles matching your skills.";
  } else if (acceptedCount > 0 || offerCount > 0) {
    aiExplanation += " Review pending offers carefully and stay prepared for remaining rounds.";
  } else if (interviewCount > 0) {
    aiExplanation += " Focus on technical interview prep for your active interview stages.";
  }

  return { statusText, aiExplanation };
}

export default function useDashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await internshipService.getDashboardStats();
      if (result?.success && result?.data) {
        setStats(result.data);
      } else {
        throw new Error(result?.message || "Invalid dashboard response.");
      }
    } catch (err) {
      setStats(null);
      setError(err?.message || "Failed to load dashboard statistics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const totalCount = stats?.total ?? 0;
  const appliedCount = stats?.applied ?? 0;
  const oaCount = stats?.oa ?? 0;
  const interviewCount = stats?.interview ?? 0;
  const offerCount = stats?.offer ?? 0;
  const acceptedCount = stats?.accepted ?? 0;
  const addedThisWeek = stats?.addedThisWeek ?? 0;
  const momentumScore = totalCount === 0 ? 0 : stats?.momentumScore ?? 0;
  const responseRate =
    stats?.responseRate ??
    (totalCount > 0
      ? `${Math.round(((oaCount + interviewCount + offerCount + acceptedCount) / totalCount) * 100)}%`
      : "0%");

  const { statusText, aiExplanation } = buildMomentumMessaging({
    totalCount,
    oaCount,
    interviewCount,
    offerCount,
    acceptedCount,
    momentumScore,
  });

  const momentumData = {
    score: momentumScore,
    maxScore: 100,
    statusText,
    aiExplanation,
    metrics: {
      applications: totalCount,
      responseRate,
      interviews: interviewCount,
      offers: offerCount,
    },
    weeklyGrowth:
      totalCount === 0
        ? "0 this week"
        : `+${addedThisWeek} this week`,
  };

  // Dynamic Pipeline Stages (all active/outcome pipeline stages)
  const journeyStages = [
    { key: "Applied", label: "Applied", count: appliedCount, color: "indigo" },
    { key: "OA", label: "Online Assessment", count: oaCount, color: "amber" },
    { key: "Interview", label: "Interview", count: interviewCount, color: "purple" },
    { key: "Offer", label: "Offer", count: offerCount, color: "emerald" },
    { key: "Accepted", label: "Accepted", count: acceptedCount, color: "teal" },
  ];

  // Dynamic Recent Movements (from actual database records only)
  const recentMovement =
    Array.isArray(stats?.recentMovements) && stats.recentMovements.length > 0
      ? stats.recentMovements.map((item, idx) => {
          const companyName = getCompanyName(item.company);
          const roleName = item.role || item.title || "Internship";
          const initial = companyName.charAt(0).toUpperCase();
          const tints = [
            "bg-indigo-600",
            "bg-slate-900",
            "bg-teal-600",
            "bg-purple-600",
            "bg-amber-600",
          ];
          return {
            id: item._id || idx,
            company: companyName,
            role: roleName,
            status: normalizeStatus(item.status),
            dateAgo: timeAgo(item.lastActivityAt || item.appliedDate || item.createdAt),
            initial,
            bgTint: tints[idx % tints.length],
          };
        })
      : [];

  const journeyData = {
    stages: journeyStages,
    recentMovement,
  };

  // Dynamic Recent Activity Timeline (from actual database records only)
  const activityList =
    Array.isArray(stats?.recentMovements) && stats.recentMovements.length > 0
      ? stats.recentMovements.map((item, idx) => {
          const companyName = getCompanyName(item.company);
          const roleName = item.role || item.title || "Role";
          const status = normalizeStatus(item.status);
          let actionText = `Applied to ${companyName} for ${roleName}`;
          if (status === "Accepted") {
            actionText = `Accepted offer from ${companyName} (${roleName})`;
          } else if (status === "Offer") {
            actionText = `Received offer from ${companyName} (${roleName})`;
          } else if (status === "Interview") {
            actionText = `Interview stage for ${companyName} (${roleName})`;
          } else if (status === "OA") {
            actionText = `Online Assessment for ${companyName} (${roleName})`;
          } else if (status === "Rejected") {
            actionText = `Application to ${companyName} (${roleName}) marked as Rejected`;
          }

          return {
            id: item._id || idx,
            text: actionText,
            time: timeAgo(item.lastActivityAt || item.appliedDate || item.createdAt),
            status,
          };
        })
      : [];

  return {
    loading,
    error,
    stats,
    momentumData,
    journeyData,
    activityList,
    refetch: fetchStats,
  };
}
