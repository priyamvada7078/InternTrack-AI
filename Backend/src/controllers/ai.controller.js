const mongoose = require("mongoose");
const Internship = require("../models/internship.model");
const ResumeAnalysis = require("../models/resumeAnalysis.model");
const { PDFParse } = require("pdf-parse");

const {
  generateCareerInsights,
  generateInterviewQuestions,
  evaluateInterviewAnswer,
  generateInterviewReport,
  analyzeResume,
} = require("../services/ai.service");

const {
  createInterviewHistory,
} = require("../controllers/interviewHistory.controller");

// ==========================================
// 1. GET CAREER INSIGHTS
// ==========================================

const getCareerInsights = async (req, res) => {
  try {
    // Fetch only the logged-in user's applications
    const internships = await Internship.find({
      appliedBy: req.user.id,
    })
      .select("title company role status mode appliedDate")
      .sort({ appliedDate: -1 })
      .limit(100)
      .lean();

    if (internships.length === 0) {
      return res.status(200).json({
        success: true,
        data: {
          insights:
            "You haven't added any applications yet. Add your first internship application to receive personalized career insights.",
        },
      });
    }

    // Ask Gemini to analyze the actual application data
    const insights = await generateCareerInsights(internships);

    return res.status(200).json({
      success: true,
      data: {
        insights,
        applicationsAnalyzed: internships.length,
      },
    });
  } catch (error) {
    console.error("Career insights error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to generate career insights right now.",
    });
  }
};

// ==========================================
// 2. GENERATE INTERVIEW QUESTIONS
// ==========================================

const generateInterviewQuestionsController = async (req, res) => {
  try {
    const {
      role,
      company = "",
      interviewType = "Mixed",
      difficulty = "Intermediate",
    } = req.body;

    // Validate required role
    if (!role || typeof role !== "string" || !role.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a job role.",
      });
    }

    // Validate company
    if (typeof company !== "string") {
      return res.status(400).json({
        success: false,
        message: "Company must be a valid string.",
      });
    }

    // Validate interview type
    const allowedTypes = ["Technical", "HR", "Mixed"];

    if (!allowedTypes.includes(interviewType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid interview type.",
      });
    }

    // Validate difficulty
    const allowedDifficulties = ["Beginner", "Intermediate", "Advanced"];

    if (!allowedDifficulties.includes(difficulty)) {
      return res.status(400).json({
        success: false,
        message: "Invalid difficulty level.",
      });
    }

    // Generate questions using Gemini
    const output = await generateInterviewQuestions({
      role: role.trim(),
      company: company.trim(),
      interviewType,
      difficulty,
    });

    // Remove Markdown code fences if Gemini returns them
    const cleanedOutput = output
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();

    // Convert Gemini JSON string into JavaScript object
    const result = JSON.parse(cleanedOutput);

    // Validate response structure
    if (
      !result ||
      !Array.isArray(result.questions) ||
      result.questions.length === 0
    ) {
      throw new Error("Invalid interview questions format.");
    }

    // Persist the generated session to MongoDB before responding so it is immediately available in Prep History
    try {
      await createInterviewHistory(
        {
          role: role.trim(),
          company: company.trim(),
          interviewType,
          difficulty,
          questions: result.questions,
        },
        req.user.id
      );
    } catch (historyErr) {
      console.error("Failed to save interview history:", historyErr.message);
    }

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Interview question generation error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to generate interview questions right now.",
    });
  }
};

// ==========================================
// 3. EVALUATE INTERVIEW ANSWER
// ==========================================

const evaluateInterviewAnswerController = async (req, res) => {
  try {
    const {
      question,
      expectedPoints = [],
      answer,
      role,
      difficulty = "Intermediate",
    } = req.body;

    // Validate required fields
    if (!question?.trim() || !answer?.trim() || !role?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Question, answer and job role are required.",
      });
    }

    if (
      !Array.isArray(expectedPoints) ||
      !expectedPoints.every((point) => typeof point === "string")
    ) {
      return res.status(400).json({
        success: false,
        message: "Expected points must be a valid array.",
      });
    }

    const allowedDifficulties = ["Beginner", "Intermediate", "Advanced"];

    if (!allowedDifficulties.includes(difficulty)) {
      return res.status(400).json({
        success: false,
        message: "Invalid difficulty level.",
      });
    }

    // Call Gemini evaluation service
    const output = await evaluateInterviewAnswer({
      question: question.trim(),
      expectedPoints,
      answer: answer.trim(),
      role: role.trim(),
      difficulty,
    });

    // Remove Markdown code fences if Gemini includes them
    const cleanedOutput = output
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();

    const evaluation = JSON.parse(cleanedOutput);

    // Validate basic response structure
    if (
      typeof evaluation.score !== "number" ||
      Number.isNaN(evaluation.score) ||
      evaluation.score < 0 ||
      evaluation.score > 10 ||
      !Array.isArray(evaluation.strengths) ||
      !Array.isArray(evaluation.missingPoints) ||
      !Array.isArray(evaluation.suggestions) ||
      typeof evaluation.improvedAnswer !== "string"
    ) {
      throw new Error("Invalid evaluation response format.");
    }

    evaluation.score = Math.round(evaluation.score);

    return res.status(200).json({
      success: true,
      data: evaluation,
    });
  } catch (error) {
    console.error("Interview evaluation error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to evaluate your answer right now.",
    });
  }
};

// ==========================================
// 4. GENERATE INTERVIEW REPORT
// ==========================================

const generateInterviewReportController = async (req, res) => {
  try {
    const {
      role,
      company = "",
      difficulty = "Intermediate",
      evaluations,
    } = req.body;

    // Validate job role
    if (typeof role !== "string" || !role.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid job role.",
      });
    }

    // Validate company
    if (typeof company !== "string") {
      return res.status(400).json({
        success: false,
        message: "Company must be a valid string.",
      });
    }

    // Validate difficulty
    const allowedDifficulties = ["Beginner", "Intermediate", "Advanced"];

    if (!allowedDifficulties.includes(difficulty)) {
      return res.status(400).json({
        success: false,
        message: "Invalid difficulty level.",
      });
    }

    // Validate evaluations
    if (
      !Array.isArray(evaluations) ||
      evaluations.length === 0 ||
      evaluations.length > 20
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid interview evaluations.",
      });
    }

    // Validate each evaluation
    const isValid = evaluations.every((item) => {
      return (
        item &&
        typeof item.question === "string" &&
        item.question.trim() &&
        typeof item.score === "number" &&
        !Number.isNaN(item.score) &&
        item.score >= 0 &&
        item.score <= 10 &&
        typeof item.verdict === "string" &&
        Array.isArray(item.strengths) &&
        Array.isArray(item.missingPoints) &&
        Array.isArray(item.suggestions)
      );
    });

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: "One or more interview evaluations are invalid.",
      });
    }

    // Send only relevant evaluation data to Gemini
    const cleanEvaluations = evaluations.map((item) => ({
      question: item.question.trim(),
      score: Math.round(item.score),
      verdict: item.verdict,
      strengths: item.strengths,
      missingPoints: item.missingPoints,
      suggestions: item.suggestions,
    }));

    // Generate AI performance report
    const output = await generateInterviewReport({
      role: role.trim(),
      company: company.trim(),
      difficulty,
      evaluations: cleanEvaluations,
    });

    // Remove Markdown code fences if Gemini includes them
    const cleanedOutput = output
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();

    const report = JSON.parse(cleanedOutput);

    // Validate report structure
    if (
      !report ||
      typeof report.overallSummary !== "string" ||
      !Array.isArray(report.strongAreas) ||
      !Array.isArray(report.weakAreas) ||
      !Array.isArray(report.revisionTopics) ||
      !Array.isArray(report.actionPlan) ||
      typeof report.finalFeedback !== "string"
    ) {
      throw new Error("Invalid interview report format.");
    }

    return res.status(200).json({
      success: true,
      data: report,
    });
  } catch (error) {
    console.error("Interview report error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to generate interview report right now.",
    });
  }
};

// ==========================================
// 5. AI RESUME ANALYZER CONTROLLER
// ==========================================

/**
 * Extracts readable text from uploaded PDF buffer,
 * calls Gemini AI service to analyze it,
 * validates the structured response, and persists to MongoDB.
 */
const analyzeResumeController = async (req, res) => {
  let parser = null;

  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        success: false,
        message: "Please upload a valid PDF resume.",
      });
    }

    // 1. Extract text from PDF buffer using pdf-parse
    let extractedText = "";
    try {
      parser = new PDFParse({ data: req.file.buffer });
      const parsedData = await parser.getText();
      extractedText = (parsedData.text || "")
        .replace(/\u0000/g, "") // Remove null bytes
        .replace(/\s+/g, " ")
        .trim();
    } catch (parseErr) {
      console.error("PDF text extraction error:", parseErr.message);
      return res.status(400).json({
        success: false,
        message:
          "Unable to read this PDF. The document may be corrupted, encrypted, or password-protected.",
      });
    }

    // 2. Validate extracted text (handle scanned or empty PDFs gracefully)
    if (!extractedText || extractedText.length < 50) {
      return res.status(400).json({
        success: false,
        message:
          "Unable to extract readable text from this PDF. It appears to be an image-only scan or contains insufficient text. Please upload a PDF containing selectable text.",
      });
    }

    const { targetRole = "", jobDescription = "" } = req.body;

    // 3. Call Gemini via existing AI service (cap text length to safe window: ~30k chars)
    const aiOutput = await analyzeResume({
      resumeText: extractedText.slice(0, 30000),
      targetRole: typeof targetRole === "string" ? targetRole.trim() : "",
      jobDescription:
        typeof jobDescription === "string" ? jobDescription.trim() : "",
    });

    // 4. Clean Markdown code fences
    const cleanedOutput = aiOutput
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();

    let analysisResult;
    try {
      analysisResult = JSON.parse(cleanedOutput);
    } catch (jsonErr) {
      console.error("Failed to parse Gemini output as JSON:", aiOutput);
      throw new Error("AI returned an invalid response format.");
    }

    // 5. Rigorous structure validation of Gemini response
    if (
      !analysisResult ||
      typeof analysisResult.overallScore !== "number" ||
      Number.isNaN(analysisResult.overallScore) ||
      analysisResult.overallScore < 0 ||
      analysisResult.overallScore > 100 ||
      typeof analysisResult.assessmentSummary !== "string" ||
      !Array.isArray(analysisResult.technicalSkills) ||
      !Array.isArray(analysisResult.strengths) ||
      !Array.isArray(analysisResult.weaknesses) ||
      !Array.isArray(analysisResult.missingSkills) ||
      !Array.isArray(analysisResult.experienceFeedback) ||
      !Array.isArray(analysisResult.formattingFeedback) ||
      !Array.isArray(analysisResult.actionableRecommendations)
    ) {
      throw new Error("AI response structure is missing required evaluation fields.");
    }

    // 6. Persist to MongoDB (without storing the raw file)
    const savedRecord = await ResumeAnalysis.create({
      user: req.user.id,
      fileName: req.file.originalname,
      fileSize: req.file.size,
      targetRole: typeof targetRole === "string" ? targetRole.trim() : "",
      jobDescription:
        typeof jobDescription === "string" ? jobDescription.trim() : "",
      overallScore: Math.round(analysisResult.overallScore),
      assessmentSummary: analysisResult.assessmentSummary.trim(),
      technicalSkills: analysisResult.technicalSkills,
      strengths: analysisResult.strengths,
      weaknesses: analysisResult.weaknesses,
      missingSkills: analysisResult.missingSkills,
      experienceFeedback: analysisResult.experienceFeedback,
      formattingFeedback: analysisResult.formattingFeedback,
      actionableRecommendations: analysisResult.actionableRecommendations,
      jobAlignment: analysisResult.jobAlignment || null,
      analyzedAt: new Date(),
    });

    return res.status(200).json({
      success: true,
      data: savedRecord,
    });
  } catch (error) {
    console.error("Resume analysis controller error:", error.message);

    return res.status(500).json({
      success: false,
      message:
        error.message ||
        "Unable to complete resume analysis right now. Please try again.",
    });
  } finally {
    if (parser && typeof parser.destroy === "function") {
      try {
        await parser.destroy();
      } catch (_) {}
    }
  }
};

// ==========================================
// 6. RESUME ANALYSIS HISTORY CONTROLLERS
// ==========================================

/**
 * Get paginated list of previous resume analyses with summary statistics
 */
const getResumeHistoryController = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const userObjectId = new mongoose.Types.ObjectId(req.user.id);
    const query = { user: userObjectId };

    const [total, records, statsAgg] = await Promise.all([
      ResumeAnalysis.countDocuments(query),
      ResumeAnalysis.find(query)
        .sort({ analyzedAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      ResumeAnalysis.aggregate([
        { $match: query },
        { $sort: { analyzedAt: -1 } },
        {
          $group: {
            _id: null,
            averageScore: { $avg: "$overallScore" },
            latestScore: { $first: "$overallScore" },
          },
        },
      ]),
    ]);

    const agg = statsAgg[0] || {};
    const averageScore =
      total > 0 && typeof agg.averageScore === "number"
        ? Math.round(agg.averageScore)
        : 0;
    const latestScore =
      total > 0 && typeof agg.latestScore === "number" ? agg.latestScore : null;

    return res.status(200).json({
      success: true,
      total,
      page: pageNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
      data: records,
      summary: {
        totalAnalyses: total,
        latestScore,
        averageScore,
      },
    });
  } catch (error) {
    console.error("Get resume history error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve resume analysis history.",
    });
  }
};

/**
 * Get the latest analysis report for current user
 */
const getLatestResumeAnalysisController = async (req, res) => {
  try {
    const latest = await ResumeAnalysis.findOne({ user: req.user.id })
      .sort({ analyzedAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: latest || null,
    });
  } catch (error) {
    console.error("Get latest resume analysis error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch latest resume analysis.",
    });
  }
};

/**
 * Get specific resume analysis by ID
 */
const getResumeAnalysisByIdController = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid resume analysis ID.",
      });
    }

    const record = await ResumeAnalysis.findOne({
      _id: req.params.id,
      user: req.user.id,
    }).lean();

    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Resume analysis record not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: record,
    });
  } catch (error) {
    console.error("Get resume analysis by ID error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch resume analysis record.",
    });
  }
};

/**
 * Delete a resume analysis record by ID
 */
const deleteResumeAnalysisController = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid resume analysis ID.",
      });
    }

    const record = await ResumeAnalysis.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Resume analysis not found or already deleted.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Resume analysis record deleted successfully.",
    });
  } catch (error) {
    console.error("Delete resume analysis error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to delete resume analysis record.",
    });
  }
};

module.exports = {
  getCareerInsights,
  generateInterviewQuestionsController,
  evaluateInterviewAnswerController,
  generateInterviewReportController,
  analyzeResumeController,
  getResumeHistoryController,
  getLatestResumeAnalysisController,
  getResumeAnalysisByIdController,
  deleteResumeAnalysisController,
};
