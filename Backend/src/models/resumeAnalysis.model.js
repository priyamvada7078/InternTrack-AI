const mongoose = require("mongoose");

/**
 * ResumeAnalysis Schema
 * Persists AI evaluation results and metadata for authenticated users.
 * Does NOT store the raw PDF file, keeping storage lean and privacy-friendly.
 */
const jobAlignmentSchema = new mongoose.Schema(
  {
    matchPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    matchedKeywords: {
      type: [String],
      default: [],
    },
    missingKeywords: {
      type: [String],
      default: [],
    },
    alignmentSummary: {
      type: String,
      default: "",
    },
  },
  { _id: false }
);

const resumeAnalysisSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // File metadata (no raw binary file stored)
    fileName: {
      type: String,
      required: true,
      trim: true,
    },
    fileSize: {
      type: Number,
      required: true,
    },

    // Optional user-supplied job target
    targetRole: {
      type: String,
      trim: true,
      default: "",
    },
    jobDescription: {
      type: String,
      default: "",
    },

    // AI Analysis Breakdown
    overallScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    assessmentSummary: {
      type: String,
      required: true,
      trim: true,
    },
    technicalSkills: {
      type: [String],
      default: [],
    },
    strengths: {
      type: [String],
      default: [],
    },
    weaknesses: {
      type: [String],
      default: [],
    },
    missingSkills: {
      type: [String],
      default: [],
    },
    experienceFeedback: {
      type: [String],
      default: [],
    },
    formattingFeedback: {
      type: [String],
      default: [],
    },
    actionableRecommendations: {
      type: [String],
      default: [],
    },

    // Alignment when job description/role is provided
    jobAlignment: {
      type: jobAlignmentSchema,
      default: null,
    },

    analyzedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: true }
);

// Compound index for querying user's analysis history chronologically
resumeAnalysisSchema.index({ user: 1, analyzedAt: -1 });

module.exports =
  mongoose.models.ResumeAnalysis ||
  mongoose.model("ResumeAnalysis", resumeAnalysisSchema);
