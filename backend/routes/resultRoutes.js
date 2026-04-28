const express = require("express");
const Result = require("../models/Result");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");
const { analyzePlagiarismMatches } = require("../utils/plagiarism");
const { buildCaseInsensitiveExactRegex } = require("../utils/queryMatchers");

const router = express.Router();

router.post("/add", authenticateToken, async (req, res) => {
  try {
    if (
      req.user.role === "student" &&
      String(req.body.email || "").toLowerCase() !== String(req.user.email || "").toLowerCase()
    ) {
      return res.status(403).json({ message: "Students can only save their own results" });
    }

    const payload = {
      ...req.body,
      email: req.user.role === "student" ? req.user.email : req.body.email,
      codingSubmissions: Array.isArray(req.body.codingSubmissions) ? req.body.codingSubmissions : [],
      codingDetails: Array.isArray(req.body.codingDetails) ? req.body.codingDetails : [],
      proctoringSummary: req.body.proctoringSummary || {},
    };

    const incidents = Array.isArray(payload.proctoringSummary.incidents)
      ? payload.proctoringSummary.incidents
      : [];
    const riskScore = Number(payload.proctoringSummary.riskScore || 0);

    payload.proctoringSummary = {
      riskScore,
      warnings: Number(payload.proctoringSummary.warnings ?? incidents.length),
      riskLevel: payload.proctoringSummary.riskLevel,
      cameraStatus: payload.proctoringSummary.cameraStatus || "unknown",
      faceStatus: payload.proctoringSummary.faceStatus || "unavailable",
      detectorSupported: Boolean(payload.proctoringSummary.detectorSupported),
      phoneStatus: payload.proctoringSummary.phoneStatus || "unavailable",
      phoneCount: Number(payload.proctoringSummary.phoneCount || 0),
      eventCounts: payload.proctoringSummary.eventCounts || {},
      incidents,
    };

    payload.warnings = payload.proctoringSummary.warnings;
    payload.isMalpractice =
      Boolean(req.body.isMalpractice) ||
      riskScore >= 60 ||
      payload.proctoringSummary.faceStatus === "multiple-faces" ||
      payload.proctoringSummary.cameraStatus === "denied" ||
      payload.proctoringSummary.phoneStatus === "phone-detected";

    if (req.user.role === "student") {
      const existingResult = await Result.findOne({
        email: buildCaseInsensitiveExactRegex(req.user.email),
        examName: buildCaseInsensitiveExactRegex(payload.examName),
      }).sort({ createdAt: -1 });

      if (existingResult) {
        return res.json({
          message: "Result already saved for this exam",
          duplicate: true,
          result: existingResult,
        });
      }
    }

    const result = new Result(payload);
    await result.save();

    res.status(201).json({
      message: "Result saved successfully",
      result,
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to save result",
      error: err.message,
    });
  }
});

router.get("/", authenticateToken, authorizeRoles("admin", "faculty"), async (req, res) => {
  try {
    const results = await Result.find().sort({ createdAt: -1 });
    res.json(results);
  } catch (err) {
    res.status(500).json({
      message: "Failed to fetch results",
    });
  }
});

router.get("/user/:email", authenticateToken, async (req, res) => {
  try {
    const targetEmail = String(req.params.email || "").toLowerCase();
    const requesterEmail = String(req.user.email || "").toLowerCase();

    if (req.user.role === "student" && targetEmail !== requesterEmail) {
      return res.status(403).json({ message: "Students can only view their own results" });
    }

    const resolvedEmail = req.user.role === "student" ? requesterEmail : targetEmail;

    if (!resolvedEmail) {
      return res.status(400).json({ message: "Email is required" });
    }

    const results = await Result.find({
      email: buildCaseInsensitiveExactRegex(resolvedEmail),
    }).sort({ createdAt: -1 });

    res.json(results);
  } catch (err) {
    res.status(500).json({
      message: "Failed to fetch user results",
    });
  }
});

router.get("/exam/:examName", authenticateToken, authorizeRoles("admin", "faculty"), async (req, res) => {
  try {
    const results = await Result.find({
      examName: buildCaseInsensitiveExactRegex(req.params.examName),
    }).sort({ score: -1 });

    res.json(results);
  } catch (err) {
    res.status(500).json({
      message: "Failed to fetch exam results",
    });
  }
});

router.get("/analytics/:examName", authenticateToken, authorizeRoles("admin", "faculty"), async (req, res) => {
  try {
    const results = await Result.find({
      examName: buildCaseInsensitiveExactRegex(req.params.examName),
    });

    if (!results.length) {
      return res.json({
        avgScore: 0,
        highest: 0,
        lowest: 0,
        totalStudents: 0,
      });
    }

    let totalScore = 0;
    let highest = -Infinity;
    let lowest = Infinity;

    results.forEach((result) => {
      totalScore += result.score;
      if (result.score > highest) highest = result.score;
      if (result.score < lowest) lowest = result.score;
    });

    const avgScore = (totalScore / results.length).toFixed(2);

    res.json({
      avgScore,
      highest,
      lowest,
      totalStudents: results.length,
    });
  } catch (err) {
    res.status(500).json({
      message: "Analytics error",
    });
  }
});

router.get("/insights/:examName", authenticateToken, authorizeRoles("admin", "faculty"), async (req, res) => {
  try {
    const results = await Result.find({
      examName: buildCaseInsensitiveExactRegex(req.params.examName),
    }).sort({ createdAt: -1 });

    const plagiarismMatches = analyzePlagiarismMatches(results);
    const eventTotals = {};
    let riskTotal = 0;
    let flaggedAttempts = 0;

    results.forEach((result) => {
      const riskScore = Number(result.proctoringSummary?.riskScore || 0);
      riskTotal += riskScore;

      if (result.isMalpractice || riskScore >= 60) {
        flaggedAttempts += 1;
      }

      const eventCounts = result.proctoringSummary?.eventCounts || {};
      Object.entries(eventCounts).forEach(([eventName, count]) => {
        eventTotals[eventName] = (eventTotals[eventName] || 0) + Number(count || 0);
      });
    });

    const topRiskAttempts = results
      .map((result) => ({
        id: result._id?.toString?.() || "",
        email: result.email,
        score: result.score,
        total: result.total,
        submittedAt: result.submittedAt,
        riskScore: Number(result.proctoringSummary?.riskScore || 0),
        riskLevel: result.proctoringSummary?.riskLevel || "low",
        warnings: Number(result.proctoringSummary?.warnings ?? result.warnings ?? 0),
        cameraStatus: result.proctoringSummary?.cameraStatus || "unknown",
        faceStatus: result.proctoringSummary?.faceStatus || "unavailable",
        phoneStatus: result.proctoringSummary?.phoneStatus || "unavailable",
        phoneCount: Number(result.proctoringSummary?.phoneCount || 0),
        incidents: (result.proctoringSummary?.incidents || []).slice(0, 5),
      }))
      .sort((left, right) => right.riskScore - left.riskScore)
      .slice(0, 8);

    res.json({
      summary: {
        totalAttempts: results.length,
        averageRiskScore: results.length ? Number((riskTotal / results.length).toFixed(2)) : 0,
        flaggedAttempts,
        plagiarismPairs: plagiarismMatches.filter((match) => match.flagged).length,
      },
      eventTotals,
      topRiskAttempts,
      plagiarismMatches,
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to build exam insights",
    });
  }
});

router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const result = await Result.findById(req.params.id);

    if (!result) {
      return res.status(404).json({ message: "Result not found" });
    }

    if (
      req.user.role === "student" &&
      String(result.email || "").toLowerCase() !== String(req.user.email || "").toLowerCase()
    ) {
      return res.status(403).json({ message: "Students can only view their own results" });
    }

    res.json(result);
  } catch (err) {
    res.status(500).json({
      message: "Error fetching result",
    });
  }
});

router.delete("/:id", authenticateToken, authorizeRoles("admin", "faculty"), async (req, res) => {
  try {
    await Result.findByIdAndDelete(req.params.id);

    res.json({
      message: "Result deleted",
    });
  } catch (err) {
    res.status(500).json({
      message: "Delete failed",
    });
  }
});

module.exports = router;
