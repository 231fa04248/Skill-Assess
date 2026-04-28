import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./App.css";
import { API_BASE } from "./utils/api";
import { saveSession } from "./utils/auth";

function Login() {
  const navigate = useNavigate();
  const [role, setRole] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const emailInputRef = useRef(null);

  useEffect(() => {
    if (!role) return;

    emailInputRef.current?.focus();
  }, [role]);

  const handleLogin = async () => {
    if (!role || !email || !password) {
      alert("Please select a role and enter both email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
          role,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      saveSession({
        token: data.token,
        user: data.user,
      });

      if (data.user.role === "admin") {
        navigate("/admin-dashboard");
      } else if (data.user.role === "faculty") {
        navigate("/faculty-dashboard");
      } else {
        navigate("/dashboard");
      }
    } catch (error) {
      alert(error.message || "Server not responding");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="centered login-shell">
      <div className="login-panel">
        <div className="login-brand">
          <p className="login-kicker">Secure Contest Portal</p>
          <h2>Sign in to continue</h2>
          <p className="login-copy">
            Use your assigned role to enter the exam workspace with JWT-protected access.
          </p>
        </div>

        {!role && (
          <div className="login-role-grid">
            <button className="login-role-card" type="button" onClick={() => setRole("admin")}>
              <strong>Admin</strong>
              <span>Create exams and manage question banks.</span>
            </button>

            <button className="login-role-card" type="button" onClick={() => setRole("faculty")}>
              <strong>Faculty</strong>
              <span>Review performance and monitor submissions.</span>
            </button>

            <button className="login-role-card accent" type="button" onClick={() => setRole("student")}>
              <strong>Student</strong>
              <span>Enter the contest dashboard and start your exam.</span>
            </button>
          </div>
        )}

        {role && (
          <form
            className="login-form"
            onSubmit={(event) => {
              event.preventDefault();
              handleLogin();
            }}
          >
            <button
              className="btn ghost"
              type="button"
              onClick={() => {
                setRole("");
                setEmail("");
                setPassword("");
              }}
            >
              Back
            </button>

            <h3>{role[0].toUpperCase() + role.slice(1)} Login</h3>

            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              ref={emailInputRef}
              name="email"
              type="email"
              placeholder="name@example.com"
              value={email}
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              onChange={(event) => setEmail(event.target.value)}
            />

            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              name="password"
              type="password"
              placeholder="Enter password"
              value={password}
              autoComplete="current-password"
              onChange={(event) => setPassword(event.target.value)}
            />

            <button className="btn login-submit" type="submit" disabled={loading}>
              {loading ? "Signing in..." : `Login as ${role}`}
            </button>
          </form>
        )}

        <p className="login-footer-text">
          New here? <span onClick={() => navigate("/register")}>Create an account</span>
        </p>
      </div>
    </div>
  );
}

export default Login;
