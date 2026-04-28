import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./App.css";
import { API_BASE } from "./utils/api";

function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    age: "",
    email: "",
    password: "",
    role: "student",
  });
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const validateForm = () => {
    const { email, password, firstName, lastName, age } = form;
    const normalizedEmail = email.trim().toLowerCase();

    if (!email || !password || !firstName || !lastName || !age) {
      alert("Please fill all fields.");
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;
    if (!emailRegex.test(normalizedEmail)) {
      alert("Please enter a valid email address like name@example.com.");
      return false;
    }

    return true;
  };

  const requestOtp = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_BASE}/api/auth/request-register-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: `${form.firstName} ${form.lastName}`.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
          role: form.role,
          age: form.age,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "Failed to send OTP");
      }

      setOtpSent(true);
      alert(data.message || "OTP sent successfully");
    } catch (error) {
      alert(error.message || "Server error");
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async () => {
    if (!otp.trim()) {
      alert("Enter the OTP sent to your email.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_BASE}/api/auth/verify-register-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: form.email.trim().toLowerCase(),
          otp: otp.trim(),
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "Signup failed");
      }

      alert(data.message || "Signup successful");
      navigate("/");
    } catch (error) {
      alert(error.message || "Server error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="centered login-shell">
      <div className="login-panel register-panel">
        <div className="login-brand">
          <p className="login-kicker">Create Access</p>
          <h2>Register your portal account</h2>
          <p className="login-copy">
            Student accounts activate after OTP verification. Faculty accounts also need admin
            approval before login. Admin access is reserved for the configured owner account.
          </p>
        </div>

        <label>Role</label>
        <select name="role" value={form.role} onChange={handleChange} disabled={otpSent}>
          <option value="student">Student</option>
          <option value="faculty">Faculty</option>
        </select>

        <label>First Name</label>
        <input name="firstName" value={form.firstName} onChange={handleChange} disabled={otpSent} />

        <label>Last Name</label>
        <input name="lastName" value={form.lastName} onChange={handleChange} disabled={otpSent} />

        <label>Age</label>
        <input type="number" name="age" value={form.age} onChange={handleChange} disabled={otpSent} />

        <label>Email</label>
        <input type="email" name="email" value={form.email} onChange={handleChange} disabled={otpSent} />

        <label>Password</label>
        <input type="password" name="password" value={form.password} onChange={handleChange} disabled={otpSent} />

        {!otpSent && (
          <button className="btn login-submit" onClick={requestOtp} disabled={loading}>
            {loading ? "Sending OTP..." : "Send OTP"}
          </button>
        )}

        {otpSent && (
          <>
            <label>Enter OTP</label>
            <input
              type="text"
              value={otp}
              onChange={(event) => setOtp(event.target.value)}
              placeholder="6-digit code"
            />

            <button className="btn login-submit" onClick={handleSignup} disabled={loading}>
              {loading ? "Verifying..." : "Verify OTP and Sign Up"}
            </button>

            <button
              className="btn ghost login-submit"
              onClick={() => {
                setOtpSent(false);
                setOtp("");
              }}
              disabled={loading}
            >
              Edit Email
            </button>
          </>
        )}

        <p className="login-footer-text">
          Already have an account? <span onClick={() => navigate("/")}>Login</span>
        </p>
      </div>
    </div>
  );
}

export default Register;
