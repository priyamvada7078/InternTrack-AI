import { useState, useMemo, useEffect, useCallback } from "react";
import internshipService from "../services/internshipService";
import { getCompanyName } from "../utils/formatters";

export function useGlobalSearch(initialData = null) {
  const [searchQuery, setSearchQuery] = useState("");
  const [applications, setApplications] = useState([]);

  const fetchApplications = useCallback(async () => {
    if (initialData && Array.isArray(initialData)) return;
    try {
      const response = await internshipService.getAllInternships(1, "", "", "", 100);
      if (Array.isArray(response?.data)) {
        setApplications(response.data);
      }
    } catch {
      // Fail silently in navbar search without fabricating demo results
    }
  }, [initialData]);

  useEffect(() => {
    fetchApplications();
    const handleUpdate = () => fetchApplications();
    window.addEventListener("applications:updated", handleUpdate);
    return () => window.removeEventListener("applications:updated", handleUpdate);
  }, [fetchApplications]);

  const dataToSearch = useMemo(() => {
    if (initialData && Array.isArray(initialData)) {
      return initialData;
    }
    return applications;
  }, [initialData, applications]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    return dataToSearch.filter((item) => {
      const company = getCompanyName(item.company);
      const role = item.role || item.title || "";
      const status = item.status || "";
      const location = item.location || "";

      return (
        company.toLowerCase().includes(q) ||
        role.toLowerCase().includes(q) ||
        status.toLowerCase().includes(q) ||
        location.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, dataToSearch]);

  const clearSearch = () => setSearchQuery("");

  return {
    searchQuery,
    setSearchQuery,
    searchResults,
    hasResults: searchResults.length > 0,
    isSearching: searchQuery.trim().length > 0,
    clearSearch,
    refreshSearchData: fetchApplications,
  };
}

export default useGlobalSearch;
