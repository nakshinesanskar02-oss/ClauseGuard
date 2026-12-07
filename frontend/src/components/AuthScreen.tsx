import React, { useState } from "react";
import { motion } from "framer-motion";
import { Shield, UserCheck, Lock, Mail, User } from "lucide-react";
import { ClauseGuardLogo } from "./ClauseGuardLogo";

const API_BASE = "http://localhost:5001";

interface AuthScreenProps {
  onLoginSuccess: (user: {
    sessionToken?: string;
    role: "user" | "admin";
    name: string;
    email: string;
  }) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLoginSuccess }) => {
  const [roleTab, setRoleTab] = useState<"user" | "admin">("user");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const switchRoleTab = (nextRole: "user" | "admin") => {
    setRoleTab(nextRole);
    setErrorMsg("");
    setName("");
    setEmail("");
    setPassword("");
    if (nextRole === "admin") {
      setAuthMode("login");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();

    if (!trimmedEmail || !trimmedPassword) {
      setErrorMsg("Enter your email and password.");
      return;
    }

    if (roleTab === "user" && authMode === "signup" && !name.trim()) {
      setErrorMsg("Enter your name.");
      return;
    }

    setLoading(true);

    try {
      const endpoint =
        roleTab === "admin"
          ? `${API_BASE}/api/auth/admin/login`
          : authMode === "signup"
          ? `${API_BASE}/api/auth/signup`
          : `${API_BASE}/api/auth/login`;

      const payload =
        roleTab === "admin"
          ? { email: trimmedEmail, password: trimmedPassword }
          : authMode === "signup"
          ? { name: name.trim(), email: trimmedEmail, password: trimmedPassword }
          : { email: trimmedEmail, password: trimmedPassword };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || data?.ok === false) {
        setErrorMsg(
          data?.message || data?.error || "Authentication failed. Check your details."
        );
        setLoading(false);
        return;
      }

      const resolvedUser = data?.user || data;
      onLoginSuccess({
        sessionToken: data?.sessionToken || resolvedUser?.sessionToken,
        role: roleTab,
        name:
          resolvedUser?.name ||
          name.trim() ||
          (roleTab === "admin" ? "Admin" : trimmedEmail.split("@")[0]),
        email: resolvedUser?.email || trimmedEmail,
      });
    } catch {
      setErrorMsg("Cannot reach server. Please ensure the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: "relative",
        minHeight: "100vh",
        backgroundColor: "var(--bg-page)",
        backgroundImage:
          "radial-gradient(circle at 15% 15%, rgba(217, 229, 198, 0.58) 0%, transparent 40%), radial-gradient(circle at 85% 20%, rgba(235, 222, 200, 0.72) 0%, transparent 42%), linear-gradient(180deg, #FAF6EE 0%, #F3E8D8 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "28px 18px",
        color: "#2E1A10",
        fontFamily: "'Times New Roman', Times, serif",
      }}
    >
      {/* Left & Right Subtle Vertical Hairpins */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          top: "10vh",
          bottom: "10vh",
          left: "26px",
          width: "2px",
          borderRadius: "2px",
          background:
            "linear-gradient(180deg, transparent 0%, #9E7E56 22%, #5E713A 50%, #9E7E56 78%, transparent 100%)",
          opacity: 0.65,
          pointerEvents: "none",
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          top: "10vh",
          bottom: "10vh",
          right: "26px",
          width: "2px",
          borderRadius: "2px",
          background:
            "linear-gradient(180deg, transparent 0%, #9E7E56 22%, #5E713A 50%, #9E7E56 78%, transparent 100%)",
          opacity: 0.65,
          pointerEvents: "none",
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        style={{
          width: "100%",
          maxWidth: "460px",
          backgroundColor: "#FFFDF9",
          border: "1.5px solid #D5C3AA",
          borderRadius: "20px",
          padding: "28px 26px",
          boxShadow: "0 14px 34px rgba(46, 26, 16, 0.09)",
        }}
      >
        <div style={{ marginBottom: "22px" }}>
          <ClauseGuardLogo size={48} showText={true} />
        </div>

        {/* User & Admin Panel Tabs */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "8px",
            backgroundColor: "#F3E8D8",
            padding: "6px",
            borderRadius: "12px",
            border: "1px solid #D5C3AA",
            marginBottom: "18px",
          }}
        >
          <button
            type="button"
            onClick={() => switchRoleTab("user")}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "7px",
              padding: "9px 12px",
              borderRadius: "9px",
              border: "none",
              cursor: "pointer",
              fontWeight: 700,
              fontSize: "0.98rem",
              backgroundColor: roleTab === "user" ? "#5E713A" : "transparent",
              color: roleTab === "user" ? "#FFFDF9" : "#2E1A10",
            }}
          >
            <UserCheck size={17} />
            User Panel
          </button>

          <button
            type="button"
            onClick={() => switchRoleTab("admin")}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "7px",
              padding: "9px 12px",
              borderRadius: "9px",
              border: "none",
              cursor: "pointer",
              fontWeight: 700,
              fontSize: "0.98rem",
              backgroundColor: roleTab === "admin" ? "#5E713A" : "transparent",
              color: roleTab === "admin" ? "#FFFDF9" : "#2E1A10",
            }}
          >
            <Shield size={17} />
            Admin Panel
          </button>
        </div>

        {roleTab === "user" && (
          <div
            style={{
              display: "flex",
              gap: "14px",
              marginBottom: "16px",
              borderBottom: "1px solid #E5D8C5",
              paddingBottom: "8px",
            }}
          >
            <button
              type="button"
              onClick={() => {
                setAuthMode("login");
                setErrorMsg("");
              }}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                fontWeight: 700,
                fontSize: "0.98rem",
                color: authMode === "login" ? "#2E1A10" : "#7A5B47",
                textDecoration: authMode === "login" ? "underline" : "none",
                textUnderlineOffset: "5px",
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("signup");
                setErrorMsg("");
              }}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                fontWeight: 700,
                fontSize: "0.98rem",
                color: authMode === "signup" ? "#2E1A10" : "#7A5B47",
                textDecoration: authMode === "signup" ? "underline" : "none",
                textUnderlineOffset: "5px",
              }}
            >
              Create Account
            </button>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          autoComplete="off"
          style={{ display: "flex", flexDirection: "column", gap: "14px" }}
        >
          {roleTab === "user" && authMode === "signup" && (
            <div>
              <label
                htmlFor="clauseguard-name"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "0.96rem",
                  fontWeight: 700,
                  color: "#2E1A10",
                  marginBottom: "6px",
                }}
              >
                <User size={16} />
                Full Name
              </label>
              <input
                id="clauseguard-name"
                name="clauseguard_full_name"
                type="text"
                autoComplete="off"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{
                  width: "100%",
                  padding: "11px 13px",
                  borderRadius: "10px",
                  border: "1.5px solid #CBB597",
                  backgroundColor: "#FAF6EE",
                  color: "#2E1A10",
                  fontSize: "1rem",
                  fontWeight: 600,
                  outline: "none",
                }}
              />
            </div>
          )}

          <div>
            <label
              htmlFor={`clauseguard-email-${roleTab}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "0.96rem",
                fontWeight: 700,
                color: "#2E1A10",
                marginBottom: "6px",
              }}
            >
              <Mail size={16} />
              Email
            </label>
            <input
              key={`email-${roleTab}`}
              id={`clauseguard-email-${roleTab}`}
              name={`clauseguard_${roleTab}_email`}
              type="text"
              inputMode="email"
              autoComplete="off"
              placeholder="Enter your mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                width: "100%",
                padding: "11px 13px",
                borderRadius: "10px",
                border: "1.5px solid #CBB597",
                backgroundColor: "#FAF6EE",
                color: "#2E1A10",
                fontSize: "1rem",
                fontWeight: 600,
                outline: "none",
              }}
            />
          </div>

          <div>
            <label
              htmlFor={`clauseguard-password-${roleTab}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "0.96rem",
                fontWeight: 700,
                color: "#2E1A10",
                marginBottom: "6px",
              }}
            >
              <Lock size={16} />
              Password
            </label>
            <input
              key={`password-${roleTab}`}
              id={`clauseguard-password-${roleTab}`}
              name={`clauseguard_${roleTab}_passcode`}
              type="password"
              autoComplete="new-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{
                width: "100%",
                padding: "11px 13px",
                borderRadius: "10px",
                border: "1.5px solid #CBB597",
                backgroundColor: "#FAF6EE",
                color: "#2E1A10",
                fontSize: "1rem",
                fontWeight: 600,
                outline: "none",
              }}
            />
          </div>

          {errorMsg && (
            <div
              style={{
                padding: "10px 12px",
                borderRadius: "10px",
                backgroundColor: "#FDECEC",
                border: "1px solid #EF5350",
                color: "#B71C1C",
                fontSize: "0.94rem",
                fontWeight: 700,
              }}
            >
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: "6px",
              padding: "12px 18px",
              borderRadius: "11px",
              border: "1px solid #3F4F22",
              backgroundColor: "#5E713A",
              color: "#FFFDF9",
              fontWeight: 700,
              fontSize: "1.02rem",
              cursor: loading ? "wait" : "pointer",
              opacity: loading ? 0.75 : 1,
            }}
          >
            {loading
              ? "Please wait..."
              : roleTab === "admin"
              ? "Sign In to Admin Panel"
              : authMode === "signup"
              ? "Create User Account"
              : "Sign In to User Panel"}
          </button>
        </form>
      </motion.div>
    </div>
  );
};