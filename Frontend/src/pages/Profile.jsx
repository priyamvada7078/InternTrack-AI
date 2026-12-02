import { useEffect, useState, useMemo, useCallback } from "react";
import {
  Mail,
  Briefcase,
  Sparkles,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  Pencil,
  Save,
  X,
  Plus,
  GraduationCap,
  MapPin,
  Globe,
  Code2,
  AlertCircle,
  Loader2,
  ExternalLink,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import authService from "../services/authService";
import internshipService from "../services/internshipService";
import LoadingSpinner from "../components/common/LoadingSpinner";
import { formatDisplayDate } from "../utils/formatters";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function toFormState(profile) {
  return {
    name: profile?.name || "",
    headline: profile?.headline || "",
    education: profile?.education || "",
    college: profile?.college || "",
    graduationYear: profile?.graduationYear || "",
    skills: Array.isArray(profile?.skills) ? profile.skills : [],
    preferredRoles: Array.isArray(profile?.preferredRoles)
      ? profile.preferredRoles
      : [],
    preferredLocation: profile?.preferredLocation || "",
    linkedinUrl: profile?.linkedinUrl || "",
    githubUrl: profile?.githubUrl || "",
  };
}

const Profile = () => {
  const { user, setUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState(() => toFormState(user));
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [applications, setApplications] = useState([]);
  const [loadingApps, setLoadingApps] = useState(true);

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [skillInput, setSkillInput] = useState("");
  const [roleInput, setRoleInput] = useState("");

  const loadProfileData = useCallback(async () => {
    setLoadingProfile(true);
    try {
      const res = await authService.getProfile();
      const loaded = res?.data || null;
      if (loaded) {
        setProfile(loaded);
        setFormData(toFormState(loaded));
      }
    } catch (err) {
      setFeedback({
        type: "error",
        message: err?.message || "Failed to load profile information.",
      });
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  useEffect(() => {
    loadProfileData();
  }, [loadProfileData]);

  useEffect(() => {
    let active = true;
    const loadApps = async () => {
      try {
        const res = await internshipService.getAllInternships(1, "", "", "", 100);
        if (active && Array.isArray(res?.data)) {
          setApplications(res.data);
        }
      } catch {
        // Ignore silent fetch error on profile stats
      } finally {
        if (active) setLoadingApps(false);
      }
    };
    loadApps();
    return () => {
      active = false;
    };
  }, []);

  const isDirty = useMemo(() => {
    if (!isEditing || !profile) return false;
    return JSON.stringify(formData) !== JSON.stringify(toFormState(profile));
  }, [isEditing, profile, formData]);

  // Warn before leaving page with unsaved changes
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const appliedRoles = useMemo(() => {
    const roleCounts = new Map();
    for (const app of applications) {
      const role = (app.role || app.title || "").trim();
      if (!role) continue;
      roleCounts.set(role, (roleCounts.get(role) || 0) + 1);
    }
    return Array.from(roleCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([role]) => role);
  }, [applications]);

  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (feedback.message) setFeedback({ type: "", message: "" });
  };

  const handleAddTag = (field, value, setInput) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    setFormData((prev) => {
      const exists = prev[field].some(
        (item) => item.toLowerCase() === trimmed.toLowerCase()
      );
      if (exists) return prev;
      return { ...prev, [field]: [...prev[field], trimmed] };
    });
    setInput("");
  };

  const handleRemoveTag = (field, itemToRemove) => {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].filter((item) => item !== itemToRemove),
    }));
  };

  const handleStartEdit = () => {
    setFormData(toFormState(profile));
    setSkillInput("");
    setRoleInput("");
    setFeedback({ type: "", message: "" });
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    if (
      isDirty &&
      !window.confirm("You have unsaved changes. Discard them?")
    ) {
      return;
    }
    setFormData(toFormState(profile));
    setSkillInput("");
    setRoleInput("");
    setIsEditing(false);
    setFeedback({ type: "", message: "" });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFeedback({ type: "error", message: "Full name is required." });
      return;
    }

    setSaving(true);
    setFeedback({ type: "", message: "" });
    try {
      const res = await authService.updateProfile(formData);
      const updated = res?.data;
      if (updated) {
        setProfile(updated);
        setFormData(toFormState(updated));
        setUser((prev) =>
          prev
            ? { ...prev, name: updated.name }
            : { id: updated._id, name: updated.name, email: updated.email, role: updated.role }
        );
      }
      setIsEditing(false);
      setFeedback({
        type: "success",
        message: "Profile updated and saved successfully.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err?.message || "Failed to save profile changes.",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loadingProfile) {
    return <LoadingSpinner label="Loading your profile..." />;
  }

  const activeProfile = profile || user || {};
  const displayName = activeProfile.name || "Student User";
  const displayEmail = activeProfile.email || "";
  const initials = getInitials(displayName);
  const memberSince = activeProfile.createdAt
    ? formatDisplayDate(activeProfile.createdAt, "")
    : "";

  return (
    <div className="mx-auto max-w-[1200px] space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Profile & Preferences
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage your career profile, skills, and personalized application preferences.
          </p>
        </div>

        {!isEditing && (
          <button
            type="button"
            onClick={handleStartEdit}
            className="inline-flex items-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors cursor-pointer sm:self-auto"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit Profile</span>
          </button>
        )}
      </div>

      {/* Feedback Banner */}
      {feedback.message && (
        <div
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300"
              : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column — Account Summary */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-6 h-fit">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-teal-400 text-2xl font-bold text-white shadow-md">
              {initials}
            </div>
            <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
              {displayName}
            </h2>
            {activeProfile.headline ? (
              <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                {activeProfile.headline}
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-400 dark:text-slate-500 italic">
                No headline added yet
              </p>
            )}
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/80 px-3 py-1 rounded-full mt-2 capitalize">
              {activeProfile.role === "admin" ? "Administrator" : "Active Candidate"}
            </p>
          </div>

          <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-4 text-sm">
            {displayEmail && (
              <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
                <Mail className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
                <span className="truncate">{displayEmail}</span>
              </div>
            )}
            {memberSince && (
              <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
                <Calendar className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
                <span>Joined {memberSince}</span>
              </div>
            )}
            <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
              <Briefcase className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
              <span>
                {loadingApps
                  ? "Loading tracked applications..."
                  : `${applications.length} tracked ${applications.length === 1 ? "application" : "applications"}`}
              </span>
            </div>
            {activeProfile.preferredLocation && (
              <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
                <MapPin className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
                <span className="truncate">{activeProfile.preferredLocation}</span>
              </div>
            )}
            <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" />
              <span>Authenticated JWT Session</span>
            </div>
          </div>

          {(activeProfile.linkedinUrl || activeProfile.githubUrl) && (
            <div className="flex flex-wrap gap-2 border-t border-slate-100 dark:border-slate-800 pt-4">
              {activeProfile.linkedinUrl && (
                <a
                  href={activeProfile.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <Globe className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                  <span>LinkedIn</span>
                  <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
              )}
              {activeProfile.githubUrl && (
                <a
                  href={activeProfile.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <Code2 className="h-3.5 w-3.5" />
                  <span>GitHub</span>
                  <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
              )}
            </div>
          )}
        </div>

        {/* Right Column — Editable Profile & Career Alignment */}
        <div className="lg:col-span-2 space-y-6">
          {isEditing ? (
            <form
              onSubmit={handleSave}
              className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-5"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Edit Profile Details
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Cancel</span>
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer disabled:opacity-50"
                  >
                    {saving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    <span>{saving ? "Saving..." : "Save Changes"}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => handleFieldChange("name", e.target.value)}
                    placeholder="Your full name"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    Professional Headline
                  </label>
                  <input
                    type="text"
                    value={formData.headline}
                    onChange={(e) => handleFieldChange("headline", e.target.value)}
                    placeholder="e.g., B.Tech CSE Student | Full-Stack Developer"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    Education / Degree
                  </label>
                  <input
                    type="text"
                    value={formData.education}
                    onChange={(e) => handleFieldChange("education", e.target.value)}
                    placeholder="e.g., B.Tech in Computer Science"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    College or University
                  </label>
                  <input
                    type="text"
                    value={formData.college}
                    onChange={(e) => handleFieldChange("college", e.target.value)}
                    placeholder="e.g., IIT Delhi"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    Graduation Year
                  </label>
                  <input
                    type="text"
                    value={formData.graduationYear}
                    onChange={(e) =>
                      handleFieldChange("graduationYear", e.target.value)
                    }
                    placeholder="e.g., 2028"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    Preferred Work Location
                  </label>
                  <input
                    type="text"
                    value={formData.preferredLocation}
                    onChange={(e) =>
                      handleFieldChange("preferredLocation", e.target.value)
                    }
                    placeholder="e.g., Remote, Bengaluru, Hybrid"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    LinkedIn Profile URL
                  </label>
                  <input
                    type="url"
                    value={formData.linkedinUrl}
                    onChange={(e) =>
                      handleFieldChange("linkedinUrl", e.target.value)
                    }
                    placeholder="https://linkedin.com/in/username"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    GitHub Profile URL
                  </label>
                  <input
                    type="url"
                    value={formData.githubUrl}
                    onChange={(e) => handleFieldChange("githubUrl", e.target.value)}
                    placeholder="https://github.com/username"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Technical Skills Tag Input */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Technical Skills
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddTag("skills", skillInput, setSkillInput);
                      }
                    }}
                    placeholder="Add a skill (e.g., React, Node.js) and press Enter"
                    className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddTag("skills", skillInput, setSkillInput)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                </div>
                {formData.skills.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {formData.skills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/80 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800"
                      >
                        {skill}
                        <button
                          type="button"
                          onClick={() => handleRemoveTag("skills", skill)}
                          className="hover:text-rose-500 cursor-pointer"
                          aria-label={`Remove ${skill}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Preferred Job Roles Tag Input */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Preferred Job Roles
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={roleInput}
                    onChange={(e) => setRoleInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddTag("preferredRoles", roleInput, setRoleInput);
                      }
                    }}
                    placeholder="Add a role (e.g., SDE Intern, Backend Intern)"
                    className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleAddTag("preferredRoles", roleInput, setRoleInput)
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                </div>
                {formData.preferredRoles.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {formData.preferredRoles.map((role) => (
                      <span
                        key={role}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/80 px-2.5 py-1 text-xs font-semibold text-purple-700 dark:text-purple-300 border border-purple-200/60 dark:border-purple-800"
                      >
                        {role}
                        <button
                          type="button"
                          onClick={() => handleRemoveTag("preferredRoles", role)}
                          className="hover:text-rose-500 cursor-pointer"
                          aria-label={`Remove ${role}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </form>
          ) : (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-6">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
                <Sparkles className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Career Profile & Alignment
                </h3>
              </div>

              {/* Education */}
              <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-2">
                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <GraduationCap className="h-3.5 w-3.5" />
                  Education
                </span>
                {activeProfile.education ||
                activeProfile.college ||
                activeProfile.graduationYear ? (
                  <div className="text-sm text-slate-700 dark:text-slate-200 space-y-0.5">
                    {activeProfile.education && (
                      <p className="font-semibold">{activeProfile.education}</p>
                    )}
                    {(activeProfile.college || activeProfile.graduationYear) && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {[
                          activeProfile.college,
                          activeProfile.graduationYear
                            ? `Class of ${activeProfile.graduationYear}`
                            : "",
                        ]
                          .filter(Boolean)
                          .join(" • ")}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No education details added yet. Click &ldquo;Edit Profile&rdquo; to add your degree and college.
                  </p>
                )}
              </div>

              {/* Technical Skills */}
              <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4">
                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                  Technical Skills
                </span>
                {activeProfile.skills?.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {activeProfile.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-lg bg-indigo-50 dark:bg-indigo-950/80 px-3 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    No technical skills saved yet. Add your skills to keep your profile complete.
                  </p>
                )}
              </div>

              {/* Preferred Job Roles */}
              <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4">
                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                  Preferred Job Roles
                </span>
                {activeProfile.preferredRoles?.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {activeProfile.preferredRoles.map((role) => (
                      <span
                        key={role}
                        className="rounded-lg bg-purple-50 dark:bg-purple-950/80 px-3 py-1 text-xs font-semibold text-purple-700 dark:text-purple-300 border border-purple-200/60 dark:border-purple-800"
                      >
                        {role}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    No preferred roles specified yet.
                  </p>
                )}
              </div>

              {/* Roles Derived From Actual Applications */}
              <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4">
                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                  Roles From Your Applications
                </span>
                {loadingApps ? (
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    Loading roles...
                  </p>
                ) : appliedRoles.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {appliedRoles.map((role) => (
                      <span
                        key={role}
                        className="rounded-lg bg-teal-50 dark:bg-teal-950/80 px-3 py-1 text-xs font-semibold text-teal-700 dark:text-teal-300 border border-teal-200/60 dark:border-teal-800"
                      >
                        {role}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    No roles tracked yet. Add internship applications to see your targeted roles here.
                  </p>
                )}
              </div>

              {/* Workspace Preferences */}
              <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-2">
                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                  Workspace Capabilities
                </span>
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <span>MongoDB Profile Persistence Active</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <span>Encrypted JWT Session Management</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
