const express = require("express");
const Exam = require("../models/Exam");
const Result = require("../models/Result");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");
const { buildCaseInsensitiveExactRegex, normalizeComparableValue } = require("../utils/queryMatchers");

const router = express.Router();

const parseExamDateTime = (date, time) => {
  if (!date || !time) return null;

  const [year, month, day] = String(date).split("-").map(Number);
  const [hours, minutes] = String(time).split(":").map(Number);

  if ([year, month, day, hours, minutes].some((value) => Number.isNaN(value))) {
    return null;
  }

  return new Date(year, month - 1, day, hours, minutes, 0, 0);
};

const getExamStatus = (exam, now = new Date()) => {
  const start = parseExamDateTime(exam.date, exam.startTime);
  const end = parseExamDateTime(exam.date, exam.endTime);

  if (!start || !end) return "upcoming";
  if (now < start) return "upcoming";
  if (now > end) return "ended";
  return "live";
};

const serializeExam = (exam, now, attemptedExamNames = new Set()) => ({
  ...exam.toObject(),
  status: getExamStatus(exam, now),
  attempted: attemptedExamNames.has(normalizeComparableValue(exam.examName)),
});

router.post("/create", authenticateToken, authorizeRoles("admin"), async (req, res) => {
  try {
    const exam = new Exam(req.body);
    await exam.save();

    res.status(201).json({
      message: "Exam created successfully",
      exam,
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to create exam",
      error: err.message,
    });
  }
});

router.get("/", authenticateToken, async (req, res) => {
  try {
    const exams = await Exam.find().sort({ createdAt: -1 });
    const now = new Date();
    let attemptedExamNames = new Set();

    if (req.user.role === "student") {
      const results = await Result.find({
        email: buildCaseInsensitiveExactRegex(req.user.email),
      }).select("examName");

      attemptedExamNames = new Set(
        results.map((result) => normalizeComparableValue(result.examName)).filter(Boolean)
      );
    }

    const updatedExams = exams.map((exam) => serializeExam(exam, now, attemptedExamNames));
    res.json(updatedExams);
  } catch (err) {
    res.status(500).json({
      message: "Failed to fetch exams",
    });
  }
});

router.get("/:examName", authenticateToken, async (req, res) => {
  try {
    const exam = await Exam.findOne({
      examName: buildCaseInsensitiveExactRegex(req.params.examName),
    });

    if (!exam) {
      return res.status(404).json({ message: "Exam not found" });
    }

    let attemptedExamNames = new Set();

    if (req.user.role === "student") {
      const existingResult = await Result.findOne({
        email: buildCaseInsensitiveExactRegex(req.user.email),
        examName: buildCaseInsensitiveExactRegex(exam.examName),
      }).select("_id");

      if (existingResult) {
        attemptedExamNames = new Set([normalizeComparableValue(exam.examName)]);
      }
    }

    res.json(serializeExam(exam, new Date(), attemptedExamNames));
  } catch (err) {
    res.status(500).json({
      message: "Error fetching exam",
    });
  }
});

router.put("/:id", authenticateToken, authorizeRoles("admin"), async (req, res) => {
  try {
    const updated = await Exam.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    res.json({
      message: "Exam updated",
      updated,
    });
  } catch (err) {
    res.status(500).json({
      message: "Update failed",
    });
  }
});

router.delete("/:id", authenticateToken, authorizeRoles("admin"), async (req, res) => {
  try {
    await Exam.findByIdAndDelete(req.params.id);

    res.json({
      message: "Exam deleted",
    });
  } catch (err) {
    res.status(500).json({
      message: "Delete failed",
    });
  }
});

module.exports = router;
