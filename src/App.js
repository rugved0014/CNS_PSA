import { useState, useEffect, useRef } from "react";

const COMMON_PASSWORDS = [
  "password","password123","123456","12345678","qwerty","abc123","letmein","monkey",
  "1234567890","iloveyou","admin","welcome","login","passw0rd","master","hello",
  "shadow","sunshine","princess","dragon","solo","baseball","football","superman",
  "trustno1","access","batman","111111","000000","696969","123123","1q2w3e4r",
];

const KEYBOARD_PATTERNS = ["qwerty","asdfgh","zxcvbn","qazwsx","1qaz2wsx","poiuyt","lkjhgf"];

function calcEntropy(pwd) {
  let charset = 0;
  if (/[a-z]/.test(pwd)) charset += 26;
  if (/[A-Z]/.test(pwd)) charset += 26;
  if (/[0-9]/.test(pwd)) charset += 10;
  if (/[^a-zA-Z0-9]/.test(pwd)) charset += 32;
  if (charset === 0) return 0;
  return Math.round(pwd.length * Math.log2(charset));
}

function analyzePassword(pwd) {
  if (!pwd) return null;

  const len = pwd.length;
  const hasUpper = /[A-Z]/.test(pwd);
  const hasLower = /[a-z]/.test(pwd);
  const hasNum = /[0-9]/.test(pwd);
  const hasSpecial = /[^a-zA-Z0-9]/.test(pwd);
  const entropy = calcEntropy(pwd);
  const isCommon = COMMON_PASSWORDS.some(c => pwd.toLowerCase().includes(c));
  const hasKeyboard = KEYBOARD_PATTERNS.some(p => pwd.toLowerCase().includes(p));
  const hasRepeat = /(.)\1{2,}/.test(pwd);
  const hasSequential = /(?:abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz|012|123|234|345|456|567|678|789)/i.test(pwd);

  let score = 0;
  const feedback = [];
  const passed = [];

  // Length scoring
  if (len >= 16) { score += 25; passed.push("Excellent length (16+ chars)"); }
  else if (len >= 12) { score += 20; passed.push("Good length (12+ chars)"); }
  else if (len >= 8) { score += 10; }
  else { feedback.push("Use at least 8 characters (12+ recommended)"); }

  if (hasUpper) { score += 15; passed.push("Contains uppercase letters"); }
  else feedback.push("Add uppercase letters (A–Z)");

  if (hasLower) { score += 10; passed.push("Contains lowercase letters"); }
  else feedback.push("Add lowercase letters (a–z)");

  if (hasNum) { score += 15; passed.push("Contains numbers"); }
  else feedback.push("Add numbers (0–9)");

  if (hasSpecial) { score += 20; passed.push("Contains special symbols"); }
  else feedback.push("Add special characters (!@#$%^&*)");

  // Entropy scoring
  if (entropy >= 60) { score += 10; passed.push(`High entropy (${entropy} bits)`); }
  else if (entropy >= 36) { score += 5; }
  else feedback.push(`Low entropy — increase variety (${entropy} bits)`);

  // Dictionary / pattern deductions
  if (!isCommon && !hasKeyboard && !hasRepeat && !hasSequential) {
    score += 10;
    passed.push("No common patterns detected");
  } else {
    if (isCommon) { score -= 20; feedback.push("Avoid common passwords or phrases"); }
    if (hasKeyboard) { score -= 10; feedback.push("Avoid keyboard patterns (qwerty, asdfgh)"); }
    if (hasRepeat) { score -= 5; feedback.push("Avoid repeated characters (aaa, 111)"); }
    if (hasSequential) { score -= 5; feedback.push("Avoid sequential patterns (abc, 123)"); }
  }

  score = Math.max(0, Math.min(100, score));

  let band, color, hexColor;
  if (score <= 40) { band = "Weak"; color = "weak"; hexColor = "#ef4444"; }
  else if (score <= 70) { band = "Moderate"; color = "moderate"; hexColor = "#f59e0b"; }
  else { band = "Strong"; color = "strong"; hexColor = "#10b981"; }

  let entropyLabel;
  if (entropy < 28) entropyLabel = "Very Weak";
  else if (entropy < 36) entropyLabel = "Weak";
  else if (entropy < 60) entropyLabel = "Moderate";
  else if (entropy < 128) entropyLabel = "Strong";
  else entropyLabel = "Very Strong";

  const crackTime = estimateCrackTime(entropy);

  return {
    score, band, color, hexColor,
    entropy, entropyLabel,
    hasUpper, hasLower, hasNum, hasSpecial,
    len, feedback, passed,
    isCommon, hasKeyboard, hasRepeat, hasSequential,
    crackTime,
  };
}

function estimateCrackTime(entropy) {
  // Assume 10B hashes/sec (GPU brute force)
  const combinations = Math.pow(2, entropy);
  const seconds = combinations / (10e9 * 2); // average half
  if (seconds < 1) return "Instantly";
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} minutes`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} hours`;
  if (seconds < 2592000) return `${Math.round(seconds / 86400)} days`;
  if (seconds < 31536000) return `${Math.round(seconds / 2592000)} months`;
  if (seconds < 31536000000) return `${Math.round(seconds / 31536000)} years`;
  return "Centuries+";
}

function generatePassword(length = 16) {
  const upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const lower = "abcdefghijklmnopqrstuvwxyz";
  const nums = "0123456789";
  const special = "!@#$%^&*()-_=+[]{}|;:,.<>?";
  const all = upper + lower + nums + special;
  let pwd = [
    upper[Math.floor(Math.random() * upper.length)],
    lower[Math.floor(Math.random() * lower.length)],
    nums[Math.floor(Math.random() * nums.length)],
    special[Math.floor(Math.random() * special.length)],
  ];
  for (let i = 4; i < length; i++) {
    pwd.push(all[Math.floor(Math.random() * all.length)]);
  }
  return pwd.sort(() => Math.random() - 0.5).join("");
}

// --- Gauge Component ---
function Gauge({ score, color }) {
  const radius = 80;
  const stroke = 12;
  const normalizedRadius = radius - stroke / 2;
  const circumference = Math.PI * normalizedRadius; // half circle
  const offset = circumference - (score / 100) * circumference;

  const colorMap = { weak: "#ef4444", moderate: "#f59e0b", strong: "#10b981" };
  const strokeColor = colorMap[color] || "#64748b";

  return (
    <svg width={200} height={120} viewBox="0 0 200 120" style={{ overflow: "visible" }}>
      {/* Background arc */}
      <path
        d={`M ${stroke/2 + (normalizedRadius)} 100 A ${normalizedRadius} ${normalizedRadius} 0 0 0 ${200 - stroke/2 - normalizedRadius} 100`}
        fill="none"
        stroke="#1e293b"
        strokeWidth={stroke}
        strokeLinecap="round"
      />
      {/* Foreground arc */}
      <path
        d={`M ${stroke/2 + (normalizedRadius)} 100 A ${normalizedRadius} ${normalizedRadius} 0 0 0 ${200 - stroke/2 - normalizedRadius} 100`}
        fill="none"
        stroke={strokeColor}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        style={{ transition: "stroke-dashoffset 0.6s ease, stroke 0.4s ease" }}
      />
      {/* Score text */}
      <text x="100" y="88" textAnchor="middle" fontSize="32" fontWeight="800"
        fill={strokeColor} fontFamily="'Courier New', monospace"
        style={{ transition: "fill 0.4s ease" }}
      >
        {score}
      </text>
      <text x="100" y="110" textAnchor="middle" fontSize="11" fill="#64748b" fontFamily="monospace" letterSpacing="2">
        / 100
      </text>
    </svg>
  );
}

// --- CheckRow ---
function CheckRow({ label, pass, detail }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 10, padding: "7px 0",
      borderBottom: "1px solid #0f172a"
    }}>
      <span style={{
        width: 22, height: 22, borderRadius: "50%", display: "flex", alignItems: "center",
        justifyContent: "center", flexShrink: 0,
        background: pass ? "rgba(16,185,129,0.15)" : "rgba(239,68,68,0.12)",
        border: `1.5px solid ${pass ? "#10b981" : "#ef4444"}`,
        fontSize: 12, color: pass ? "#10b981" : "#ef4444",
        fontWeight: "bold"
      }}>
        {pass ? "✓" : "✗"}
      </span>
      <span style={{ flex: 1, fontSize: 13, color: "#cbd5e1", fontFamily: "monospace" }}>{label}</span>
      {detail && <span style={{ fontSize: 11, color: "#64748b", fontFamily: "monospace" }}>{detail}</span>}
    </div>
  );
}

// --- Hash Visualizer ---
function HashVisualizerSection({ password }) {
  const [bcryptHash] = useState(() => {
    // Simulated bcrypt-style hash representation
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789./";
    let h = "";
    for (let i = 0; i < 53; i++) {
      const code = (password.charCodeAt(i % password.length) * 31 + i * 17 + i * i * 3) % chars.length;
      h += chars[Math.abs(code)];
    }
    return `$2b$12$${h}`;
  });

  return (
    <div style={{
      background: "#0a0e1a", border: "1px solid #1e293b", borderRadius: 8,
      padding: 16, marginTop: 8
    }}>
      <div style={{ fontSize: 11, color: "#475569", fontFamily: "monospace", marginBottom: 8, letterSpacing: 1 }}>
        SIMULATED BCRYPT HASH (cost=12)
      </div>
      <div style={{
        fontSize: 11, color: "#38bdf8", fontFamily: "'Courier New', monospace",
        wordBreak: "break-all", lineHeight: 1.8, letterSpacing: 0.5
      }}>
        {bcryptHash}
      </div>
      <div style={{ marginTop: 12, display: "flex", gap: 16, flexWrap: "wrap" }}>
        {[
          { label: "Algorithm", val: "bcrypt" },
          { label: "Cost Factor", val: "12" },
          { label: "Salt", val: "22 chars (built-in)" },
          { label: "Output", val: "60 chars" },
        ].map(({ label, val }) => (
          <div key={label} style={{ flex: "1 1 100px" }}>
            <div style={{ fontSize: 10, color: "#475569", fontFamily: "monospace", letterSpacing: 1 }}>{label}</div>
            <div style={{ fontSize: 12, color: "#94a3b8", fontFamily: "monospace", marginTop: 2 }}>{val}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- Entropy Bar ---
function EntropyBar({ entropy }) {
  const max = 128;
  const pct = Math.min(100, (entropy / max) * 100);
  let color = "#ef4444";
  if (entropy >= 36) color = "#f59e0b";
  if (entropy >= 60) color = "#10b981";
  if (entropy >= 128) color = "#6366f1";

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontSize: 11, color: "#64748b", fontFamily: "monospace", letterSpacing: 1 }}>ENTROPY</span>
        <span style={{ fontSize: 12, color, fontFamily: "monospace", fontWeight: 700 }}>{entropy} bits</span>
      </div>
      <div style={{ height: 6, background: "#1e293b", borderRadius: 4, overflow: "hidden" }}>
        <div style={{
          height: "100%", width: `${pct}%`, background: color, borderRadius: 4,
          transition: "width 0.5s ease, background 0.4s ease"
        }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
        {["Very Weak", "Weak", "Moderate", "Strong", "Very Strong"].map((l, i) => (
          <span key={l} style={{ fontSize: 9, color: "#334155", fontFamily: "monospace" }}>{l}</span>
        ))}
      </div>
    </div>
  );
}

export default function PasswordSecurityAnalyzer() {
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);
  const [genLen, setGenLen] = useState(16);
  const [activeTab, setActiveTab] = useState("analysis");
  const result = password ? analyzePassword(password) : null;
  const inputRef = useRef();

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  const handleGenerate = () => {
    const pwd = generatePassword(genLen);
    setPassword(pwd);
    setShow(true);
  };

  const bandColor = result ? result.hexColor : "#334155";

  return (
    <div style={{
      minHeight: "100vh",
      background: "#030712",
      fontFamily: "'Courier New', Courier, monospace",
      color: "#e2e8f0",
      padding: "0",
    }}>
      {/* Header */}
      <div style={{
        background: "linear-gradient(135deg, #0a0e1a 0%, #0f172a 60%, #0a1628 100%)",
        borderBottom: "1px solid #1e293b",
        padding: "24px 32px 20px",
      }}>
        <div style={{ maxWidth: 900, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 6 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 8,
              background: "rgba(99,102,241,0.15)",
              border: "1.5px solid #6366f1",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 20
            }}>🔐</div>
            <div>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, letterSpacing: 2, color: "#f1f5f9" }}>
                PASSWORD SECURITY ANALYZER
              </h1>
              <p style={{ margin: 0, fontSize: 11, color: "#475569", letterSpacing: 2, marginTop: 2 }}>
                CRYPTOGRAPHIC ANALYSIS ENGINE · NETWORK SECURITY PRINCIPLES
              </p>
            </div>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 900, margin: "0 auto", padding: "28px 20px" }}>

        {/* Stats Banner */}
        <div style={{
          display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12, marginBottom: 28
        }}>
          {[
            { val: "80%", label: "of breaches from weak passwords" },
            { val: "4.1B", label: "records exposed in 2023" },
            { val: "$4.5M", label: "avg breach cost globally" },
          ].map(({ val, label }) => (
            <div key={val} style={{
              background: "#0a0e1a", border: "1px solid #1e293b", borderRadius: 8,
              padding: "14px 16px", textAlign: "center"
            }}>
              <div style={{ fontSize: 26, fontWeight: 900, color: "#6366f1", letterSpacing: 1 }}>{val}</div>
              <div style={{ fontSize: 11, color: "#475569", marginTop: 4, lineHeight: 1.4 }}>{label}</div>
            </div>
          ))}
        </div>

        {/* Input Area */}
        <div style={{
          background: "#0a0e1a", border: "1px solid #1e293b", borderRadius: 10,
          padding: 20, marginBottom: 20
        }}>
          <label style={{ fontSize: 11, color: "#64748b", letterSpacing: 2, display: "block", marginBottom: 10 }}>
            ENTER PASSWORD TO ANALYZE
          </label>
          <div style={{ position: "relative", display: "flex", gap: 10 }}>
            <input
              ref={inputRef}
              type={show ? "text" : "password"}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Type or paste your password..."
              style={{
                flex: 1,
                background: "#030712",
                border: `2px solid ${result ? bandColor : "#1e293b"}`,
                borderRadius: 8,
                padding: "13px 16px",
                fontSize: 16,
                color: "#f1f5f9",
                outline: "none",
                fontFamily: "'Courier New', monospace",
                letterSpacing: show ? 1 : 3,
                transition: "border-color 0.3s ease"
              }}
            />
            <button
              onClick={() => setShow(!show)}
              style={{
                background: "#0f172a", border: "1.5px solid #1e293b", borderRadius: 8,
                padding: "0 16px", color: "#64748b", cursor: "pointer", fontSize: 18,
                flexShrink: 0
              }}
              title={show ? "Hide" : "Show"}
            >
              {show ? "🙈" : "👁️"}
            </button>
            <button
              onClick={() => handleCopy(password)}
              disabled={!password}
              style={{
                background: "#0f172a", border: "1.5px solid #1e293b", borderRadius: 8,
                padding: "0 14px", color: copied ? "#10b981" : "#64748b", cursor: "pointer",
                fontSize: 14, flexShrink: 0, transition: "color 0.3s"
              }}
              title="Copy"
            >
              {copied ? "✓" : "⎘"}
            </button>
          </div>

          {/* Generator Row */}
          <div style={{
            display: "flex", alignItems: "center", gap: 12, marginTop: 14,
            flexWrap: "wrap"
          }}>
            <span style={{ fontSize: 11, color: "#475569", letterSpacing: 1 }}>GENERATE:</span>
            <input
              type="range" min={8} max={32} value={genLen}
              onChange={e => setGenLen(Number(e.target.value))}
              style={{ flex: 1, minWidth: 100, accentColor: "#6366f1" }}
            />
            <span style={{ fontSize: 12, color: "#94a3b8", width: 60 }}>{genLen} chars</span>
            <button
              onClick={handleGenerate}
              style={{
                background: "rgba(99,102,241,0.15)",
                border: "1.5px solid #6366f1",
                borderRadius: 7,
                padding: "8px 18px",
                color: "#a5b4fc",
                cursor: "pointer",
                fontSize: 12,
                fontFamily: "monospace",
                letterSpacing: 1,
                fontWeight: 700,
                transition: "background 0.2s"
              }}
            >
              ⟳ GENERATE STRONG
            </button>
          </div>
        </div>

        {/* Results Area */}
        {result ? (
          <div>
            {/* Score + Gauge */}
            <div style={{
              background: "#0a0e1a", border: `1px solid ${bandColor}33`, borderRadius: 10,
              padding: 24, marginBottom: 20,
              display: "grid", gridTemplateColumns: "200px 1fr", gap: 28,
              alignItems: "center"
            }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <Gauge score={result.score} color={result.color} />
                <div style={{
                  fontSize: 14, fontWeight: 900, letterSpacing: 3, color: bandColor,
                  marginTop: 2
                }}>
                  {result.band.toUpperCase()}
                </div>
                <div style={{ fontSize: 11, color: "#475569", letterSpacing: 1 }}>SECURITY SCORE</div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <EntropyBar entropy={result.entropy} />
                <div style={{
                  display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10
                }}>
                  <div style={{ background: "#030712", borderRadius: 7, padding: "10px 14px" }}>
                    <div style={{ fontSize: 10, color: "#475569", letterSpacing: 1, marginBottom: 4 }}>ENTROPY CLASS</div>
                    <div style={{ fontSize: 14, color: "#94a3b8", fontWeight: 700 }}>{result.entropyLabel}</div>
                  </div>
                  <div style={{ background: "#030712", borderRadius: 7, padding: "10px 14px" }}>
                    <div style={{ fontSize: 10, color: "#475569", letterSpacing: 1, marginBottom: 4 }}>EST. CRACK TIME</div>
                    <div style={{
                      fontSize: 13, fontWeight: 700,
                      color: result.score <= 40 ? "#ef4444" : result.score <= 70 ? "#f59e0b" : "#10b981"
                    }}>
                      {result.crackTime}
                    </div>
                  </div>
                  <div style={{ background: "#030712", borderRadius: 7, padding: "10px 14px" }}>
                    <div style={{ fontSize: 10, color: "#475569", letterSpacing: 1, marginBottom: 4 }}>LENGTH</div>
                    <div style={{ fontSize: 14, color: "#94a3b8", fontWeight: 700 }}>{result.len} characters</div>
                  </div>
                  <div style={{ background: "#030712", borderRadius: 7, padding: "10px 14px" }}>
                    <div style={{ fontSize: 10, color: "#475569", letterSpacing: 1, marginBottom: 4 }}>ATTACK MODEL</div>
                    <div style={{ fontSize: 12, color: "#64748b" }}>10B hashes/sec GPU</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div style={{ display: "flex", gap: 4, marginBottom: 16 }}>
              {[
                { id: "analysis", label: "ANALYSIS" },
                { id: "criteria", label: "CRITERIA CHECK" },
                { id: "crypto", label: "CRYPTO LAYER" },
                { id: "network", label: "NETWORK LAYER" },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    background: activeTab === tab.id ? "rgba(99,102,241,0.2)" : "#0a0e1a",
                    border: `1.5px solid ${activeTab === tab.id ? "#6366f1" : "#1e293b"}`,
                    borderRadius: 7, padding: "8px 16px",
                    color: activeTab === tab.id ? "#a5b4fc" : "#475569",
                    cursor: "pointer", fontSize: 11, fontFamily: "monospace",
                    letterSpacing: 1, fontWeight: 700, transition: "all 0.2s"
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div style={{
              background: "#0a0e1a", border: "1px solid #1e293b", borderRadius: 10, padding: 20
            }}>
              {activeTab === "analysis" && (
                <div>
                  {result.feedback.length > 0 && (
                    <div style={{ marginBottom: 20 }}>
                      <div style={{ fontSize: 11, color: "#ef4444", letterSpacing: 2, marginBottom: 10 }}>⚠ ISSUES FOUND</div>
                      {result.feedback.map((f, i) => (
                        <div key={i} style={{
                          display: "flex", gap: 10, alignItems: "flex-start",
                          padding: "8px 12px", borderRadius: 6, marginBottom: 6,
                          background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.2)"
                        }}>
                          <span style={{ color: "#ef4444", fontSize: 14, flexShrink: 0 }}>→</span>
                          <span style={{ fontSize: 13, color: "#fca5a5" }}>{f}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {result.passed.length > 0 && (
                    <div>
                      <div style={{ fontSize: 11, color: "#10b981", letterSpacing: 2, marginBottom: 10 }}>✓ PASSED CHECKS</div>
                      {result.passed.map((p, i) => (
                        <div key={i} style={{
                          display: "flex", gap: 10, alignItems: "flex-start",
                          padding: "8px 12px", borderRadius: 6, marginBottom: 6,
                          background: "rgba(16,185,129,0.07)", border: "1px solid rgba(16,185,129,0.2)"
                        }}>
                          <span style={{ color: "#10b981", fontSize: 14, flexShrink: 0 }}>✓</span>
                          <span style={{ fontSize: 13, color: "#6ee7b7" }}>{p}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === "criteria" && (
                <div>
                  <div style={{ fontSize: 11, color: "#64748b", letterSpacing: 2, marginBottom: 14 }}>SCORING CRITERIA BREAKDOWN</div>
                  <CheckRow label="Length ≥ 8 characters" pass={result.len >= 8} detail={`${result.len} chars`} />
                  <CheckRow label="Length ≥ 12 characters (recommended)" pass={result.len >= 12} detail={result.len >= 12 ? "+20 pts" : "+10 pts if ≥8"} />
                  <CheckRow label="Uppercase letters (A–Z)" pass={result.hasUpper} detail="+15 pts" />
                  <CheckRow label="Lowercase letters (a–z)" pass={result.hasLower} detail="+10 pts" />
                  <CheckRow label="Numbers (0–9)" pass={result.hasNum} detail="+15 pts" />
                  <CheckRow label="Special symbols (!@#$%^&*)" pass={result.hasSpecial} detail="+20 pts" />
                  <CheckRow label="Entropy ≥ 60 bits" pass={result.entropy >= 60} detail={`${result.entropy} bits`} />
                  <CheckRow label="Not a common password" pass={!result.isCommon} detail={result.isCommon ? "–20 pts" : "+10 pts"} />
                  <CheckRow label="No keyboard patterns (qwerty etc.)" pass={!result.hasKeyboard} detail={result.hasKeyboard ? "–10 pts" : "✓"} />
                  <CheckRow label="No repeated characters (aaa, 111)" pass={!result.hasRepeat} detail={result.hasRepeat ? "–5 pts" : "✓"} />
                  <CheckRow label="No sequential patterns (abc, 123)" pass={!result.hasSequential} detail={result.hasSequential ? "–5 pts" : "✓"} />
                </div>
              )}

              {activeTab === "crypto" && (
                <div>
                  <div style={{ fontSize: 11, color: "#64748b", letterSpacing: 2, marginBottom: 14 }}>CRYPTOGRAPHIC PROTECTION LAYER</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
                    {[
                      { algo: "bcrypt", desc: "Adaptive cost factor · Built-in salt · Industry standard", badge: "RECOMMENDED" },
                      { algo: "Argon2", desc: "Memory-hard · PHC winner · Best for modern systems", badge: "BEST" },
                      { algo: "scrypt", desc: "Memory + CPU intensive · GPU/ASIC resistant", badge: "STRONG" },
                      { algo: "PBKDF2", desc: "Key derivation · Configurable iterations · NIST approved", badge: "COMPLIANT" },
                    ].map(({ algo, desc, badge }) => (
                      <div key={algo} style={{
                        background: "#030712", border: "1px solid #1e293b", borderRadius: 8,
                        padding: 14
                      }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
                          <span style={{ fontSize: 15, fontWeight: 800, color: "#38bdf8" }}>{algo}</span>
                          <span style={{
                            fontSize: 9, color: "#6366f1", border: "1px solid #6366f1",
                            borderRadius: 4, padding: "2px 6px", letterSpacing: 1
                          }}>{badge}</span>
                        </div>
                        <div style={{ fontSize: 11, color: "#64748b", lineHeight: 1.5 }}>{desc}</div>
                      </div>
                    ))}
                  </div>

                  <div style={{ fontSize: 11, color: "#64748b", letterSpacing: 2, marginBottom: 10 }}>SALTING & ENCRYPTION</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 16 }}>
                    {[
                      { label: "Salt", detail: "Unique random string per password · Prevents rainbow tables" },
                      { label: "Pepper", detail: "Secret server-side key · Extra layer even if DB leaked" },
                      { label: "AES-256-GCM", detail: "Encrypts sensitive stored fields at rest" },
                    ].map(({ label, detail }) => (
                      <div key={label} style={{
                        background: "#030712", border: "1px solid #1e293b", borderRadius: 8, padding: 12
                      }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "#a5b4fc", marginBottom: 6 }}>{label}</div>
                        <div style={{ fontSize: 11, color: "#64748b", lineHeight: 1.5 }}>{detail}</div>
                      </div>
                    ))}
                  </div>

                  {password && <HashVisualizerSection password={password} />}
                </div>
              )}

              {activeTab === "network" && (
                <div>
                  <div style={{ fontSize: 11, color: "#64748b", letterSpacing: 2, marginBottom: 14 }}>NETWORK SECURITY LAYER</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    {[
                      {
                        title: "HTTPS / TLS 1.3",
                        icon: "🔒",
                        items: ["End-to-end encryption of all transmissions", "Certificate pinning (prevents MITM)", "Perfect Forward Secrecy with ECDHE", "HSTS header enforces HTTPS-only"]
                      },
                      {
                        title: "Rate Limiting",
                        icon: "⏱",
                        items: ["Max 5 failed attempts per IP/min", "Progressive delay after failures", "CAPTCHA on suspicious activity", "Account lockout after 10 failures"]
                      },
                      {
                        title: "WAF / Firewall",
                        icon: "🛡",
                        items: ["Blocks SQL injection & XSS attempts", "IP reputation filtering", "Geofencing capabilities", "Real-time threat intelligence feeds"]
                      },
                      {
                        title: "IDS / Monitoring",
                        icon: "📡",
                        items: ["Detects credential stuffing patterns", "Anomaly detection algorithms", "Automated threat response", "Audit logs for all auth events"]
                      },
                    ].map(({ title, icon, items }) => (
                      <div key={title} style={{
                        background: "#030712", border: "1px solid #1e293b", borderRadius: 8, padding: 16
                      }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                          <span style={{ fontSize: 18 }}>{icon}</span>
                          <span style={{ fontSize: 12, fontWeight: 800, color: "#94a3b8", letterSpacing: 1 }}>{title}</span>
                        </div>
                        {items.map((item, i) => (
                          <div key={i} style={{
                            fontSize: 11, color: "#64748b", padding: "5px 0",
                            borderTop: i === 0 ? "none" : "1px solid #0f172a",
                            display: "flex", gap: 8
                          }}>
                            <span style={{ color: "#475569", flexShrink: 0 }}>›</span>
                            {item}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>

                  {/* Auth Flow */}
                  <div style={{ marginTop: 20 }}>
                    <div style={{ fontSize: 11, color: "#64748b", letterSpacing: 2, marginBottom: 12 }}>AUTHENTICATION VERIFICATION FLOW</div>
                    <div style={{ display: "flex", gap: 0, overflowX: "auto", paddingBottom: 4 }}>
                      {[
                        { n: "1", label: "Login Request", sub: "via HTTPS" },
                        { n: "2", label: "Rate Limit", sub: "IP + CAPTCHA" },
                        { n: "3", label: "Fetch Hash", sub: "hash + salt" },
                        { n: "4", label: "Re-hash", sub: "same salt + pepper" },
                        { n: "5", label: "Constant-time Cmp", sub: "prevents timing attacks" },
                        { n: "6", label: "JWT Token", sub: "on success" },
                      ].map(({ n, label, sub }, i, arr) => (
                        <div key={n} style={{ display: "flex", alignItems: "center" }}>
                          <div style={{
                            background: "#0a0e1a", border: "1px solid #1e293b", borderRadius: 8,
                            padding: "10px 12px", textAlign: "center", minWidth: 100, flexShrink: 0
                          }}>
                            <div style={{ fontSize: 18, fontWeight: 900, color: "#6366f1" }}>{n}</div>
                            <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2, fontWeight: 700 }}>{label}</div>
                            <div style={{ fontSize: 10, color: "#475569", marginTop: 2 }}>{sub}</div>
                          </div>
                          {i < arr.length - 1 && (
                            <div style={{ color: "#1e293b", fontSize: 20, padding: "0 4px", flexShrink: 0 }}>→</div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div style={{
            background: "#0a0e1a", border: "1px dashed #1e293b", borderRadius: 10,
            padding: 48, textAlign: "center", color: "#334155"
          }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>🔑</div>
            <div style={{ fontSize: 14, letterSpacing: 2 }}>ENTER A PASSWORD TO BEGIN ANALYSIS</div>
            <div style={{ fontSize: 11, marginTop: 8, color: "#1e293b" }}>
              Entropy · Scoring · Cryptographic recommendations
            </div>
          </div>
        )}

        {/* Footer */}
        <div style={{
          marginTop: 32, borderTop: "1px solid #0f172a", paddingTop: 20,
          display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8
        }}>
          <div style={{ fontSize: 10, color: "#1e293b", letterSpacing: 1 }}>
            NIST SP 800-63B · OWASP · GDPR · ISO 27001
          </div>
          <div style={{ fontSize: 10, color: "#1e293b", letterSpacing: 1 }}>
            CNS PROJECT · SECURE SYSTEMS · CRYPTOGRAPHIC DEFENSE
          </div>
        </div>
      </div>
    </div>
  );
}
