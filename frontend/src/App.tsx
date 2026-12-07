import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { AuthScreen } from "./components/AuthScreen";
import { ClauseGuardLogo } from "./components/ClauseGuardLogo";
import { UserWorkspace } from "./components/UserWorkspace";
import {
  AdminWorkspace,
  type SessionActivityLog,
} from "./components/AdminWorkspace";

const API_BASE = "http://localhost:5001";

interface SessionUser {
  sessionId: string;
  role: "user" | "admin";
  name: string;
  email: string;
}

function normalizeSessionRow(
  raw: Record<string, unknown>,
  fallbackId?: string
): SessionActivityLog {
  const id = String(
    raw.id ?? raw.sessionId ?? raw.session_token ?? fallbackId ?? Date.now()
  );
  const rawStatus = String(raw.status ?? "Active");
  const hasLogout =
    Boolean(raw.logoutTime) &&
    String(raw.logoutTime).trim() !== "" &&
    String(raw.logoutTime).trim() !== "—";
  const hasDbLogout =
    Boolean(raw.logout_time) && String(raw.logout_time).trim() !== "";

  const formattedLogout = hasLogout
    ? String(raw.logoutTime)
    : hasDbLogout
    ? new Date(String(raw.logout_time)).toLocaleTimeString()
    : "—";

  const status: "Active" | "Logged Out" =
    rawStatus.toLowerCase().includes("out") || formattedLogout !== "—"
      ? "Logged Out"
      : "Active";

  const featuresRaw = raw.featuresUsed ?? raw.features_used ?? [];
  let featuresUsed: string[] = [];
  if (Array.isArray(featuresRaw)) {
    featuresUsed = featuresRaw.map(String);
  } else if (typeof featuresRaw === "string" && featuresRaw.trim()) {
    try {
      const parsed = JSON.parse(featuresRaw);
      featuresUsed = Array.isArray(parsed) ? parsed.map(String) : [featuresRaw];
    } catch {
      featuresUsed = featuresRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }

  const loginRaw = raw.loginTime ?? raw.login_time;
  let loginTime = "Just now";
  if (typeof loginRaw === "string" && loginRaw.trim()) {
    const parsedDate = new Date(loginRaw);
    loginTime = Number.isNaN(parsedDate.getTime())
      ? loginRaw
      : parsedDate.toLocaleTimeString();
  }

  return {
    id,
    userName: String(raw.userName ?? raw.user_name ?? raw.name ?? "User"),
    email: String(raw.email ?? ""),
    role: raw.role === "admin" ? "admin" : "user",
    status,
    loginTime,
    logoutTime: formattedLogout,
    featuresUsed,
  };
}

export function App() {
  const [session, setSession] = useState<SessionUser | null>(null);
  const [activityLogs, setActivityLogs] = useState<SessionActivityLog[]>([]);

  const fetchBackendSessions = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/sessions`);
      if (!res.ok) return;
      const data = await res.json();
      const list = Array.isArray(data?.sessions)
        ? data.sessions
        : Array.isArray(data)
        ? data
        : [];

      if (list.length > 0) {
        const normalized = list.map(
          (item: Record<string, unknown>, idx: number) =>
            normalizeSessionRow(item, `srv-${idx}`)
        );

        setActivityLogs((prev) => {
          const byId = new Map<string, SessionActivityLog>();
          for (const row of prev) {
            byId.set(row.id, row);
          }
          for (const srvRow of normalized) {
            const existing = byId.get(srvRow.id);
            if (existing) {
              const mergedLogout =
                srvRow.logoutTime !== "—"
                  ? srvRow.logoutTime
                  : existing.logoutTime;
              const mergedStatus: "Active" | "Logged Out" =
                srvRow.status === "Logged Out" ||
                existing.status === "Logged Out" ||
                mergedLogout !== "—"
                  ? "Logged Out"
                  : "Active";
              byId.set(srvRow.id, {
                ...existing,
                ...srvRow,
                status: mergedStatus,
                logoutTime: mergedLogout,
                featuresUsed: Array.from(
                  new Set([...existing.featuresUsed, ...srvRow.featuresUsed])
                ),
              });
            } else {
              byId.set(srvRow.id, srvRow);
            }
          }
          return Array.from(byId.values());
        });
      }
    } catch {
      // Keep local session logs when backend is offline
    }
  }, []);

  useEffect(() => {
    if (session?.role === "admin") {
      fetchBackendSessions();
    }
  }, [session, fetchBackendSessions]);

  const handleLoginSuccess = (user: {
    sessionToken?: string;
    role: "user" | "admin";
    name: string;
    email: string;
  }) => {
    const newSessionId =
      user.sessionToken ||
      `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const nowTime = new Date().toLocaleTimeString();

    setSession({
      sessionId: newSessionId,
      role: user.role,
      name: user.name,
      email: user.email,
    });

    setActivityLogs((prev) => [
      {
        id: newSessionId,
        userName: user.name,
        email: user.email,
        role: user.role,
        status: "Active",
        loginTime: nowTime,
        logoutTime: "—",
        featuresUsed:
          user.role === "user"
            ? ["Contract / Text Scanner", "English & Hindi Summary"]
            : ["Admin Session Monitor"],
      },
      ...prev,
    ]);
  };

  const handleFeatureUsed = useCallback(
    async (featureName: string) => {
      if (!session) return;
      setActivityLogs((prev) =>
        prev.map((row) =>
          row.id === session.sessionId && !row.featuresUsed.includes(featureName)
            ? { ...row, featuresUsed: [...row.featuresUsed, featureName] }
            : row
        )
      );

      try {
        await fetch(`${API_BASE}/api/sessions/feature`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionToken: session.sessionId,
            sessionId: session.sessionId,
            email: session.email,
            featureName,
          }),
        });
      } catch {
        // Keep local update if backend is unreachable
      }
    },
    [session]
  );

  const handleLogout = async () => {
    if (!session) return;
    const logoutNow = new Date().toLocaleTimeString();
    const tokenToClose = session.sessionId;
    const userEmailToClose = session.email;

    setActivityLogs((prev) =>
      prev.map((row) => {
        const matchesSession =
          row.id === tokenToClose ||
          (row.email.toLowerCase() === userEmailToClose.toLowerCase() &&
            row.status === "Active");
        return matchesSession
          ? { ...row, status: "Logged Out", logoutTime: logoutNow }
          : row;
      })
    );
    setSession(null);

    try {
      await fetch(`${API_BASE}/api/auth/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionToken: tokenToClose,
          sessionId: tokenToClose,
          email: userEmailToClose,
          logoutTime: logoutNow,
        }),
      });
    } catch {
      // Ignore if backend is offline
    }
  };

  if (!session) {
    return <AuthScreen onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div
      style={{
        position: "relative",
        minHeight: "100vh",
        overflowX: "clip",
        backgroundColor: "var(--bg-page)",
        backgroundImage:
          "radial-gradient(circle at 10% 12%, rgba(217, 229, 198, 0.55) 0%, transparent 38%), radial-gradient(circle at 90% 14%, rgba(235, 222, 200, 0.72) 0%, transparent 42%), linear-gradient(180deg, #FAF6EE 0%, #F3E8D8 100%)",
        padding: "26px 20px 56px",
        color: "#2E1A10",
      }}
    >
      {/* Classy Left Side Architectural Hairline & Accent */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          left: "28px",
          top: "44px",
          bottom: "44px",
          width: "64px",
          pointerEvents: "none",
          zIndex: 0,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          alignItems: "center",
          opacity: 0.55,
        }}
      >
        <div
          style={{
            width: "12px",
            height: "12px",
            borderRadius: "2px",
            border: "1.5px solid #5C3A28",
            backgroundColor: "#DCE8C8",
            transform: "rotate(45deg)",
          }}
        />
        <motion.div
          animate={{ scaleY: [0.92, 1, 0.92] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          style={{
            width: "1px",
            flex: 1,
            margin: "16px 0",
            background:
              "linear-gradient(180deg, rgba(92,58,40,0.45) 0%, rgba(94,113,58,0.45) 50%, rgba(92,58,40,0.15) 100%)",
          }}
        />
        <div
          style={{
            width: "18px",
            height: "18px",
            borderRadius: "999px",
            border: "1.5px solid #5E713A",
            backgroundColor: "#EFE3D0",
          }}
        />
      </div>

      {/* Classy Right Side Architectural Hairline & Accent */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          right: "28px",
          top: "44px",
          bottom: "44px",
          width: "64px",
          pointerEvents: "none",
          zIndex: 0,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          alignItems: "center",
          opacity: 0.55,
        }}
      >
        <div
          style={{
            width: "18px",
            height: "18px",
            borderRadius: "999px",
            border: "1.5px solid #5E713A",
            backgroundColor: "#EFE3D0",
          }}
        />
        <motion.div
          animate={{ scaleY: [1, 0.92, 1] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          style={{
            width: "1px",
            flex: 1,
            margin: "16px 0",
            background:
              "linear-gradient(180deg, rgba(92,58,40,0.15) 0%, rgba(94,113,58,0.45) 50%, rgba(92,58,40,0.45) 100%)",
          }}
        />
        <div
          style={{
            width: "12px",
            height: "12px",
            borderRadius: "2px",
            border: "1.5px solid #5C3A28",
            backgroundColor: "#DCE8C8",
            transform: "rotate(45deg)",
          }}
        />
      </div>

      <div
        style={{
          position: "relative",
          zIndex: 1,
          maxWidth: "1040px",
          margin: "0 auto",
        }}
      >
        <header
          style={{
            backgroundColor: "#FFFDF9",
            border: "1.5px solid #D5C3AA",
            borderRadius: "20px",
            padding: "18px 24px",
            marginBottom: "24px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "14px",
            boxShadow: "0 10px 28px rgba(46, 26, 16, 0.08)",
          }}
        >
          <ClauseGuardLogo size={52} showText={true} />

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >
            <span
              style={{
                fontSize: "1rem",
                color: "#2E1A10",
                backgroundColor: "#EFE3D0",
                border: "1px solid #D5C3AA",
                padding: "7px 14px",
                borderRadius: "10px",
                fontWeight: 700,
              }}
            >
              {session.name} • {session.role === "admin" ? "Admin" : "User"}
            </span>

            <button
              type="button"
              onClick={handleLogout}
              style={{
                padding: "9px 17px",
                borderRadius: "10px",
                border: "1px solid #4A5B2A",
                backgroundColor: "#5E713A",
                color: "#FFFDF9",
                fontWeight: 700,
                fontSize: "0.98rem",
                cursor: "pointer",
                boxShadow: "0 4px 12px rgba(46, 26, 16, 0.12)",
              }}
            >
              Log Out
            </button>
          </div>
        </header>

        {session.role === "admin" ? (
          <AdminWorkspace
            adminEmail={session.email}
            logs={activityLogs}
            onRefresh={fetchBackendSessions}
          />
        ) : (
          <UserWorkspace
            userName={session.name}
            userEmail={session.email}
            onFeatureUsed={handleFeatureUsed}
          />
        )}
      </div>
    </div>
  );
}

export default App;