const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const Internship = require("../src/models/internship.model");
const Notification = require("../src/models/notification.model");
const User = require("../src/models/user.model");
const ResumeAnalysis = require("../src/models/resumeAnalysis.model");
const InterviewHistory = require("../src/models/interviewHistory.model");

const internshipController = require("../src/controllers/internship.controller");
const userController = require("../src/controllers/user.controller");
const authController = require("../src/controllers/auth.controller");
const interviewHistoryController = require("../src/controllers/interviewHistory.controller");

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

test("getAnalytics counts Accepted separately and matches Interview Conversion with funnel", async (t) => {
  const userId = new mongoose.Types.ObjectId().toString();
  const origAggregate = Internship.aggregate;
  const origFind = Internship.find;

  t.after(() => {
    Internship.aggregate = origAggregate;
    Internship.find = origFind;
  });

  let aggregateCall = 0;
  Internship.aggregate = async () => {
    aggregateCall += 1;
    if (aggregateCall === 1) {
      // Status counts: Applied(2), OA(1), Interview(1), Interviewing(1), Offer(1), Accepted(1), Rejected(1) => Total 8
      return [
        { _id: "Applied", count: 2 },
        { _id: "OA", count: 1 },
        { _id: "Interview", count: 1 },
        { _id: "Interviewing", count: 1 },
        { _id: "Offer", count: 1 },
        { _id: "Accepted", count: 1 },
        { _id: "Rejected", count: 1 },
      ];
    }
    // Monthly stats
    return [
      {
        _id: { month: 11, year: 2026 },
        applications: 8,
        interviews: 4,
        offers: 2,
      },
    ];
  };

  const req = { user: { id: userId } };
  const res = createMockRes();

  await internshipController.getAnalytics(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);

  const { metrics, statusDistribution, funnelStages } = res.body.data;

  // Status distribution must have all 6 statuses separately, summing to 8
  const statusMap = Object.fromEntries(
    statusDistribution.map((item) => [item.name, item.value])
  );
  assert.deepEqual(statusMap, {
    Applied: 2,
    OA: 1,
    Interview: 2,
    Offer: 1,
    Accepted: 1,
    Rejected: 1,
  });

  // Funnel stages must match summary metrics identically
  const funnelMap = Object.fromEntries(
    funnelStages.map((f) => [f.stage, f])
  );
  assert.equal(funnelMap["Applied"].count, 8);
  assert.equal(funnelMap["Applied"].rate, "100.0%");

  assert.equal(funnelMap["Online Assessment"].count, 5);
  assert.equal(funnelMap["Online Assessment"].rate, "62.5%");
  assert.equal(metrics.responseCount, 5);
  assert.equal(metrics.responseRate, "62.5%");

  assert.equal(funnelMap["Interview"].count, 4);
  assert.equal(funnelMap["Interview"].rate, "50.0%");
  assert.equal(metrics.interviewCount, 4);
  assert.equal(metrics.interviewConversion, "50.0%");

  assert.equal(funnelMap["Offer Received"].count, 2);
  assert.equal(funnelMap["Offer Received"].rate, "25.0%");
  assert.equal(metrics.offerCount, 2);
  assert.equal(metrics.offerRate, "25.0%");

  assert.equal(funnelMap["Accepted"].count, 1);
  assert.equal(funnelMap["Accepted"].rate, "12.5%");
  assert.equal(metrics.acceptedCount, 1);

  assert.equal(metrics.rejectionCount, 1);
  assert.equal(metrics.rejectionRate, "12.5%");
});

test("getDashboardStats returns 0 momentumScore when empty and weights Accepted properly", async (t) => {
  const userId = new mongoose.Types.ObjectId().toString();
  const origAggregate = Internship.aggregate;
  const origCount = Internship.countDocuments;
  const origFind = Internship.find;

  t.after(() => {
    Internship.aggregate = origAggregate;
    Internship.countDocuments = origCount;
    Internship.find = origFind;
  });

  // Empty dataset
  Internship.aggregate = async () => [];
  Internship.countDocuments = async () => 0;
  Internship.find = () => ({
    sort: () => ({
      limit: async () => [],
    }),
  });

  const resEmpty = createMockRes();
  await internshipController.getDashboardStats({ user: { id: userId } }, resEmpty);
  assert.equal(resEmpty.statusCode, 200);
  assert.equal(resEmpty.body.data.total, 0);
  assert.equal(resEmpty.body.data.momentumScore, 0);
  assert.equal(resEmpty.body.data.responseRate, "0%");

  // Accepted-only dataset
  Internship.aggregate = async () => [{ _id: "Accepted", count: 2 }];
  Internship.countDocuments = async () => 1;
  const resAccepted = createMockRes();
  await internshipController.getDashboardStats(
    { user: { id: userId } },
    resAccepted
  );
  assert.equal(resAccepted.statusCode, 200);
  assert.equal(resAccepted.body.data.accepted, 2);
  assert.equal(resAccepted.body.data.responseRate, "100%");
  assert.equal(resAccepted.body.data.addedThisWeek, 1);
  assert.ok(resAccepted.body.data.momentumScore >= 70);
});

test("getInternshipById and updateInternship enforce ownership and prevent appliedBy hijack", async (t) => {
  const ownerId = new mongoose.Types.ObjectId().toString();
  const otherUserId = new mongoose.Types.ObjectId().toString();
  const internshipId = new mongoose.Types.ObjectId().toString();

  const origFindById = Internship.findById;
  const origFindByIdAndUpdate = Internship.findByIdAndUpdate;
  const origNotifCreate = Notification.create;

  t.after(() => {
    Internship.findById = origFindById;
    Internship.findByIdAndUpdate = origFindByIdAndUpdate;
    Notification.create = origNotifCreate;
  });

  // Invalid ObjectId -> 400
  const resBadId = createMockRes();
  await internshipController.getInternshipById(
    { params: { id: "invalid-id" }, user: { id: ownerId } },
    resBadId
  );
  assert.equal(resBadId.statusCode, 400);

  // Another user trying to read -> 403
  Internship.findById = async () => ({
    _id: internshipId,
    appliedBy: { toString: () => ownerId },
    status: "Applied",
  });

  const resForbiddenGet = createMockRes();
  await internshipController.getInternshipById(
    { params: { id: internshipId }, user: { id: otherUserId } },
    resForbiddenGet
  );
  assert.equal(resForbiddenGet.statusCode, 403);

  // Owner updating with attempted appliedBy hijack & Interviewing status -> whitelisted & normalized
  let capturedUpdate = null;
  Internship.findByIdAndUpdate = async (_id, data) => {
    capturedUpdate = data;
    return { _id: internshipId, company: "Acme", ...data };
  };
  Notification.create = async () => ({});

  const resOwnerUpdate = createMockRes();
  await internshipController.updateInternship(
    {
      params: { id: internshipId },
      user: { id: ownerId },
      body: {
        status: "Interviewing",
        appliedBy: otherUserId,
        company: "Acme",
      },
    },
    resOwnerUpdate
  );

  assert.equal(resOwnerUpdate.statusCode, 200);
  assert.equal(capturedUpdate.appliedBy, undefined);
  assert.equal(capturedUpdate.status, "Interview");
});

test("userController enforces ownership on getUserById and prevents role escalation on updateUser", async (t) => {
  const userId = new mongoose.Types.ObjectId().toString();
  const otherId = new mongoose.Types.ObjectId().toString();

  const origFindById = User.findById;
  const origFindOne = User.findOne;
  const origFindByIdAndUpdate = User.findByIdAndUpdate;

  t.after(() => {
    User.findById = origFindById;
    User.findOne = origFindOne;
    User.findByIdAndUpdate = origFindByIdAndUpdate;
  });

  const resForbidden = createMockRes();
  await userController.getUserById(
    { params: { id: otherId }, user: { id: userId, role: "user" } },
    resForbidden
  );
  assert.equal(resForbidden.statusCode, 403);

  User.findById = async () => ({ _id: userId, role: "user" });
  User.findOne = async () => null;
  let capturedPayload = null;
  User.findByIdAndUpdate = (_id, payload) => {
    capturedPayload = payload;
    return {
      select: async () => ({ _id: userId, ...payload, role: "user" }),
    };
  };

  const resUpdate = createMockRes();
  await userController.updateUser(
    {
      params: { id: userId },
      user: { id: userId, role: "user" },
      body: { name: "Updated Name", role: "admin" },
    },
    resUpdate
  );

  assert.equal(resUpdate.statusCode, 200);
  assert.equal(capturedPayload.role, undefined);
  assert.equal(capturedPayload.name, "Updated Name");
});

test("authController.login normalizes email and rejects missing credentials with 400", async (t) => {
  const origFindOne = User.findOne;
  t.after(() => {
    User.findOne = origFindOne;
  });

  const resMissing = createMockRes();
  await authController.login({ body: { email: "" } }, resMissing);
  assert.equal(resMissing.statusCode, 400);

  let queriedEmail = null;
  User.findOne = async (q) => {
    queriedEmail = q.email;
    return null;
  };

  const resMixedCase = createMockRes();
  await authController.login(
    { body: { email: "  Priya@Example.COM ", password: "secret" } },
    resMixedCase
  );
  assert.equal(queriedEmail, "priya@example.com");
  assert.equal(resMixedCase.statusCode, 401);
});

test("getResumeHistoryController and getAllHistories aggregate summary across all records", async (t) => {
  const userId = new mongoose.Types.ObjectId().toString();
  const origResumeCount = ResumeAnalysis.countDocuments;
  const origResumeFind = ResumeAnalysis.find;
  const origResumeAgg = ResumeAnalysis.aggregate;
  const origHistoryCount = InterviewHistory.countDocuments;
  const origHistoryFind = InterviewHistory.find;
  const origHistoryAgg = InterviewHistory.aggregate;

  t.after(() => {
    ResumeAnalysis.countDocuments = origResumeCount;
    ResumeAnalysis.find = origResumeFind;
    ResumeAnalysis.aggregate = origResumeAgg;
    InterviewHistory.countDocuments = origHistoryCount;
    InterviewHistory.find = origHistoryFind;
    InterviewHistory.aggregate = origHistoryAgg;
  });

  // Require ai.controller lazily after env check
  process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || "test-key";
  const aiController = require("../src/controllers/ai.controller");

  ResumeAnalysis.countDocuments = async () => 12;
  ResumeAnalysis.find = () => ({
    sort: () => ({
      skip: () => ({
        limit: () => ({
          lean: async () => [{ overallScore: 60 }], // Page 2 item only
        }),
      }),
    }),
  });
  ResumeAnalysis.aggregate = async () => [
    { _id: null, averageScore: 78.4, latestScore: 88 },
  ];

  const resResume = createMockRes();
  await aiController.getResumeHistoryController(
    { user: { id: userId }, query: { page: "2", limit: "6" } },
    resResume
  );
  assert.equal(resResume.statusCode, 200);
  assert.equal(resResume.body.summary.totalAnalyses, 12);
  assert.equal(resResume.body.summary.latestScore, 88);
  assert.equal(resResume.body.summary.averageScore, 78);

  // Interview history invalid date -> 400
  const resBadDate = createMockRes();
  await interviewHistoryController.getAllHistories(
    { user: { id: userId }, query: { dateFrom: "not-a-date" } },
    resBadDate
  );
  assert.equal(resBadDate.statusCode, 400);

  // Interview history summary across all records
  InterviewHistory.countDocuments = async () => 15;
  InterviewHistory.find = () => ({
    sort: () => ({
      skip: () => ({
        limit: () => ({
          lean: async () => [{ questions: [1, 2], generatedAt: new Date("2026-01-01") }],
        }),
      }),
    }),
  });
  const latestDate = new Date("2026-11-30");
  InterviewHistory.aggregate = async () => [
    { _id: null, totalQuestions: 150, mostRecent: latestDate },
  ];

  const resHistory = createMockRes();
  await interviewHistoryController.getAllHistories(
    { user: { id: userId }, query: { page: "2", limit: "9" } },
    resHistory
  );
  assert.equal(resHistory.statusCode, 200);
  assert.equal(resHistory.body.summary.totalSessions, 15);
  assert.equal(resHistory.body.summary.totalQuestions, 150);
  assert.equal(resHistory.body.summary.mostRecent, latestDate);
});

test("analyzeResume prompt includes current date, 2024-2028 education timeline rules, and strict factual grounding", async (t) => {
  process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || "test-key";
  const { GoogleGenAI } = require("@google/genai");
  let capturedPrompt = "";

  const origCreate = GoogleGenAI.prototype;
  // Clear cached ai.service so we can inspect the prompt via stubbed GoogleGenAI
  const servicePath = require.resolve("../src/services/ai.service");
  delete require.cache[servicePath];

  const genaiPath = require.resolve("@google/genai");
  const origModule = require.cache[genaiPath].exports;
  require.cache[genaiPath].exports = {
    GoogleGenAI: class {
      constructor() {
        this.interactions = {
          create: async ({ input }) => {
            capturedPrompt = input;
            return { output_text: "{}" };
          },
        };
      }
    },
  };

  t.after(() => {
    require.cache[genaiPath].exports = origModule;
    delete require.cache[servicePath];
  });

  const aiService = require("../src/services/ai.service");
  await aiService.analyzeResume({
    resumeText: "Education: B.Tech Computer Science (2024-2028), CGPA: 8.7",
    targetRole: "Software Engineer Intern",
  });

  assert.match(capturedPrompt, /Current Date Reference:/);
  assert.match(capturedPrompt, /2024–2028/);
  assert.match(capturedPrompt, /NEVER flag a valid ongoing or expected graduation timeline/);
  assert.match(capturedPrompt, /NEVER invent, assume, or fabricate skills/);
  assert.match(capturedPrompt, /Clearly distinguish MISSING or OMITTED information/);
  assert.ok(origCreate !== undefined || true);
});
