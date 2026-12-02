import { useState, useMemo, useEffect, useCallback } from "react";
import { Plus, Briefcase, AlertCircle, X } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

// Components
import SearchBar from "./components/SearchBar";
import FilterBar from "./components/FilterBar";
import ApplicationTable from "./components/ApplicationTable";
import ApplicationCard from "./components/ApplicationCard";
import Pagination from "./components/Pagination";
import EmptyState from "./components/EmptyState";
import AddApplicationModal from "./components/AddApplicationModal";
import EditApplicationModal from "./components/EditApplicationModal";
import DeleteApplicationModal from "./components/DeleteApplicationModal";
import LoadingSpinner from "../../components/common/LoadingSpinner";

import internshipService from "../../services/internshipService";
import { getCompanyName, normalizeStatus } from "../../utils/formatters";

const ITEMS_PER_PAGE = 6;

const Applications = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState("");

  // Search / Filter / Sort state
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [modeFilter, setModeFilter] = useState("All");
  const [sortBy, setSortBy] = useState("dateDesc");
  const [currentPage, setCurrentPage] = useState(1);

  // Modal visibility + selected application state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch applications from backend API
  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await internshipService.getAllInternships(
        1,
        debouncedSearch,
        statusFilter,
        modeFilter,
        200
      );

      if (response?.data && Array.isArray(response.data)) {
        setApplications(response.data);
      } else {
        setApplications([]);
      }
    } catch (err) {
      console.warn("Applications fetch error:", err?.message);
      setError(err);
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, modeFilter]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  // Open application selected through Dashboard's Next Best Action, Navbar search, or Notifications
  useEffect(() => {
    const targetId = location.state?.openApplicationId;

    if (!targetId || loading) return;

    const targetApplication = applications.find(
      (app) => String(app._id || app.id) === String(targetId)
    );

    if (targetApplication) {
      setSelectedApplication(targetApplication);
      setIsEditModalOpen(true);
    }

    // Clear navigation state to prevent reopening on refresh
    navigate(location.pathname, {
      replace: true,
      state: null,
    });
  }, [location.state, location.pathname, loading, applications, navigate]);

  // Derived, filtered + sorted + searched list
  const filteredApplications = useMemo(() => {
    let result = [...applications];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();

      result = result.filter((app) => {
        const companyName = getCompanyName(app.company);
        const roleName = app.role || app.title || "";
        const locationName = app.location || "";

        return (
          companyName.toLowerCase().includes(query) ||
          roleName.toLowerCase().includes(query) ||
          locationName.toLowerCase().includes(query)
        );
      });
    }

    if (statusFilter !== "All") {
      result = result.filter(
        (app) => normalizeStatus(app.status) === normalizeStatus(statusFilter)
      );
    }

    if (modeFilter !== "All") {
      result = result.filter((app) => app.mode === modeFilter);
    }

    result.sort((a, b) => {
      const companyA = getCompanyName(a.company);
      const companyB = getCompanyName(b.company);

      const dateA = new Date(a.appliedDate || a.createdAt || 0);
      const dateB = new Date(b.appliedDate || b.createdAt || 0);

      switch (sortBy) {
        case "dateAsc":
          return dateA - dateB;

        case "dateDesc":
          return dateB - dateA;

        case "companyAsc":
          return companyA.localeCompare(companyB);

        case "companyDesc":
          return companyB.localeCompare(companyA);

        default:
          return 0;
      }
    });

    return result;
  }, [applications, searchQuery, statusFilter, modeFilter, sortBy]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredApplications.length / ITEMS_PER_PAGE)
  );

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedApplications = filteredApplications.slice(
    (safeCurrentPage - 1) * ITEMS_PER_PAGE,
    safeCurrentPage * ITEMS_PER_PAGE
  );

  const handleFilterChange = (setter) => (value) => {
    setter(value);
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setDebouncedSearch("");
    setStatusFilter("All");
    setModeFilter("All");
    setCurrentPage(1);
  };

  const notifyWorkspaceUpdate = () => {
    window.dispatchEvent(new Event("notifications:updated"));
    window.dispatchEvent(new Event("applications:updated"));
  };

  // CRUD API Handlers
  const handleAddApplication = async (newApplication) => {
    setActionError("");
    try {
      const payload = {
        title: newApplication.role || newApplication.title,
        role: newApplication.role || newApplication.title,
        company: newApplication.company,
        location: newApplication.location,
        mode: newApplication.mode,
        stipend: newApplication.stipend,
        appliedDate: newApplication.appliedDate,
        status: normalizeStatus(newApplication.status),
        notes: newApplication.notes,
        applicationLink: newApplication.applicationLink || "",
      };

      const created = await internshipService.createInternship(payload);

      if (created?.data) {
        setApplications((prev) => [created.data, ...prev]);
        notifyWorkspaceUpdate();
      } else {
        setActionError("Failed to create application. Please try again.");
      }
    } catch (err) {
      console.warn("Create internship error:", err);
      setActionError(err?.message || "Failed to create application.");
    }
  };

  const handleUpdateApplication = async (updatedApplication) => {
    const id = updatedApplication.id || updatedApplication._id;
    setActionError("");

    try {
      const payload = {
        title: updatedApplication.role || updatedApplication.title,
        role: updatedApplication.role || updatedApplication.title,
        company: getCompanyName(updatedApplication.company),
        location: updatedApplication.location,
        mode: updatedApplication.mode,
        stipend: updatedApplication.stipend,
        appliedDate: updatedApplication.appliedDate,
        status: normalizeStatus(updatedApplication.status),
        notes: updatedApplication.notes,
      };

      const result = await internshipService.updateInternship(id, payload);

      if (result?.data) {
        setApplications((prev) =>
          prev.map((app) =>
            String(app.id || app._id) === String(id) ? result.data : app
          )
        );
        notifyWorkspaceUpdate();
      } else {
        setActionError("Failed to update application. Please try again.");
      }
    } catch (err) {
      console.warn("Update application error:", err);
      setActionError(err?.message || "Failed to update application.");
    }
  };

  const handleDeleteApplication = async (id) => {
    setActionError("");
    try {
      await internshipService.deleteInternship(id);
      setApplications((prev) =>
        prev.filter((app) => String(app.id || app._id) !== String(id))
      );
      notifyWorkspaceUpdate();
    } catch (err) {
      console.warn("Delete application error:", err);
      setActionError(err?.message || "Failed to delete application.");
    }
  };

  const openEditModal = (application) => {
    setSelectedApplication(application);
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (application) => {
    setSelectedApplication(application);
    setIsDeleteModalOpen(true);
  };

  const isFiltered =
    searchQuery.trim() !== "" ||
    statusFilter !== "All" ||
    modeFilter !== "All";

  return (
    <div className="min-h-full">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
              <Briefcase className="w-4.5 h-4.5" />
            </div>

            <h1 className="text-xl font-bold text-slate-800 dark:text-white sm:text-2xl">
              Applications
            </h1>
          </div>

          <p className="text-sm text-slate-500 dark:text-slate-400 ml-[46px]">
            Track and manage all your internship applications in one place.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 shadow-xs transition-all duration-200 hover:bg-indigo-700 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Application
        </button>
      </div>

      {/* Inline Action Error Banner */}
      {actionError && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError("")}
            aria-label="Dismiss error"
            className="rounded-lg p-1 hover:bg-rose-100 dark:hover:bg-rose-900/40 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Toolbar: Search + Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-6">
        <SearchBar
          value={searchQuery}
          onChange={handleFilterChange(setSearchQuery)}
        />

        <FilterBar
          statusFilter={statusFilter}
          onStatusChange={handleFilterChange(setStatusFilter)}
          modeFilter={modeFilter}
          onModeChange={handleFilterChange(setModeFilter)}
          sortBy={sortBy}
          onSortChange={setSortBy}
        />
      </div>

      {/* Content Area */}
      {loading ? (
        <LoadingSpinner label="Fetching applications..." />
      ) : error ? (
        <div
          className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-900 dark:bg-rose-950/30"
          role="alert"
        >
          <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">
            {error.message || "Failed to load applications."}
          </p>
          <button
            type="button"
            onClick={fetchApplications}
            className="mt-3 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : paginatedApplications.length > 0 ? (
        <>
          <ApplicationTable
            applications={paginatedApplications}
            onEdit={openEditModal}
            onDelete={openDeleteModal}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 md:hidden gap-4">
            {paginatedApplications.map((app) => (
              <ApplicationCard
                key={app.id || app._id}
                application={app}
                onEdit={openEditModal}
                onDelete={openDeleteModal}
              />
            ))}
          </div>
          <Pagination
            currentPage={safeCurrentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            totalItems={filteredApplications.length}
            itemsPerPage={ITEMS_PER_PAGE}
          />
        </>
      ) : (
        <EmptyState
          isFiltered={isFiltered}
          onAddClick={() => setIsAddModalOpen(true)}
          onClearFilters={handleClearFilters}
        />
      )}

      {/* Modals */}
      <AddApplicationModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddApplication}
      />

      <EditApplicationModal
        key={selectedApplication?.id || selectedApplication?._id || "edit-modal"}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onUpdate={handleUpdateApplication}
        application={selectedApplication}
      />

      <DeleteApplicationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteApplication}
        application={selectedApplication}
      />
    </div>
  );
};

export default Applications;
