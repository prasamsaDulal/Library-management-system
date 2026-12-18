
import { useState } from "react";
import { Library, Mail, Lock, Eye, EyeOff } from "lucide-react";
import "./Login.css";

function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  function handleLogin(e) {
    e.preventDefault();

    if (
      email === "admin@gmail.com" &&
      password === "admin123"
    ) {
      onLogin();
    } else {
      setError("Invalid email or password. Please try again.");
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">

        <div className="login-logo">
          <Library size={35} />
        </div>

        <h1>Welcome Back!</h1>
        <p className="login-subtitle">
          Sign in to your Library Management System
        </p>

        <form onSubmit={handleLogin}>
          <label>Email Address</label>
          <div className="login-input">
            <Mail size={18} />
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <label>Password</label>
          <div className="login-input">
            <Lock size={18} />
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {error && <p className="login-error">{error}</p>}

          <button type="submit" className="login-button">
            Sign In
          </button>
        </form>

        <div className="demo-credentials">
          <strong>Demo Login Credentials</strong>
          <p>Email: admin@gmail.com</p>
          <p>Password: admin123</p>
        </div>

        <p className="login-footer">
          Library Management System © 2026
        </p>

      </div>
    </div>
  );
}

export default Login;
