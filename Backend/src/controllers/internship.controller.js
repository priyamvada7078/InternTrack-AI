const mongoose = require("mongoose");
const Internship = require("../models/internship.model");
const Notification = require("../models/notification.model");

const ALLOWED_STATUSES = [
  "Applied",
  "OA",
  "Interview",
  "Interviewing",
  "Offer",
  "Rejected",
  "Accepted",
];

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalizeStatus = (status) => {
  if (!status || typeof status !== "string") return "Applied";
  const trimmed = status.trim();
  if (trimmed === "Interviewing") return "Interview";
  return trimmed;
};

const formatRate = (count, total, decimals = 1) => {
  if (!total || total <= 0) return decimals === 0 ? "0%" : "0.0%";
  return `${((count / total) * 100).toFixed(decimals)}%`;
};

/**
 * Shared aggregation helper ensuring Dashboard and Analytics use identical
 * source records and status definitions.
 */
async function getStatusCountsForUser(userId) {
  const objectUserId = new mongoose.Types.ObjectId(userId);
  const grouped = await Internship.aggregate([
    { $match: { appliedBy: objectUserId } },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  const counts = {
    total: 0,
    applied: 0,
    oa: 0,
    interview: 0,
    offer: 0,
    rejected: 0,
    accepted: 0,
  };

  for (const row of grouped) {
    const count = row.count || 0;
    counts.total += count;
    switch (row._id) {
      case "Applied":
        counts.applied += count;
        break;
      case "OA":
        counts.oa += count;
        break;
      case "Interview":
      case "Interviewing":
        counts.interview += count;
        break;
      case "Offer":
        counts.offer += count;
        break;
      case "Rejected":
        counts.rejected += count;
        break;
      case "Accepted":
        counts.accepted += count;
        break;
      default:
        break;
    }
  }

  return counts;
}

// Create Internship
const createInternship = async (req, res) => {
  try {
    const {
      title,
      role,
      company,
      location,
      type,
      mode,
      stipend,
      applicationLink,
      appliedDate,
      notes,
      status,
    } = req.body;

    const finalCompany =
      typeof company === "object"
        ? (company?.name || "").trim()
        : typeof company === "string"
        ? company.trim()
        : "";
    const finalRole = typeof role === "string" ? role.trim() : "";
    const finalTitle =
      finalRole || (typeof title === "string" ? title.trim() : "");

    if (!finalCompany || !finalTitle) {
      return res.status(400).json({
        success: false,
        message: "Company and role/title are required.",
      });
    }

    const rawStatus =
      typeof status === "string" && status.trim() ? status.trim() : "Applied";
    if (!ALLOWED_STATUSES.includes(rawStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application status.",
      });
    }

    let parsedAppliedDate = new Date();
    if (appliedDate) {
      const candidateDate = new Date(appliedDate);
      if (Number.isNaN(candidateDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid appliedDate format.",
        });
      }
      parsedAppliedDate = candidateDate;
    }

    const normalizedStatus = normalizeStatus(rawStatus);

    const internship = await Internship.create({
      title: finalTitle,
      role: finalRole || finalTitle,
      company: finalCompany,
      location:
        typeof location === "string" && location.trim()
          ? location.trim()
          : "Remote",
      type: typeof type === "string" && type.trim() ? type.trim() : "Internship",
      mode: typeof mode === "string" && mode.trim() ? mode.trim() : "Remote",
      stipend:
        stipend !== undefined && stipend !== null ? String(stipend).trim() : "",
      applicationLink:
        typeof applicationLink === "string" ? applicationLink.trim() : "",
      appliedDate: parsedAppliedDate,
      notes: typeof notes === "string" ? notes.trim() : "",
      status: normalizedStatus,
      lastActivityAt: new Date(),
      appliedBy: req.user.id,
    });

    try {
      await Notification.create({
        userId: req.user.id,
        title: "Application added",
        description: `You added ${internship.company} for ${internship.role || internship.title}.`,
        type: "application",
        relatedApplication: internship._id,
      });
    } catch (notificationError) {
      console.error(
        "Failed to create notification:",
        notificationError.message
      );
    }

    res.status(201).json({
      success: true,
      message: "Internship created successfully",
      data: internship,
    });
  } catch (error) {
    console.error("=================================");
    console.error("CREATE INTERNSHIP ERROR");
    console.error("Message:", error.message);
    console.error("Stack:", error.stack);
    console.error("=================================");

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get All Internships (filtered by current user)
const getAllInternships = async (req, res) => {
  try {
    const { search, status, mode, page = 1, limit = 50 } = req.query;

    const query = { appliedBy: req.user.id };

    // Search
    if (typeof search === "string" && search.trim()) {
      const safeSearch = escapeRegex(search.trim());
      query.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { role: { $regex: safeSearch, $options: "i" } },
        { company: { $regex: safeSearch, $options: "i" } },
        { location: { $regex: safeSearch, $options: "i" } },
      ];
    }

    // Status Filter (treat Interview & Interviewing consistently)
    if (status && status !== "All") {
      if (status === "Interview" || status === "Interviewing") {
        query.status = { $in: ["Interview", "Interviewing"] };
      } else {
        query.status = status;
      }
    }

    // Mode Filter
    if (mode && mode !== "All") {
      query.mode = mode;
    }

    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));

    const [internships, total] = await Promise.all([
      Internship.find(query)
        .sort({ createdAt: -1 })
        .skip((currentPage - 1) * pageSize)
        .limit(pageSize),
      Internship.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      total,
      page: currentPage,
      totalPages: Math.ceil(total / pageSize) || 1,
      count: internships.length,
      data: internships,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get Internship By ID (ownership enforced)
const getInternshipById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid internship ID",
      });
    }

    const internship = await Internship.findById(req.params.id);

    if (!internship) {
      return res.status(404).json({
        success: false,
        message: "Internship not found",
      });
    }

    if (internship.appliedBy.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this internship",
      });
    }

    res.status(200).json({
      success: true,
      data: internship,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Update Internship
const updateInternship = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid internship ID",
      });
    }

    const internship = await Internship.findById(req.params.id);

    if (!internship) {
      return res.status(404).json({
        success: false,
        message: "Internship not found",
      });
    }

    if (internship.appliedBy.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this internship",
      });
    }

    const previousStatus = internship.status;
    const allowedFields = [
      "title",
      "role",
      "company",
      "location",
      "type",
      "mode",
      "stipend",
      "applicationLink",
      "appliedDate",
      "notes",
      "status",
    ];

    const updateData = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }

    if (typeof updateData.company === "object" && updateData.company !== null) {
      updateData.company = updateData.company.name || "";
    }
    if (typeof updateData.company === "string") {
      updateData.company = updateData.company.trim();
      if (!updateData.company) {
        return res.status(400).json({
          success: false,
          message: "Company name cannot be empty.",
        });
      }
    }

    if (typeof updateData.role === "string") {
      updateData.role = updateData.role.trim();
      if (!updateData.title && updateData.role) {
        updateData.title = updateData.role;
      }
    }

    if (typeof updateData.title === "string") {
      updateData.title = updateData.title.trim();
    }

    if (updateData.stipend !== undefined && updateData.stipend !== null) {
      updateData.stipend = String(updateData.stipend).trim();
    }

    if (updateData.appliedDate !== undefined) {
      if (!updateData.appliedDate) {
        delete updateData.appliedDate;
      } else {
        const parsedDate = new Date(updateData.appliedDate);
        if (Number.isNaN(parsedDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid appliedDate format.",
          });
        }
        updateData.appliedDate = parsedDate;
      }
    }

    if (updateData.status !== undefined) {
      const trimmedStatus = String(updateData.status).trim();
      if (!ALLOWED_STATUSES.includes(trimmedStatus)) {
        return res.status(400).json({
          success: false,
          message: "Invalid application status.",
        });
      }
      updateData.status = normalizeStatus(trimmedStatus);
      if (updateData.status !== normalizeStatus(previousStatus)) {
        updateData.lastActivityAt = new Date();
      }
    }

    const updatedInternship = await Internship.findByIdAndUpdate(
      req.params.id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    );

    if (
      updateData.status &&
      updateData.status !== normalizeStatus(previousStatus)
    ) {
      try {
        await Notification.create({
          userId: req.user.id,
          title: "Application status updated",
          description: `${updatedInternship.company} moved from ${normalizeStatus(previousStatus)} to ${updatedInternship.status}.`,
          type: "status",
          relatedApplication: updatedInternship._id,
        });
      } catch (notificationError) {
        console.error(
          "Failed to create notification:",
          notificationError.message
        );
      }
    }

    res.status(200).json({
      success: true,
      message: "Internship updated successfully",
      data: updatedInternship,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Delete Internship
const deleteInternship = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid internship ID",
      });
    }

    const internship = await Internship.findById(req.params.id);

    if (!internship) {
      return res.status(404).json({
        success: false,
        message: "Internship not found",
      });
    }

    if (internship.appliedBy.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this internship",
      });
    }

    await internship.deleteOne();

    res.status(200).json({
      success: true,
      message: "Internship deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Dashboard Statistics & Analytics Aggregation
const getDashboardStats = async (req, res) => {
  try {
    const userId = req.user.id;
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const [counts, addedThisWeek, recentMovements] = await Promise.all([
      getStatusCountsForUser(userId),
      Internship.countDocuments({
        appliedBy: userId,
        createdAt: { $gte: sevenDaysAgo },
      }),
      Internship.find({ appliedBy: userId })
        .sort({ lastActivityAt: -1, createdAt: -1 })
        .limit(5),
    ]);

    const { total, applied, oa, interview, offer, rejected, accepted } = counts;

    // Consistent momentum score (0-100):
    // 0 when empty; combines application volume (0-30) and pipeline progression (0-70).
    let momentumScore = 0;
    if (total > 0) {
      const activityPoints = Math.min(30, total * 3);
      const progressionPoints =
        (applied * 10 +
          oa * 30 +
          interview * 50 +
          offer * 65 +
          accepted * 70 +
          rejected * 5) /
        total;
      momentumScore = Math.max(
        0,
        Math.min(100, Math.round(activityPoints + progressionPoints))
      );
    }

    // Response rate: applications that progressed beyond Applied (OA + Interview + Offer + Accepted)
    const responses = oa + interview + offer + accepted;
    const responseRate = formatRate(responses, total, 0);

    res.status(200).json({
      success: true,
      data: {
        total,
        applied,
        oa,
        interview,
        offer,
        rejected,
        accepted,
        addedThisWeek,
        momentumScore,
        responseRate,
        recentMovements,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Analytics Data Aggregates for Charts & Funnels
const getAnalytics = async (req, res) => {
  try {
    const userId = req.user.id;
    const counts = await getStatusCountsForUser(userId);
    const { total, applied, oa, interview, offer, rejected, accepted } = counts;

    // Current-status metrics (no fabricated historical stage inference)
    const responseCount = oa + interview + offer + accepted;
    const activeInterviewCount = interview;
    const activeOfferCount = offer;

    const responseRate = formatRate(responseCount, total, 1);
    const interviewConversion = formatRate(activeInterviewCount, total, 1);
    const offerRate = formatRate(activeOfferCount, total, 1);
    const rejectionRate = formatRate(rejected, total, 1);

    // Mutually exclusive current status breakdown (includes Accepted separately)
    const statusDistribution = [
      { name: "Applied", value: applied, color: "#6366F1" },
      { name: "OA", value: oa, color: "#F59E0B" },
      { name: "Interview", value: interview, color: "#8B5CF6" },
      { name: "Offer", value: offer, color: "#10B981" },
      { name: "Accepted", value: accepted, color: "#14B8A6" },
      { name: "Rejected", value: rejected, color: "#EF4444" },
    ];

    // Current-status funnel (each application counted once in its actual status; Offer and Accepted kept separate)
    const funnelStages = [
      {
        stage: "Applied",
        count: applied,
        rate: formatRate(applied, total, 1),
      },
      {
        stage: "Online Assessment",
        count: oa,
        rate: formatRate(oa, total, 1),
      },
      {
        stage: "Interview",
        count: activeInterviewCount,
        rate: interviewConversion,
      },
      {
        stage: "Offer Received",
        count: activeOfferCount,
        rate: offerRate,
      },
      {
        stage: "Accepted",
        count: accepted,
        rate: formatRate(accepted, total, 1),
      },
    ];

    // Group by month (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const monthlyStats = await Internship.aggregate([
      {
        $match: {
          appliedBy: new mongoose.Types.ObjectId(userId),
          createdAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            month: { $month: "$createdAt" },
            year: { $year: "$createdAt" },
          },
          applications: { $sum: 1 },
          interviews: {
            $sum: {
              $cond: [
                {
                  $in: ["$status", ["Interview", "Interviewing"]],
                },
                1,
                0,
              ],
            },
          },
          offers: {
            $sum: {
              $cond: [{ $eq: ["$status", "Offer"] }, 1, 0],
            },
          },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]);

    const monthNames = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const monthlyData = monthlyStats.map((item) => ({
      month: monthNames[item._id.month - 1],
      applications: item.applications,
      interviews: item.interviews,
      offers: item.offers,
    }));

    res.status(200).json({
      success: true,
      data: {
        metrics: {
          totalCount: total,
          responseRate,
          responseCount,
          interviewConversion,
          interviewCount: activeInterviewCount,
          activeInterviewCount,
          offerRate,
          offerCount: activeOfferCount,
          activeOfferCount,
          acceptedCount: accepted,
          rejectionRate,
          rejectionCount: rejected,
        },
        statusDistribution,
        funnelStages,
        monthlyData:
          monthlyData.length > 0
            ? monthlyData
            : [{ month: "No Data", applications: 0, interviews: 0, offers: 0 }],
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createInternship,
  getAllInternships,
  getInternshipById,
  updateInternship,
  deleteInternship,
  getDashboardStats,
  getAnalytics,
};
