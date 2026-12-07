import React from "react";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  Users,
  Activity,
  Clock,
  Database,
  RefreshCw,
} from "lucide-react";

export interface SessionActivityLog {
  id: string;
  userName: string;
  email: string;
  role: "user" | "admin";
  status: "Active" | "Logged Out";
  loginTime: string;
  logoutTime: string;
  featuresUsed: string[];
}

export interface AdminWorkspaceProps {
  adminEmail: string;
  logs: SessionActivityLog[];
  onRefresh?: () => void;
}

export const AdminWorkspace: React.FC<AdminWorkspaceProps> = ({
  adminEmail,
  logs,
  onRefresh,
}) => {
  const activeCount = logs.filter((item) => item.status === "Active").length;
  const totalSessions = logs.length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      style={{ display: "flex", flexDirection: "column", gap: "20px" }}
    >
      <div
        style={{
          backgroundColor: "var(--bg-card)",
          border: "1px solid var(--border-soft)",
          borderRadius: "18px",
          padding: "22px 24px",
          boxShadow: "0 8px 24px rgba(78, 54, 41, 0.06)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
            marginBottom: "6px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <ShieldCheck size={22} color="#5E713A" />
            <h2
              style={{
                fontSize: "1.35rem",
                color: "var(--brown)",
                fontWeight: 700,
              }}
            >
              Admin Live Database &amp; Session Monitor
            </h2>
          </div>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 13px",
                borderRadius: "9px",
                border: "1px solid var(--border-soft)",
                backgroundColor: "var(--bg-pistachio)",
                color: "var(--olive-dark)",
                fontWeight: 700,
                cursor: "pointer",
                fontSize: "0.9rem",
              }}
            >
              <RefreshCw size={15} />
              Refresh Logs
            </button>
          )}
        </div>

        <p style={{ color: "var(--brown-muted)", fontSize: "0.95rem" }}>
          Signed in as database-verified admin ({adminEmail}). Tracks active
          logins, features used, and logout times.
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
            gap: "14px",
            marginTop: "18px",
          }}
        >
          <div
            style={{
              backgroundColor: "var(--bg-pistachio)",
              border: "1px solid var(--border-soft)",
              borderRadius: "12px",
              padding: "14px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "7px",
                color: "#3F4F22",
                fontWeight: 700,
              }}
            >
              <Users size={17} />
              Currently Active
            </div>
            <div
              style={{
                fontSize: "1.6rem",
                fontWeight: 700,
                color: "var(--brown)",
                marginTop: "4px",
              }}
            >
              {activeCount}
            </div>
          </div>

          <div
            style={{
              backgroundColor: "var(--bg-beige)",
              border: "1px solid var(--border-soft)",
              borderRadius: "12px",
              padding: "14px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "7px",
                color: "var(--brown)",
                fontWeight: 700,
              }}
            >
              <Database size={17} />
              Recorded Sessions
            </div>
            <div
              style={{
                fontSize: "1.6rem",
                fontWeight: 700,
                color: "var(--brown)",
                marginTop: "4px",
              }}
            >
              {totalSessions}
            </div>
          </div>

          <div
            style={{
              backgroundColor: "var(--bg-page)",
              border: "1px solid var(--border-soft)",
              borderRadius: "12px",
              padding: "14px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "7px",
                color: "var(--brown)",
                fontWeight: 700,
              }}
            >
              <Activity size={17} />
              Live Tracking Status
            </div>
            <div
              style={{
                fontSize: "1.05rem",
                fontWeight: 700,
                color: "#3F4F22",
                marginTop: "8px",
              }}
            >
              Connected &amp; Ready
            </div>
          </div>
        </div>
      </div>

      <div
        style={{
          backgroundColor: "var(--bg-card)",
          border: "1px solid var(--border-soft)",
          borderRadius: "18px",
          padding: "22px 24px",
          overflowX: "auto",
        }}
      >
        <h3
          style={{
            fontSize: "1.12rem",
            color: "var(--brown)",
            fontWeight: 700,
            marginBottom: "12px",
          }}
        >
          User Login, Feature Usage &amp; Logout Logs
        </h3>

        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: "0.95rem",
            color: "var(--brown)",
          }}
        >
          <thead>
            <tr style={{ backgroundColor: "var(--bg-beige)", textAlign: "left" }}>
              <th
                style={{
                  padding: "10px 12px",
                  borderBottom: "1px solid var(--border-soft)",
                }}
              >
                User / Email
              </th>
              <th
                style={{
                  padding: "10px 12px",
                  borderBottom: "1px solid var(--border-soft)",
                }}
              >
                Status
              </th>
              <th
                style={{
                  padding: "10px 12px",
                  borderBottom: "1px solid var(--border-soft)",
                }}
              >
                Features Used
              </th>
              <th
                style={{
                  padding: "10px 12px",
                  borderBottom: "1px solid var(--border-soft)",
                }}
              >
                Login Time
              </th>
              <th
                style={{
                  padding: "10px 12px",
                  borderBottom: "1px solid var(--border-soft)",
                }}
              >
                Logout Time
              </th>
            </tr>
          </thead>
          <tbody>
            {logs.map((row) => (
              <tr key={row.id}>
                <td
                  style={{
                    padding: "11px 12px",
                    borderBottom: "1px solid var(--border-soft)",
                  }}
                >
                  <strong>{row.userName}</strong>
                  <div
                    style={{ fontSize: "0.85rem", color: "var(--brown-muted)" }}
                  >
                    {row.email}
                  </div>
                </td>
                <td
                  style={{
                    padding: "11px 12px",
                    borderBottom: "1px solid var(--border-soft)",
                  }}
                >
                  <span
                    style={{
                      padding: "3px 9px",
                      borderRadius: "999px",
                      fontSize: "0.84rem",
                      fontWeight: 700,
                      backgroundColor:
                        row.status === "Active"
                          ? "var(--safe-bg)"
                          : "var(--bg-beige)",
                      color:
                        row.status === "Active"
                          ? "var(--safe-green)"
                          : "var(--brown-muted)",
                    }}
                  >
                    {row.status}
                  </span>
                </td>
                <td
                  style={{
                    padding: "11px 12px",
                    borderBottom: "1px solid var(--border-soft)",
                  }}
                >
                  {row.featuresUsed.length > 0
                    ? row.featuresUsed.join(", ")
                    : "Login only"}
                </td>
                <td
                  style={{
                    padding: "11px 12px",
                    borderBottom: "1px solid var(--border-soft)",
                  }}
                >
                  <Clock
                    size={14}
                    style={{ display: "inline", marginRight: "4px" }}
                  />
                  {row.loginTime}
                </td>
                <td
                  style={{
                    padding: "11px 12px",
                    borderBottom: "1px solid var(--border-soft)",
                  }}
                >
                  {row.logoutTime}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
};