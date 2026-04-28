const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { validateEmail } = require("../utils/emailValidation");

const userSchema = new mongoose.Schema(
  {
    // ================= BASIC =================
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      validate: {
        validator: (value) => !validateEmail(value).error,
        message: "Please enter a valid email address",
      },
    },

    password: {
      type: String,
      required: true,
    },

    // ================= ROLE =================
    role: {
      type: String,
      enum: ["student", "admin", "faculty"],
      default: "student",
    },

    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: function () {
        return this.role === "faculty" ? "pending" : "approved";
      },
    },

    approvalReviewedAt: {
      type: Date,
      default: null,
    },

    approvalReviewedBy: {
      type: String,
      default: "",
    },

    // ================= PROFILE =================
    college: {
      type: String,
      default: "",
    },

    branch: {
      type: String,
      default: "",
    },

    year: {
      type: String,
      default: "",
    },

    // ================= STATUS =================
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// ================= 🔐 HASH PASSWORD =================
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// ================= 🔐 COMPARE PASSWORD =================
userSchema.methods.comparePassword = async function (enteredPassword) {
  try {
    return await bcrypt.compare(enteredPassword, this.password);
  } catch {
    return false;
  }
};

module.exports = mongoose.model("User", userSchema);
