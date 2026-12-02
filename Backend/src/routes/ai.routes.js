const express = require("express");

const {
  getCareerInsights,
  generateInterviewQuestionsController,
  evaluateInterviewAnswerController,
  generateInterviewReportController,
  analyzeResumeController,
  getResumeHistoryController,
  getLatestResumeAnalysisController,
  getResumeAnalysisByIdController,
  deleteResumeAnalysisController,
} = require("../controllers/ai.controller");

const authMiddleware = require("../middleware/auth.middleware");
const { uploadResume } = require("../middleware/upload.middleware");

const router = express.Router();

// ==========================================
// Existing AI Features (Intact)
// ==========================================

// Protected: Career Insights
router.get("/insights", authMiddleware, getCareerInsights);

// Protected: Generate Interview Questions
router.post(
  "/interview/questions",
  authMiddleware,
  generateInterviewQuestionsController
);

// Protected: Evaluate Interview Answers
router.post(
  "/interview/evaluate",
  authMiddleware,
  evaluateInterviewAnswerController
);

// Protected: Generate Interview Performance Report
router.post(
  "/interview/report",
  authMiddleware,
  generateInterviewReportController
);

// ==========================================
// AI Resume Analyzer Routes
// ==========================================

// Protected: Upload & Analyze Resume (with 5 MB limit & PDF binary signature verification)
router.post(
  "/resume/analyze",
  authMiddleware,
  uploadResume,
  analyzeResumeController
);

// Protected: Get latest resume analysis for dashboard
router.get("/resume/latest", authMiddleware, getLatestResumeAnalysisController);

// Protected: Get paginated resume analysis history
router.get("/resume/history", authMiddleware, getResumeHistoryController);

// Protected: Get a specific resume analysis by ID
router.get("/resume/:id", authMiddleware, getResumeAnalysisByIdController);

// Protected: Delete a specific resume analysis record
router.delete("/resume/:id", authMiddleware, deleteResumeAnalysisController);

module.exports = router;
