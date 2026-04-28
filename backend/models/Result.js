const mongoose = require("mongoose");

const codingDetailSchema = new mongoose.Schema(
  {
    questionId: String,
    title: String,
    language: String,
    passed: Number,
    total: Number,
  },
  { _id: false }
);

const codingSubmissionSchema = new mongoose.Schema(
  {
    questionId: String,
    title: String,
    language: String,
    code: String,
    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const proctorIncidentSchema = new mongoose.Schema(
  {
    type: String,
    message: String,
    severity: Number,
    occurredAt: Date,
  },
  { _id: false }
);

const resultSchema = new mongoose.Schema(
  {
    // ================= USER =================
    email: {
      type: String,
      required: true,
      trim: true,
    },

    // ================= EXAM =================
    examName: {
      type: String,
      required: true,
    },

    // ================= SCORE =================
    score: {
      type: Number,
      required: true,
      default: 0,
    },

    total: {
      type: Number,
      required: true,
      default: 0,
    },

    date: {
      type: String,
      default: "",
    },

    percentage: {
      type: Number,
      default: 0,
    },

    // ================= BREAKDOWN =================
    mcqScore: {
      type: Number,
      default: 0,
    },

    codingScore: {
      type: Number,
      default: 0,
    },

    // ================= CODING DETAILS =================
    codingDetails: [codingDetailSchema],

    codingSubmissions: [codingSubmissionSchema],

    // ================= ANTI-CHEAT =================
    warnings: {
      type: Number,
      default: 0,
    },

    isMalpractice: {
      type: Boolean,
      default: false,
    },

    // ================= STATUS =================
    status: {
      type: String,
      enum: ["completed", "auto-submitted"],
      default: "completed",
    },

    proctoringSummary: {
      riskScore: {
        type: Number,
        default: 0,
      },
      warnings: {
        type: Number,
        default: 0,
      },
      riskLevel: {
        type: String,
        enum: ["low", "medium", "high", "critical"],
        default: "low",
      },
      cameraStatus: {
        type: String,
        default: "unknown",
      },
      faceStatus: {
        type: String,
        default: "unavailable",
      },
      detectorSupported: {
        type: Boolean,
        default: false,
      },
      phoneStatus: {
        type: String,
        default: "unavailable",
      },
      phoneCount: {
        type: Number,
        default: 0,
      },
      eventCounts: {
        type: mongoose.Schema.Types.Mixed,
        default: {},
      },
      incidents: [proctorIncidentSchema],
    },

    // ================= TIME =================
    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// 🔥 Auto-calculate percentage
resultSchema.pre("save", function () {
  if (this.total > 0) {
    this.percentage = ((this.score / this.total) * 100).toFixed(2);
  } else {
    this.percentage = 0;
  }

  if (!this.proctoringSummary) {
    this.proctoringSummary = {};
  }

  const incidents = this.proctoringSummary?.incidents || [];
  const proctorWarnings = this.proctoringSummary?.warnings;
  this.warnings = Number.isFinite(proctorWarnings) ? proctorWarnings : incidents.length;

  if (!this.proctoringSummary?.riskLevel) {
    const score = this.proctoringSummary?.riskScore || 0;
    if (score >= 80) this.proctoringSummary.riskLevel = "critical";
    else if (score >= 55) this.proctoringSummary.riskLevel = "high";
    else if (score >= 30) this.proctoringSummary.riskLevel = "medium";
    else this.proctoringSummary.riskLevel = "low";
  }

});

module.exports = mongoose.model("Result", resultSchema);
