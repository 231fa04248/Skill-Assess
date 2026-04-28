const express = require("express");
const multer = require("multer");
const Question = require("../models/Question");
const Result = require("../models/Result");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");
const { importQuestionsFromDocument } = require("../utils/questionImport");
const { buildCaseInsensitiveExactRegex } = require("../utils/queryMatchers");

const router = express.Router();
const canManageQuestions = ["admin", "faculty"];
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

const createQuestionHandler = async (req, res) => {
  try {
    const question = new Question(req.body);
    await question.save();

    res.status(201).json({
      message: "Question added successfully",
      question,
    });
  } catch (err) {
    res.status(500).json({
      message: "Failed to add question",
      error: err.message,
    });
  }
};

router.post("/add", authenticateToken, authorizeRoles(...canManageQuestions), createQuestionHandler);
router.post("/", authenticateToken, authorizeRoles(...canManageQuestions), createQuestionHandler);

router.get("/", authenticateToken, authorizeRoles("admin", "faculty"), async (req, res) => {
  try {
    const questions = await Question.find().sort({ createdAt: -1 });
    res.json(questions);
  } catch (err) {
    res.status(500).json({
      message: "Failed to fetch questions",
    });
  }
});

router.get("/exam/:examName", authenticateToken, async (req, res) => {
  try {
    if (req.user.role === "student") {
      const previousAttempt = await Result.findOne({
        email: buildCaseInsensitiveExactRegex(req.user.email),
        examName: buildCaseInsensitiveExactRegex(req.params.examName),
      }).select("_id");

      if (previousAttempt) {
        return res.status(403).json({
          message: "You have already submitted this exam and cannot start it again.",
        });
      }
    }

    const questions = await Question.find({
      examName: req.params.examName,
    });

    res.json(questions);
  } catch (err) {
    res.status(500).json({
      message: "Failed to fetch questions",
    });
  }
});

router.post(
  "/import",
  authenticateToken,
  authorizeRoles(...canManageQuestions),
  upload.single("document"),
  async (req, res) => {
    try {
      const examName = String(req.body?.examName || "").trim();
      const targetType = String(req.body?.targetType || "").trim().toLowerCase();

      if (!examName) {
        return res.status(400).json({ message: "Exam name is required for question import." });
      }

      const importResult = await importQuestionsFromDocument({
        file: req.file,
        targetType,
      });

      const payload = importResult.questions.map((question) => ({
        ...question,
        examName,
        createdBy: req.user.email,
      }));

      const insertedQuestions = await Question.insertMany(payload, { ordered: false });

      return res.status(201).json({
        message: `Imported ${insertedQuestions.length} ${targetType} questions successfully.`,
        importedCount: insertedQuestions.length,
        provider: importResult.provider,
        model: importResult.model,
        questions: insertedQuestions,
      });
    } catch (error) {
      return res.status(error.statusCode || 500).json({
        message: error.message || "Failed to import questions from document.",
      });
    }
  }
);

router.delete("/exam/:examName", authenticateToken, authorizeRoles(...canManageQuestions), async (req, res) => {
  try {
    const result = await Question.deleteMany({
      examName: req.params.examName,
    });

    res.json({
      message: "Questions deleted successfully",
      deletedCount: result.deletedCount,
    });
  } catch (err) {
    res.status(500).json({
      message: "Delete failed",
    });
  }
});

router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);

    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }

    res.json(question);
  } catch (err) {
    res.status(500).json({
      message: "Error fetching question",
    });
  }
});

router.put("/:id", authenticateToken, authorizeRoles(...canManageQuestions), async (req, res) => {
  try {
    const updated = await Question.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    res.json({
      message: "Question updated",
      updated,
    });
  } catch (err) {
    res.status(500).json({
      message: "Update failed",
    });
  }
});

router.delete("/:id", authenticateToken, authorizeRoles(...canManageQuestions), async (req, res) => {
  try {
    await Question.findByIdAndDelete(req.params.id);

    res.json({
      message: "Question deleted",
    });
  } catch (err) {
    res.status(500).json({
      message: "Delete failed",
    });
  }
});

router.post("/bulk", authenticateToken, authorizeRoles(...canManageQuestions), async (req, res) => {
  try {
    const questions = await Question.insertMany(req.body);

    res.status(201).json({
      message: "Bulk questions added",
      questions,
    });
  } catch (err) {
    res.status(500).json({
      message: "Bulk insert failed",
    });
  }
});

module.exports = router;
