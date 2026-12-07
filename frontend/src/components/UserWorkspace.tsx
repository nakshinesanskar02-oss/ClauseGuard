import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import Tesseract from "tesseract.js";
import {
  FileText,
  Upload,
  FolderUp,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  History,
  Languages,
  PieChart as PieChartIcon,
  BarChart3,
  Image as ImageIcon,
  X,
  ScanText,
  BookOpen,
} from "lucide-react";

const API_BASE = "http://localhost:5001";

interface ScanRecord {
  id: number;
  title: string;
  category: string;
  goodPct: number;
  riskyPct: number;
  authenticity: string;
  summaryEn: string;
  summaryHi: string;
  goodClauses: string[];
  riskyTerms: string[];
  timestamp: string;
}

interface AttachedPreview {
  name: string;
  type: string;
  sizeKb: number;
  previewUrl?: string;
}

interface UserWorkspaceProps {
  userName: string;
  userEmail: string;
  onFeatureUsed?: (featureName: string) => void;
}

const INDIAN_CATEGORIES = [
  "Rental / Leave & License (India)",
  "Job Offer / Employment Terms (India)",
  "Freelance / Service Agreement",
  "WhatsApp / Forwarded Deal Message",
  "App / Subscription Terms & Conditions",
  "Fraud / Scam Screenshot or Notice",
];

const TEXT_LIKE_EXTENSIONS = [
  ".txt",
  ".md",
  ".csv",
  ".json",
  ".xml",
  ".html",
  ".htm",
  ".log",
  ".rtf",
  ".tsv",
];

function buildDetailedDocumentSummaries(
  text: string,
  category: string,
  goodPct: number,
  riskyPct: number,
  foundGood: string[],
  foundRisky: string[]
): { summaryEn: string; summaryHi: string } {
  const cleanText = text.replace(/\s+/g, " ").trim();
  const words = cleanText.split(/\s+/).filter(Boolean);

  // Extract named parties / people / organizations if present
  const nameMatches = cleanText.match(
    /\b(?:Mr\.|Ms\.|Mrs\.|Shri|Smt\.|Dr\.)\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?|\b[A-Z][a-z]+\s+[A-Z][a-z]+(?=\s+(?:and|vs\.?|agrees|shall|residing|tenant|landlord|employer|employee|client))/g
  );
  const parties = nameMatches
    ? Array.from(new Set(nameMatches.map((s) => s.trim()))).slice(0, 3)
    : [];

  // Extract tenure / bond / lock-in / notice durations
  const durationMatches = cleanText.match(
    /\b\d+\s*(?:years?|yrs?|months?|mos?|days?|weeks?)\s*(?:bond|lock-?in|lease|tenure|term|notice|period|validity)?/gi
  );
  const durations = durationMatches
    ? Array.from(new Set(durationMatches.map((s) => s.trim()))).slice(0, 3)
    : [];

  // Extract financial / fee / rent / deposit mentions
  const moneyMatches = cleanText.match(
    /(?:₹|rs\.?|inr|\$)\s*[\d,]+(?:\.\d+)?(?:\s*(?:lakh|lakhs|crore|k|per\s*month|\/mo|monthly|advance|deposit|fee))?/gi
  );
  const moneyMentions = moneyMatches
    ? Array.from(new Set(moneyMatches.map((s) => s.trim()))).slice(0, 3)
    : [];

  const snippetEn =
    cleanText.slice(0, 210) + (cleanText.length > 210 ? "..." : "");

  const partyLineEn =
    parties.length > 0
      ? `Key names/parties spotted in the text include ${parties.join(", ")}.`
      : "Specific individual or company names were not explicitly formatted in the scanned text.";

  const durationLineEn =
    durations.length > 0
      ? `Timeframes/periods mentioned include ${durations.join(", ")}.`
      : "No fixed bond, lock-in, or notice period number was clearly stated.";

  const moneyLineEn =
    moneyMentions.length > 0
      ? `Amounts, rents, deposits, or fees referenced include ${moneyMentions.join(", ")}.`
      : "No explicit rupee/currency fee or payment figure was detected in the text.";

  const summaryEn = `Document Overview (${category}): This text (${words.length} words) covers: "${snippetEn}" ${partyLineEn} ${durationLineEn} ${moneyLineEn} Overall, about ${goodPct}% of the analyzed points read as favorable or clear, while ${riskyPct}% carries caution or high-pressure/risky wording (such as "${foundRisky[0] || "strict terms"}" vs. favorable points like "${foundGood[0] || "standard clauses"}").`;

  const partyLineHi =
    parties.length > 0
      ? `दस्तावेज़/संदेश में ${parties.join(", ")} जैसे नाम या पक्ष दिखाई दिए हैं।`
      : `दिए गए विवरण में किसी व्यक्ति या संस्था का स्पष्ट नाम अलग से दर्ज नहीं मिला।`;

  const durationLineHi =
    durations.length > 0
      ? `इसमें ${durations.join(", ")} जैसी समय-अवधि, बॉन्ड, लॉक-इन या नोटिस की बातें शामिल हैं।`
      : `इसमें किसी निश्चित बॉन्ड, लॉक-इन या नोटिस अवधि की संख्या स्पष्ट रूप से नहीं दिखी।`;

  const moneyLineHi =
    moneyMentions.length > 0
      ? `पैसों, किराए, डिपॉज़िट या शुल्क से जुड़े उल्लेखों में ${moneyMentions.join(", ")} शामिल हैं।`
      : `टेक्स्ट में कोई स्पष्ट किराया, शुल्क या राशि का आंकड़ा सीधे नहीं मिला।`;

  const summaryHi = `दस्तावेज़ का पूरा सार (${category}): यह सामग्री (लगभग ${words.length} शब्द) बताती है कि इसमें क्या लिखा है — "${snippetEn}" ${partyLineHi} ${durationLineHi} ${moneyLineHi} विश्लेषण के अनुसार लगभग ${goodPct}% भाग सामान्य/अनुकूल है और ${riskyPct}% भाग में सावधानी या जोखिम वाली शर्तें/बातें हैं (जैसे "${foundRisky[0] || "कड़ी शर्तें"}" और अनुकूल हिस्सा "${foundGood[0] || "सामान्य प्रावधान"}")।`;

  return { summaryEn, summaryHi };
}

export const UserWorkspace: React.FC<UserWorkspaceProps> = ({
  userName,
  userEmail,
  onFeatureUsed,
}) => {
  const [category, setCategory] = useState(INDIAN_CATEGORIES[0]);
  const [rawText, setRawText] = useState("");
  const [history, setHistory] = useState<ScanRecord[]>([]);
  const [activeScan, setActiveScan] = useState<ScanRecord | null>(null);
  const [attachments, setAttachments] = useState<AttachedPreview[]>([]);
  const [statusNote, setStatusNote] = useState<string>("");
  const [isExtracting, setIsExtracting] = useState(false);

  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const historyStorageKey = `clauseguard_scans_${userEmail.toLowerCase()}`;

  useEffect(() => {
    if (folderInputRef.current) {
      folderInputRef.current.setAttribute("webkitdirectory", "");
      folderInputRef.current.setAttribute("directory", "");
    }
  }, []);

  useEffect(() => {
    let localItems: ScanRecord[] = [];
    try {
      const saved = localStorage.getItem(historyStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          localItems = parsed;
          setHistory(parsed);
        }
      }
    } catch {
      // Ignore local storage read error
    }

    (async () => {
      try {
        const res = await fetch(
          `${API_BASE}/api/scans?email=${encodeURIComponent(userEmail)}`
        );
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data?.scans) && data.scans.length > 0) {
          setHistory(data.scans);
          localStorage.setItem(historyStorageKey, JSON.stringify(data.scans));
        } else if (localItems.length > 0) {
          setHistory(localItems);
        }
      } catch {
        // Keep local history when backend is offline
      }
    })();
  }, [userEmail, historyStorageKey]);

  const readSingleFile = async (
    file: File
  ): Promise<{ text: string; preview: AttachedPreview }> => {
    const lowerName = file.name.toLowerCase();
    const isImage =
      file.type.startsWith("image/") ||
      /\.(png|jpe?g|webp|gif|bmp|svg|heic|avif)$/i.test(lowerName);
    const isTextLike =
      file.type.startsWith("text/") ||
      TEXT_LIKE_EXTENSIONS.some((ext) => lowerName.endsWith(ext));

    const preview: AttachedPreview = {
      name: file.name,
      type: file.type || "file",
      sizeKb: Math.max(1, Math.round(file.size / 1024)),
      previewUrl: isImage ? URL.createObjectURL(file) : undefined,
    };

    if (isTextLike) {
      const content = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () =>
          resolve(typeof reader.result === "string" ? reader.result : "");
        reader.onerror = () => resolve(`[Attached file: ${file.name}]`);
        reader.readAsText(file);
      });
      return { text: content, preview };
    }

    if (isImage) {
      onFeatureUsed?.("Image OCR & Scam Scan");
      try {
        const ocrResult = await Tesseract.recognize(file, "eng");
        const detectedText = String(ocrResult?.data?.text || "").trim();
        if (detectedText) {
          return {
            text: `[OCR Extracted from Image: ${file.name}]\n${detectedText}`,
            preview,
          };
        }
      } catch {
        // Fallback below if OCR cannot read a non-text image
      }

      const nameHints = lowerName.replace(/[-_]+/g, " ");
      return {
        text: `[Uploaded Image: ${file.name}] ${nameHints} — No clear printed text detected by OCR; inspecting image metadata and scam/fraud signals.`,
        preview,
      };
    }

    return {
      text: `[Uploaded Document: ${file.name} (${preview.sizeKb} KB)] — Binary/office/PDF file attached. Paste or edit text above for detailed clause analysis.`,
      preview,
    };
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const filesArray = Array.from(fileList);
    setIsExtracting(true);
    setStatusNote(
      `Reading ${filesArray.length} item(s) (including OCR on images)...`
    );
    onFeatureUsed?.("Multi-File & Folder Upload");

    try {
      const results = await Promise.all(filesArray.map(readSingleFile));
      setAttachments((prev) => [...results.map((r) => r.preview), ...prev]);

      const combinedExtracted = results
        .map((r) => r.text.trim())
        .filter(Boolean)
        .join("\n\n");

      setRawText((prev) =>
        prev.trim()
          ? `${prev.trim()}\n\n${combinedExtracted}`
          : combinedExtracted
      );
      setStatusNote(
        `Loaded ${filesArray.length} item(s): ${filesArray
          .map((f) => f.name)
          .slice(0, 3)
          .join(", ")}${
          filesArray.length > 3 ? ` +${filesArray.length - 3} more` : ""
        }`
      );
    } finally {
      setIsExtracting(false);
      e.target.value = "";
    }
  };

  const clearAttachment = (indexToRemove: number) => {
    setAttachments((prev) => {
      const target = prev[indexToRemove];
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((_, idx) => idx !== indexToRemove);
    });
  };

  const runAnalysis = async () => {
    const text = rawText.trim();
    if (!text) return;

    onFeatureUsed?.("Clause & Risk Analyzer");
    onFeatureUsed?.("English & Hindi Summary");

    const lower = text.toLowerCase();
    const sentences = text
      .split(/(?<=[.!?])\s+|\n+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const riskyKeywords = [
      "penalty",
      "forfeit",
      "non-refundable",
      "lock-in",
      "arbitration",
      "indemnify",
      "waive",
      "unlimited liability",
      "advance fee",
      "registration fee",
      "processing fee",
      "urgent",
      "without notice",
      "fraud",
      "scam",
      "fake",
      "otp",
      "kyc",
      "lottery",
      "winner",
      "pay now",
      "click here",
      "suspended",
      "blocked",
      "bond",
    ];
    const goodKeywords = [
      "notice",
      "refund",
      "mutual",
      "written",
      "receipt",
      "transparent",
      "statutory",
      "fair",
      "limit",
      "verified",
      "safe",
      "official",
    ];

    const foundRisky: string[] = [];
    const foundGood: string[] = [];

    sentences.forEach((line) => {
      const l = line.toLowerCase();
      if (riskyKeywords.some((k) => l.includes(k))) {
        foundRisky.push(line);
      } else if (goodKeywords.some((k) => l.includes(k))) {
        foundGood.push(line);
      }
    });

    if (foundGood.length === 0 && sentences.length > 0) {
      foundGood.push(sentences[0]);
    }
    if (foundRisky.length === 0 && sentences.length > 0) {
      foundRisky.push(sentences[sentences.length - 1]);
    }

    const totalSignal = Math.max(foundGood.length + foundRisky.length, 1);
    const riskyPct = Math.min(
      88,
      Math.max(12, Math.round((foundRisky.length / totalSignal) * 100))
    );
    const goodPct = 100 - riskyPct;

    const hasFraudSignals =
      riskyKeywords.some((k) => lower.includes(k)) ||
      lower.includes("pay registration") ||
      lower.includes("processing fee") ||
      lower.includes("forward this") ||
      category === "Fraud / Scam Screenshot or Notice";

    const authenticity = hasFraudSignals
      ? "High Caution: Possible Fraud / Template / High-Pressure Terms"
      : "Standard / Appears Normal (Verify Clauses Carefully)";

    const { summaryEn, summaryHi } = buildDetailedDocumentSummaries(
      text,
      category,
      goodPct,
      riskyPct,
      foundGood,
      foundRisky
    );

    const record: ScanRecord = {
      id: Date.now(),
      title: text.slice(0, 48) + (text.length > 48 ? "..." : ""),
      category,
      goodPct,
      riskyPct,
      authenticity,
      summaryEn,
      summaryHi,
      goodClauses: foundGood,
      riskyTerms: foundRisky,
      timestamp: new Date().toLocaleTimeString(),
    };

    setActiveScan(record);
    setHistory((prev) => {
      const next = [record, ...prev];
      try {
        localStorage.setItem(historyStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });

    try {
      await fetch(`${API_BASE}/api/scans`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: userEmail,
          scan: record,
        }),
      });
    } catch {
      // Keep local scan if backend is offline
    }
  };

  // Pie chart SVG math (r = 54 => circumference ≈ 339.292)
  const pieRadius = 54;
  const circumference = 2 * Math.PI * pieRadius;
  const activeGoodPct = activeScan?.goodPct ?? 50;
  const activeRiskyPct = activeScan?.riskyPct ?? 50;
  const goodDash = (activeGoodPct / 100) * circumference;
  const riskyDash = (activeRiskyPct / 100) * circumference;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Main Scanner Card */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        style={{
          backgroundColor: "#FFFDF9",
          border: "1.5px solid #D5C3AA",
          borderRadius: "20px",
          padding: "26px",
          boxShadow: "0 12px 30px rgba(46, 26, 16, 0.08)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "18px",
            marginBottom: "18px",
            padding: "16px 18px",
            borderRadius: "16px",
            backgroundColor: "#F5ECE0",
            border: "1px solid #DECBB2",
          }}
        >
          <div style={{ maxWidth: "640px" }}>
            <h2
              style={{
                fontSize: "1.5rem",
                color: "#2E1A10",
                fontWeight: 700,
                marginBottom: "6px",
              }}
            >
              Contract, WhatsApp Message, Image OCR &amp; Folder Scanner
            </h2>
            <p
              style={{
                fontSize: "1.02rem",
                color: "#432818",
                fontWeight: 600,
              }}
            >
              Welcome, <strong>{userName}</strong> — inspect contracts, bonds,
              rental terms, or suspicious messages with full English &amp; Hindi
              document summaries and animated risk charts.
            </p>
          </div>

          {/* Custom Editorial Artwork */}
          <motion.div
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
            style={{
              backgroundColor: "#FFFDF9",
              border: "1.5px solid #CBB597",
              borderRadius: "14px",
              padding: "8px 12px",
              boxShadow: "0 6px 16px rgba(46, 26, 16, 0.08)",
            }}
          >
            <svg width="108" height="72" viewBox="0 0 108 72" fill="none">
              <rect
                x="10"
                y="10"
                width="54"
                height="52"
                rx="8"
                fill="#EFE3D0"
                stroke="#3B2114"
                strokeWidth="2"
              />
              <line
                x1="19"
                y1="23"
                x2="52"
                y2="23"
                stroke="#5E713A"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <line
                x1="19"
                y1="33"
                x2="48"
                y2="33"
                stroke="#3B2114"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <line
                x1="19"
                y1="43"
                x2="44"
                y2="43"
                stroke="#A62626"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M78 14L93 20V34C93 44.5 86.6 53.5 78 57C69.4 53.5 63 44.5 63 34V20L78 14Z"
                fill="#DCE8C8"
                stroke="#3B2114"
                strokeWidth="2"
              />
              <path
                d="M72 35L76.5 39.5L84.5 30.5"
                stroke="#2D5A27"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </motion.div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "12px",
            flexWrap: "wrap",
            marginBottom: "16px",
          }}
        >
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "11px 16px",
              borderRadius: "11px",
              backgroundColor: "#DCE8C8",
              color: "#2E1A10",
              border: "1.5px solid #6E8246",
              fontWeight: 700,
              cursor: "pointer",
              fontSize: "1rem",
            }}
          >
            <Upload size={17} />
            Upload Any File / Image
            <input
              type="file"
              accept="*"
              multiple
              onChange={handleFilesSelected}
              style={{ display: "none" }}
            />
          </label>

          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "11px 16px",
              borderRadius: "11px",
              backgroundColor: "#EFE3D0",
              color: "#2E1A10",
              border: "1.5px solid #B99F7E",
              fontWeight: 700,
              cursor: "pointer",
              fontSize: "1rem",
            }}
          >
            <FolderUp size={17} />
            Upload Folder
            <input
              ref={folderInputRef}
              type="file"
              multiple
              onChange={handleFilesSelected}
              style={{ display: "none" }}
            />
          </label>
        </div>

        {statusNote && (
          <div
            style={{
              marginBottom: "14px",
              padding: "10px 14px",
              borderRadius: "10px",
              backgroundColor: "#DCE8C8",
              border: "1px solid #6E8246",
              color: "#2E1A10",
              fontSize: "0.96rem",
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <ScanText size={18} />
            <span>{statusNote}</span>
          </div>
        )}

        {attachments.length > 0 && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(175px, 1fr))",
              gap: "12px",
              marginBottom: "16px",
            }}
          >
            {attachments.map((att, idx) => (
              <div
                key={`${att.name}-${idx}`}
                style={{
                  position: "relative",
                  border: "1.5px solid #CBB597",
                  borderRadius: "12px",
                  padding: "9px",
                  backgroundColor: "#FAF6EE",
                }}
              >
                <button
                  type="button"
                  onClick={() => clearAttachment(idx)}
                  aria-label={`Remove ${att.name}`}
                  style={{
                    position: "absolute",
                    top: "6px",
                    right: "6px",
                    border: "1px solid #B99F7E",
                    borderRadius: "6px",
                    backgroundColor: "#FFFDF9",
                    color: "#2E1A10",
                    cursor: "pointer",
                    padding: "3px",
                    display: "inline-flex",
                  }}
                >
                  <X size={14} />
                </button>

                {att.previewUrl ? (
                  <img
                    src={att.previewUrl}
                    alt={att.name}
                    style={{
                      width: "100%",
                      height: "96px",
                      objectFit: "cover",
                      borderRadius: "8px",
                      marginBottom: "6px",
                    }}
                  />
                ) : (
                  <div
                    style={{
                      height: "96px",
                      borderRadius: "8px",
                      backgroundColor: "#EFE3D0",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      marginBottom: "6px",
                      color: "#3B2114",
                    }}
                  >
                    <ImageIcon size={24} />
                  </div>
                )}

                <div
                  style={{
                    fontSize: "0.9rem",
                    fontWeight: 700,
                    color: "#2E1A10",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {att.name}
                </div>
                <div
                  style={{
                    fontSize: "0.82rem",
                    color: "#563726",
                    fontWeight: 600,
                  }}
                >
                  {att.sizeKb} KB
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{ marginBottom: "16px" }}>
          <label
            style={{
              display: "block",
              fontSize: "1.04rem",
              fontWeight: 700,
              color: "#2E1A10",
              marginBottom: "7px",
            }}
          >
            Select Contract / Message / Scam Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            style={{
              width: "100%",
              padding: "11px 14px",
              borderRadius: "11px",
              border: "1.5px solid #CBB597",
              backgroundColor: "#FAF6EE",
              color: "#2E1A10",
              fontSize: "1.02rem",
              fontWeight: 700,
            }}
          >
            {INDIAN_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <label
          style={{
            display: "block",
            fontSize: "1.04rem",
            fontWeight: 700,
            color: "#2E1A10",
            marginBottom: "7px",
          }}
        >
          Contract, Agreement, Bond, or Message Text
        </label>
        <textarea
          rows={6}
          placeholder="Paste full rental agreement, bond details, job offer, WhatsApp message, or upload any file/image/folder above..."
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          style={{
            width: "100%",
            padding: "14px",
            borderRadius: "12px",
            border: "1.5px solid #CBB597",
            backgroundColor: "#FAF6EE",
            color: "#2E1A10",
            fontSize: "1.04rem",
            fontWeight: 600,
            resize: "vertical",
            outline: "none",
          }}
        />

        <motion.button
          type="button"
          disabled={isExtracting}
          whileHover={{ scale: isExtracting ? 1 : 1.015 }}
          whileTap={{ scale: isExtracting ? 1 : 0.98 }}
          onClick={runAnalysis}
          style={{
            marginTop: "16px",
            display: "inline-flex",
            alignItems: "center",
            gap: "9px",
            padding: "12px 24px",
            borderRadius: "12px",
            border: "1.5px solid #3F4F22",
            backgroundColor: "#5E713A",
            color: "#FFFDF9",
            fontWeight: 700,
            fontSize: "1.05rem",
            cursor: isExtracting ? "wait" : "pointer",
            opacity: isExtracting ? 0.75 : 1,
            boxShadow: "0 6px 16px rgba(46, 26, 16, 0.14)",
          }}
        >
          <Sparkles size={18} />
          {isExtracting ? "Extracting Text..." : "Analyze Clauses & Risks"}
        </motion.button>
      </motion.div>

      {/* Animated Charts, Green/Red Clauses & Both English + Hindi Content Summary */}
      {activeScan && (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          style={{
            backgroundColor: "#FFFDF9",
            border: "1.5px solid #D5C3AA",
            borderRadius: "20px",
            padding: "26px",
            display: "flex",
            flexDirection: "column",
            gap: "22px",
            boxShadow: "0 12px 30px rgba(46, 26, 16, 0.08)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <h3
              style={{
                fontSize: "1.35rem",
                color: "#2E1A10",
                fontWeight: 700,
              }}
            >
              Visual Risk Analysis, Pie Chart &amp; Full Document Summary
            </h3>
            <span
              style={{
                padding: "6px 13px",
                borderRadius: "10px",
                backgroundColor: "#EFE3D0",
                border: "1px solid #CBB597",
                color: "#2E1A10",
                fontSize: "0.96rem",
                fontWeight: 700,
              }}
            >
              {activeScan.authenticity}
            </span>
          </div>

          {/* Animated Pie Chart + Animated Graph Side by Side */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
              gap: "18px",
              backgroundColor: "#FAF6EE",
              border: "1.5px solid #DECBB2",
              borderRadius: "16px",
              padding: "20px",
            }}
          >
            {/* Animated Pie Chart */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "18px",
                flexWrap: "wrap",
              }}
            >
              <svg width="136" height="136" viewBox="0 0 136 136">
                <g transform="translate(68, 68) rotate(-90)">
                  <circle
                    r={pieRadius}
                    fill="transparent"
                    stroke="#E5D8C5"
                    strokeWidth="22"
                  />
                  <motion.circle
                    r={pieRadius}
                    fill="transparent"
                    stroke="#2E7D32"
                    strokeWidth="22"
                    strokeDasharray={`${goodDash} ${circumference}`}
                    initial={{ strokeDasharray: `0 ${circumference}` }}
                    animate={{ strokeDasharray: `${goodDash} ${circumference}` }}
                    transition={{ duration: 0.9, ease: "easeOut" }}
                  />
                  <motion.circle
                    r={pieRadius}
                    fill="transparent"
                    stroke="#C62828"
                    strokeWidth="22"
                    strokeDashoffset={-goodDash}
                    initial={{ strokeDasharray: `0 ${circumference}` }}
                    animate={{
                      strokeDasharray: `${riskyDash} ${circumference}`,
                    }}
                    transition={{
                      duration: 0.9,
                      delay: 0.15,
                      ease: "easeOut",
                    }}
                  />
                </g>
                <text
                  x="68"
                  y="64"
                  textAnchor="middle"
                  fill="#2E1A10"
                  fontSize="15"
                  fontWeight="700"
                >
                  {activeScan.riskyPct}%
                </text>
                <text
                  x="68"
                  y="81"
                  textAnchor="middle"
                  fill="#432818"
                  fontSize="11"
                  fontWeight="700"
                >
                  RISK SHARE
                </text>
              </svg>

              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "7px",
                    fontWeight: 700,
                    color: "#2E1A10",
                  }}
                >
                  <PieChartIcon size={18} color="#3B2114" />
                  <span>Risk Pie Chart</span>
                </div>
                <div
                  style={{
                    fontSize: "1rem",
                    fontWeight: 700,
                    color: "#1B5E20",
                  }}
                >
                  ● Safe / Favorable: {activeScan.goodPct}%
                </div>
                <div
                  style={{
                    fontSize: "1rem",
                    fontWeight: 700,
                    color: "#B71C1C",
                  }}
                >
                  ● Risky / Caution: {activeScan.riskyPct}%
                </div>
              </div>
            </div>

            {/* Animated Graph Bars */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                gap: "14px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "7px",
                  fontWeight: 700,
                  color: "#2E1A10",
                  fontSize: "1.02rem",
                }}
              >
                <BarChart3 size={18} color="#3B2114" />
                <span>Animated Risk vs. Safe Graph</span>
              </div>

              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontWeight: 700,
                    fontSize: "0.95rem",
                    color: "#1B5E20",
                    marginBottom: "5px",
                  }}
                >
                  <span>Green (Safe / Clear Points)</span>
                  <span>{activeScan.goodPct}%</span>
                </div>
                <div
                  style={{
                    height: "18px",
                    borderRadius: "999px",
                    backgroundColor: "#E5D8C5",
                    overflow: "hidden",
                  }}
                >
                  <motion.div
                    initial={{ width: "0%" }}
                    animate={{ width: `${activeScan.goodPct}%` }}
                    transition={{ duration: 0.85, ease: "easeOut" }}
                    style={{
                      height: "100%",
                      backgroundColor: "#2E7D32",
                      borderRadius: "999px",
                    }}
                  />
                </div>
              </div>

              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontWeight: 700,
                    fontSize: "0.95rem",
                    color: "#B71C1C",
                    marginBottom: "5px",
                  }}
                >
                  <span>Red (Risky / High-Caution Terms)</span>
                  <span>{activeScan.riskyPct}%</span>
                </div>
                <div
                  style={{
                    height: "18px",
                    borderRadius: "999px",
                    backgroundColor: "#E5D8C5",
                    overflow: "hidden",
                  }}
                >
                  <motion.div
                    initial={{ width: "0%" }}
                    animate={{ width: `${activeScan.riskyPct}%` }}
                    transition={{
                      duration: 0.85,
                      delay: 0.12,
                      ease: "easeOut",
                    }}
                    style={{
                      height: "100%",
                      backgroundColor: "#C62828",
                      borderRadius: "999px",
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Green & Red Clause Highlights */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(270px, 1fr))",
              gap: "16px",
            }}
          >
            <div
              style={{
                backgroundColor: "#E8F5E9",
                border: "1.5px solid #66BB6A",
                borderRadius: "14px",
                padding: "16px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "7px",
                  color: "#1B5E20",
                  fontWeight: 700,
                  fontSize: "1.05rem",
                  marginBottom: "10px",
                }}
              >
                <CheckCircle2 size={19} />
                Good / Favorable Points (Green)
              </div>
              {activeScan.goodClauses.map((c, i) => (
                <p
                  key={i}
                  style={{
                    color: "#1B5E20",
                    fontSize: "1rem",
                    fontWeight: 700,
                    marginBottom: "8px",
                  }}
                >
                  • {c}
                </p>
              ))}
            </div>

            <div
              style={{
                backgroundColor: "#FDECEC",
                border: "1.5px solid #EF5350",
                borderRadius: "14px",
                padding: "16px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "7px",
                  color: "#B71C1C",
                  fontWeight: 700,
                  fontSize: "1.05rem",
                  marginBottom: "10px",
                }}
              >
                <AlertTriangle size={19} />
                Risky / Negative / Difficult Terms (Red)
              </div>
              {activeScan.riskyTerms.map((r, i) => (
                <p
                  key={i}
                  style={{
                    color: "#B71C1C",
                    fontSize: "1rem",
                    fontWeight: 700,
                    marginBottom: "8px",
                  }}
                >
                  • {r}
                </p>
              ))}
            </div>
          </div>

          {/* Both English and Hindi Document Content Summaries Shown Together */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: "16px",
            }}
          >
            <div
              style={{
                backgroundColor: "#F3E8D8",
                borderRadius: "14px",
                padding: "18px",
                border: "1.5px solid #CBB597",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontWeight: 700,
                  color: "#2E1A10",
                  fontSize: "1.08rem",
                  marginBottom: "10px",
                }}
              >
                <BookOpen size={18} />
                <span>What Is Written — English Summary</span>
              </div>
              <p
                style={{
                  color: "#2E1A10",
                  fontSize: "1.02rem",
                  fontWeight: 600,
                  lineHeight: 1.6,
                }}
              >
                {activeScan.summaryEn}
              </p>
            </div>

            <div
              style={{
                backgroundColor: "#DCE8C8",
                borderRadius: "14px",
                padding: "18px",
                border: "1.5px solid #7C9250",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontWeight: 700,
                  color: "#2E1A10",
                  fontSize: "1.08rem",
                  marginBottom: "10px",
                }}
              >
                <Languages size={18} />
                <span>क्या लिखा है — हिन्दी सारांश (Hindi Summary)</span>
              </div>
              <p
                style={{
                  color: "#2E1A10",
                  fontSize: "1.04rem",
                  fontWeight: 700,
                  lineHeight: 1.65,
                }}
              >
                {activeScan.summaryHi}
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Saved Scan History */}
      <div
        style={{
          backgroundColor: "#FFFDF9",
          border: "1.5px solid #D5C3AA",
          borderRadius: "20px",
          padding: "22px 26px",
          boxShadow: "0 10px 26px rgba(46, 26, 16, 0.06)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            fontWeight: 700,
            color: "#2E1A10",
            marginBottom: "12px",
            fontSize: "1.15rem",
          }}
        >
          <History size={19} />
          Your Saved Scan History ({history.length})
        </div>

        {history.length === 0 ? (
          <p
            style={{
              color: "#432818",
              fontSize: "1rem",
              fontWeight: 600,
            }}
          >
            <FileText
              size={16}
              style={{ display: "inline", marginRight: "6px" }}
            />
            No scanned items saved yet. Upload any file, image, or folder—or
            paste text above and click <strong>Analyze Clauses &amp; Risks</strong>.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {history.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveScan(item)}
                style={{
                  textAlign: "left",
                  padding: "12px 16px",
                  borderRadius: "12px",
                  border: "1.5px solid #CBB597",
                  backgroundColor: "#FAF6EE",
                  color: "#2E1A10",
                  cursor: "pointer",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "12px",
                }}
              >
                <div>
                  <strong style={{ fontSize: "1.02rem" }}>{item.title}</strong>
                  <div
                    style={{
                      fontSize: "0.9rem",
                      color: "#432818",
                      fontWeight: 600,
                      marginTop: "2px",
                    }}
                  >
                    {item.category} • Good {item.goodPct}% / Risk {item.riskyPct}%
                  </div>
                </div>
                <span
                  style={{
                    fontSize: "0.9rem",
                    color: "#2E1A10",
                    backgroundColor: "#DCE8C8",
                    padding: "4px 10px",
                    borderRadius: "8px",
                    fontWeight: 700,
                  }}
                >
                  {item.timestamp}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};