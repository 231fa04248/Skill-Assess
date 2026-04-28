const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema(
  {
    // ================= BASIC =================
    examName: {
      type: String,
      required: true,
      trim: true,
    },

    type: {
      type: String,
      enum: ["mcq", "coding"],
      required: true,
    },

    // ================= MCQ =================
    question: {
      type: String, // question text
    },

    options: {
      type: [String], // MCQ options
    },

    answer: {
      type: String, // correct option
    },

    marks: {
      type: Number,
      default: 1,
    },

    negativeMarks: {
      type: Number,
      default: 0.25,
    },

    // ================= CODING =================
    title: {
      type: String,
    },

    description: {
      type: String,
    },

    inputFormat: {
      type: String,
    },

    outputFormat: {
      type: String,
    },

    constraints: {
      type: String,
    },

    sampleCases: [
      {
        input: String,
        output: String,
      },
    ],

    hiddenCases: [
      {
        input: String,
        output: String,
      },
    ],

    // ================= DIFFICULTY =================
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium",
    },

    // ================= META =================
    createdBy: {
      type: String, // admin email
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Question", questionSchema);