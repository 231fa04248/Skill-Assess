const mongoose = require("mongoose");

const examSchema = new mongoose.Schema(
  {
    // ================= BASIC =================
    examName: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },

    description: {
      type: String,
      default: "",
    },

    createdBy: {
      type: String, // admin email
      required: true,
    },

    // ================= TIMING =================
    date: {
      type: String, // YYYY-MM-DD
      required: true,
    },

    startTime: {
      type: String, // HH:MM
      required: true,
    },

    endTime: {
      type: String, // HH:MM
      required: true,
    },

    duration: {
      type: Number, // minutes
      default: 60,
    },

    // ================= EXAM CONFIG =================
    examType: {
      type: String,
      enum: ["mcq", "coding", "mixed"],
      default: "mixed",
    },

    totalMarks: {
      type: Number,
      default: 0,
    },

    instructions: {
      type: String,
      default: "Do not switch tabs. Do not exit fullscreen.",
    },

    // ================= ANTI-CHEAT =================
    antiCheat: {
      fullscreenRequired: {
        type: Boolean,
        default: true,
      },
      tabSwitchAllowed: {
        type: Boolean,
        default: false,
      },
      maxWarnings: {
        type: Number,
        default: 3,
      },
    },

    // ================= STATUS =================
    status: {
      type: String,
      enum: ["upcoming", "active", "completed"],
      default: "upcoming",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Exam", examSchema);