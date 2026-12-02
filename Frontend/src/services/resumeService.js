import api from "./api";

/**
 * Uploads a PDF resume and optional job target to the AI Resume Analyzer.
 * @param {Object} params
 * @param {File} params.file - The PDF file from input or dropzone
 * @param {string} [params.targetRole] - Optional target job role
 * @param {string} [params.jobDescription] - Optional job description
 * @returns {Promise<Object>} Analysis result data
 */
export const analyzeResume = async ({
  file,
  targetRole = "",
  jobDescription = "",
}) => {
  const formData = new FormData();
  formData.append("resume", file);

  if (targetRole && targetRole.trim()) {
    formData.append("targetRole", targetRole.trim());
  }

  if (jobDescription && jobDescription.trim()) {
    formData.append("jobDescription", jobDescription.trim());
  }

  const response = await api.post("/ai/resume/analyze", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};

/**
 * Fetches the most recent resume analysis report for the logged-in user.
 * @returns {Promise<Object>}
 */
export const getLatestResumeAnalysis = async () => {
  const response = await api.get("/ai/resume/latest");
  return response.data;
};

/**
 * Fetches paginated history of previous resume assessments.
 * @param {Object} [params]
 * @param {number} [params.page=1]
 * @param {number} [params.limit=10]
 * @returns {Promise<Object>}
 */
export const getResumeHistory = async (params = {}) => {
  const response = await api.get("/ai/resume/history", { params });
  return response.data;
};

/**
 * Fetches a single resume analysis report by its ID.
 * @param {string} id
 * @returns {Promise<Object>}
 */
export const getResumeAnalysisById = async (id) => {
  const response = await api.get(`/ai/resume/${id}`);
  return response.data;
};

/**
 * Deletes a resume analysis record by its ID.
 * @param {string} id
 * @returns {Promise<Object>}
 */
export const deleteResumeAnalysis = async (id) => {
  const response = await api.delete(`/ai/resume/${id}`);
  return response.data;
};
