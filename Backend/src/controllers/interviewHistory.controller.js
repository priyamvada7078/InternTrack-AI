const mongoose = require("mongoose");
const InterviewHistory = require("../models/interviewHistory.model");

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ─────────────────────────────────────────────────────────────────
// Internal helper – called from ai.controller after generating Q&A
// ─────────────────────────────────────────────────────────────────
/**
 * Persist a newly generated interview session.
 * @param {Object} sessionData  - { role, company, interviewType, difficulty, questions }
 * @param {string} userId       - req.user.id from auth middleware
 * @returns {Promise<Document>}
 */
const createInterviewHistory = async (sessionData, userId) => {
  const doc = await InterviewHistory.create({
    user: userId,
    role: sessionData.role,
    company: sessionData.company || "",
    interviewType: sessionData.interviewType || "Mixed",
    difficulty: sessionData.difficulty || "Intermediate",
    questions: sessionData.questions || [],
    aiGenerated: true,
    generatedAt: new Date(),
  });
  return doc;
};

// ─────────────────────────────────────────────────────────────────
// GET /api/interview-history
// Paginated list with search, type/difficulty/date filters, sort
// ─────────────────────────────────────────────────────────────────
const getAllHistories = async (req, res) => {
  try {
    const {
      search = "",
      interviewType = "All",
      difficulty = "All",
      dateFrom,
      dateTo,
      page = 1,
      limit = 9,
      sort = "newest",
    } = req.query;

    // Build the base query – always scoped to the logged-in user
    const query = { user: new mongoose.Types.ObjectId(req.user.id) };

    // Search on role and company (escaped regex)
    if (typeof search === "string" && search.trim()) {
      const safeSearch = escapeRegex(search.trim());
      query.$or = [
        { role: { $regex: safeSearch, $options: "i" } },
        { company: { $regex: safeSearch, $options: "i" } },
      ];
    }

    if (interviewType !== "All") query.interviewType = interviewType;
    if (difficulty !== "All") query.difficulty = difficulty;

    // Date range filter (validate dates)
    if (dateFrom || dateTo) {
      const dateFilter = {};
      if (dateFrom) {
        const start = new Date(dateFrom);
        if (Number.isNaN(start.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid dateFrom filter.",
          });
        }
        dateFilter.$gte = start;
      }
      if (dateTo) {
        const end = new Date(dateTo);
        if (Number.isNaN(end.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid dateTo filter.",
          });
        }
        end.setHours(23, 59, 59, 999);
        dateFilter.$lte = end;
      }
      query.generatedAt = dateFilter;
    }

    const sortOption = sort === "oldest" ? { generatedAt: 1 } : { generatedAt: -1 };
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 9));
    const skip = (pageNum - 1) * limitNum;

    const [total, histories, summaryAgg] = await Promise.all([
      InterviewHistory.countDocuments(query),
      InterviewHistory.find(query)
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      InterviewHistory.aggregate([
        { $match: query },
        {
          $group: {
            _id: null,
            totalQuestions: {
              $sum: { $size: { $ifNull: ["$questions", []] } },
            },
            mostRecent: { $max: "$generatedAt" },
          },
        },
      ]),
    ]);

    const aggStats = summaryAgg[0] || {};

    return res.status(200).json({
      success: true,
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
      data: histories,
      summary: {
        totalSessions: total,
        totalQuestions: aggStats.totalQuestions ?? 0,
        mostRecent: aggStats.mostRecent ?? null,
      },
    });
  } catch (error) {
    console.error("Get interview histories error:", {
      name: error.name,
      message: error.message,
    });
    return res.status(500).json({
      success: false,
      message: "Unable to fetch interview history.",
    });
  }
};

// ─────────────────────────────────────────────────────────────────
// GET /api/interview-history/:id
// Full session detail – user isolation enforced
// ─────────────────────────────────────────────────────────────────
const getHistoryById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid interview history ID.",
      });
    }

    const history = await InterviewHistory.findOne({
      _id: req.params.id,
      user: req.user.id,
    }).lean();

    if (!history) {
      return res.status(404).json({
        success: false,
        message: "Interview history not found.",
      });
    }

    return res.status(200).json({ success: true, data: history });
  } catch (error) {
    console.error("Get history by id error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch this interview session.",
    });
  }
};

// ─────────────────────────────────────────────────────────────────
// DELETE /api/interview-history/:id
// Hard delete – only owner can delete
// ─────────────────────────────────────────────────────────────────
const deleteHistory = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid interview history ID.",
      });
    }

    const history = await InterviewHistory.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!history) {
      return res.status(404).json({
        success: false,
        message: "Interview history not found or already deleted.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Interview session deleted successfully.",
    });
  } catch (error) {
    console.error("Delete history error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to delete this interview session.",
    });
  }
};

module.exports = {
  createInterviewHistory,
  getAllHistories,
  getHistoryById,
  deleteHistory,
};
