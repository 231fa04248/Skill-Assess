const express = require("express");

const { authenticateToken, authorizeRoles } = require("../middleware/auth");
const { generatePracticeSession } = require("../utils/aiPractice");

const router = express.Router();

router.post(
  "/generate",
  authenticateToken,
  authorizeRoles("student"),
  async (req, res) => {
    try {
      const topic = String(req.body?.topic || "").trim();

      if (topic.length < 3) {
        return res
          .status(400)
          .json({ message: "Enter a topic with at least 3 characters to start practice." });
      }

      if (topic.length > 180) {
        return res
          .status(400)
          .json({ message: "Keep the topic under 180 characters for a focused practice set." });
      }

      const session = await generatePracticeSession({
        topic,
        learnerName: req.user?.name,
      });

      return res.json(session);
    } catch (error) {
      return res.status(error.statusCode || 500).json({
        message: error.message || "Failed to generate AI practice content",
      });
    }
  }
);

module.exports = router;
