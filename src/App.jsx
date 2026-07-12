import React, { useEffect, useRef, useState } from "react";

/* ---------------- Mock data (stands in for the Express backend) ---------------- */

const TRAINS = [
  { id: "T101", name: "Chennai Express", type: "train", platform: "4", status: "On Time", departure: "14:20" },
  { id: "T102", name: "Coromandel Express", type: "train", platform: "2", status: "Delayed 10 min", departure: "15:05" },
  { id: "M201", name: "Blue Line Metro", type: "metro", platform: "1A", status: "On Time", departure: "Every 4 min" },
  { id: "M202", name: "Green Line Metro", type: "metro", platform: "2B", status: "On Time", departure: "Every 6 min" },
  { id: "T103", name: "Shatabdi Express", type: "train", platform: "7", status: "Platform Changed", departure: "16:40" }
];

const STATION_MAP = {
  stationName: "Chennai Central",
  nodes: [
    { id: "entrance", label: "Main Entrance", type: "entrance", level: "Ground Floor", x: 6, y: 50 },
    { id: "ticket", label: "Ticket Counter", type: "ticket", level: "Ground Floor", x: 20, y: 28 },
    { id: "security", label: "Security Check", type: "security", level: "Ground Floor", x: 20, y: 72 },
    { id: "shop1", label: "Book Stall", type: "shop", level: "Ground Floor", x: 34, y: 18 },
    { id: "restroom1", label: "Restroom", type: "restroom", level: "Ground Floor", x: 34, y: 82 },
    { id: "escalator1", label: "Escalator", type: "escalator", level: "Ground Floor", x: 48, y: 50 },
    { id: "concourse", label: "Concourse Hall", type: "junction", level: "Concourse", x: 56, y: 50 },
    { id: "shop2", label: "Food Court", type: "shop", level: "Concourse", x: 66, y: 24 },
    { id: "restroom2", label: "Restroom", type: "restroom", level: "Concourse", x: 66, y: 76 },
    { id: "escalator2", label: "Escalator", type: "escalator", level: "Concourse", x: 80, y: 50 },
    { id: "platform2", label: "Platform 2", type: "platform", level: "Platform Level", x: 93, y: 18 },
    { id: "platform4", label: "Platform 4", type: "platform", level: "Platform Level", x: 93, y: 45 },
    { id: "platform7", label: "Platform 7", type: "platform", level: "Platform Level", x: 93, y: 72 },
    { id: "lift1", label: "Lift (Accessible)", type: "lift", level: "Platform Level", x: 80, y: 88 }
  ],
  edges: [
    ["entrance", "ticket"], ["entrance", "security"],
    ["ticket", "shop1"], ["security", "restroom1"],
    ["shop1", "escalator1"], ["restroom1", "escalator1"],
    ["escalator1", "concourse"],
    ["concourse", "shop2"], ["concourse", "restroom2"],
    ["shop2", "escalator2"], ["restroom2", "escalator2"],
    ["escalator2", "platform2"], ["escalator2", "platform4"],
    ["escalator2", "platform7"], ["escalator2", "lift1"]
  ],
  platformNodeMap: { "2": "platform2", "4": "platform4", "7": "platform7" }
};

const INITIAL_ALERTS = [
  { id: "a1", severity: "warning", message: "Shatabdi Express (T103): platform changed from 5 to 7." },
  { id: "a2", severity: "info", message: "Coromandel Express (T102) is running 10 minutes late." },
  { id: "a3", severity: "critical", message: "Heavy crowding near Escalator 2 - try the lift near Platform 7." }
];

const ICONS = {
  entrance: "\u21E5",
  ticket: "\uD83C\uDFAB",
  security: "\uD83D\uDEE1",
  shop: "\uD83D\uDECD",
  restroom: "\uD83D\uDEBB",
  escalator: "\u2B06",
  lift: "\uD83D\uDED7",
  junction: "\u25C6",
  platform: "\uD83D\uDE89"
};

function findRoute(fromId, toId) {
  const adjacency = {};
  STATION_MAP.nodes.forEach((n) => { adjacency[n.id] = []; });
  STATION_MAP.edges.forEach(([a, b]) => {
    adjacency[a].push(b);
    adjacency[b].push(a);
  });

  const visited = { [fromId]: true };
  const queue = [[fromId]];

  while (queue.length) {
    const path = queue.shift();
    const last = path[path.length - 1];
    if (last === toId) {
      return path.map((id) => STATION_MAP.nodes.find((n) => n.id === id));
    }
    const neighbors = adjacency[last] || [];
    for (let i = 0; i < neighbors.length; i++) {
      const next = neighbors[i];
      if (!visited[next]) {
        visited[next] = true;
        queue.push(path.concat([next]));
      }
    }
  }
  return [];
}

function statusClass(status) {
  if (/delay/i.test(status)) return "text-amber-400";
  if (/change/i.test(status)) return "text-red-400";
  return "text-emerald-400";
}

/* ---------------- Signature element: transit line diagram ---------------- */

function LineProgress({ steps, activeIndex, onSelect }) {
  if (!steps || steps.length === 0) return null;
  const n = steps.length;
  const width = Math.max(n * 60, 60);

  return (
    <div style={{ overflowX: "auto", marginBottom: 16 }}>
      <svg viewBox={"0 0 " + width + " 44"} style={{ display: "block", height: 44, minWidth: "100%" }} preserveAspectRatio="none">
        <line x1={30} y1={22} x2={width - 30} y2={22} stroke="#232b4a" strokeWidth={3} />
        <line x1={30} y1={22} x2={30 + activeIndex * 60} y2={22} stroke="#3b82f6" strokeWidth={3} />
        {steps.map((s, i) => (
          <g key={s.id} transform={"translate(" + (30 + i * 60) + ", 22)"} onClick={() => onSelect(i)} style={{ cursor: "pointer" }}>
            {i === activeIndex && <circle r={13} fill="none" stroke="#fbbf24" strokeWidth={1.5} opacity={0.5} />}
            <circle
              r={i === activeIndex ? 8 : 6}
              fill={i < activeIndex ? "#3b82f6" : i === activeIndex ? "#fbbf24" : "#171d38"}
              stroke={i < activeIndex ? "#3b82f6" : i === activeIndex ? "#fbbf24" : "#232b4a"}
              strokeWidth={2}
            />
          </g>
        ))}
      </svg>
      <div style={{ display: "flex" }}>
        {steps.map((s, i) => (
          <button
            key={s.id}
            onClick={() => onSelect(i)}
            style={{
              width: 60,
              background: "none",
              border: "none",
              fontSize: 10,
              fontFamily: "monospace",
              textAlign: "center",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              padding: "4px 2px",
              color: i === activeIndex ? "#fbbf24" : "#64748b",
              fontWeight: i === activeIndex ? 700 : 400,
              cursor: "pointer"
            }}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------------- App ---------------- */

export default function StationNavApp() {
  const [screen, setScreen] = useState("login");
  const [phone, setPhone] = useState("");
  const [demoOtp, setDemoOtp] = useState(null);
  const [selectedTrain, setSelectedTrain] = useState(null);
  const [alerts] = useState(INITIAL_ALERTS);
  const [dismissed, setDismissed] = useState({});

  const visibleAlerts = alerts.filter((a) => !dismissed[a.id]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-2 mb-6 font-mono text-xs tracking-widest text-amber-400">
          <span className="w-2 h-2 rounded-full bg-amber-400" />
          STATION NAV
        </div>

        {screen !== "login" && screen !== "otp" && visibleAlerts.length > 0 && (
          <div className="flex flex-col gap-2 mb-6">
            {visibleAlerts.map((a) => (
              <div
                key={a.id}
                className={
                  "flex items-center gap-3 rounded-lg border px-4 py-3 text-sm bg-slate-900 " +
                  (a.severity === "critical" ? "border-red-500" : a.severity === "warning" ? "border-amber-400" : "border-blue-400")
                }
              >
                <span
                  className={
                    "font-mono text-xs tracking-widest uppercase px-2 py-0.5 rounded-full " +
                    (a.severity === "critical" ? "bg-red-500 bg-opacity-10 text-red-400" : a.severity === "warning" ? "bg-amber-400 bg-opacity-10 text-amber-400" : "bg-blue-400 bg-opacity-10 text-blue-400")
                  }
                >
                  {a.severity === "critical" ? "Alert" : a.severity === "warning" ? "Notice" : "Update"}
                </span>
                <span className="flex-1 text-slate-100">{a.message}</span>
                <button
                  className="text-slate-500 hover:text-slate-200 text-lg leading-none"
                  onClick={() => setDismissed((prev) => Object.assign({}, prev, { [a.id]: true }))}
                >
                  &times;
                </button>
              </div>
            ))}
          </div>
        )}

        {screen === "login" && (
          <LoginScreen
            onOtpSent={(p, otp) => { setPhone(p); setDemoOtp(otp); setScreen("otp"); }}
          />
        )}

        {screen === "otp" && (
          <OtpScreen
            phone={phone}
            demoOtp={demoOtp}
            onVerified={() => setScreen("search")}
            onBack={() => setScreen("login")}
          />
        )}

        {screen === "search" && (
          <SearchScreen onSelectTrain={(t) => { setSelectedTrain(t); setScreen("map"); }} />
        )}

        {screen === "map" && selectedTrain && (
          <MapScreen train={selectedTrain} onBack={() => setScreen("search")} />
        )}
      </div>
    </div>
  );
}

/* ---------------- Login ---------------- */

function LoginScreen({ onOtpSent }) {
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleSubmit(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (!/^\d{10}$/.test(phone)) { setError("Enter a valid 10-digit phone number."); return; }
    setError("");
    setLoading(true);
    setTimeout(() => {
      const otp = String(Math.floor(100000 + Math.random() * 900000));
      setLoading(false);
      onOtpSent(phone, otp);
    }, 500);
  }

  return (
    <div className="max-w-md mx-auto mt-12">
      <h1 className="text-3xl font-black mb-2">Find your platform, fast.</h1>
      <p className="text-slate-400 mb-8 leading-relaxed">
        Log in with your phone number to get live directions, platform alerts, and station facilities, all in one map.
      </p>
      <div className="flex flex-col gap-3">
        <label className="text-xs uppercase tracking-wider text-slate-400 font-bold">Phone number</label>
        <div className="flex items-center bg-slate-900 border-2 border-slate-800 rounded-lg overflow-hidden">
          <span className="px-3 py-4 font-mono text-slate-400 border-r-2 border-slate-800">+91</span>
          <input
            type="tel"
            inputMode="numeric"
            maxLength={10}
            placeholder="98765 43210"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
            onKeyDown={(e) => { if (e.key === "Enter") handleSubmit(e); }}
            className="flex-1 bg-transparent px-3 py-4 font-mono text-lg outline-none"
          />
        </div>
        {error && <p className="text-red-400 text-sm font-semibold">{error}</p>}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading}
          className="mt-2 bg-amber-400 text-slate-900 font-black uppercase tracking-wide py-3.5 rounded-lg hover:brightness-110 disabled:opacity-60"
        >
          {loading ? "Sending OTP..." : "Send OTP"}
        </button>
      </div>
    </div>
  );
}

/* ---------------- OTP ---------------- */

function OtpScreen({ phone, demoOtp, onVerified, onBack }) {
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const refs = useRef([]);

  function updateDigit(i, val) {
    if (!/^\d?$/.test(val)) return;
    const next = digits.slice();
    next[i] = val;
    setDigits(next);
    if (val && i < 5 && refs.current[i + 1]) refs.current[i + 1].focus();
  }

  function handleKeyDown(i, e) {
    if (e.key === "Backspace" && !digits[i] && i > 0 && refs.current[i - 1]) {
      refs.current[i - 1].focus();
    }
  }

  function handleSubmit(e) {
    if (e && e.preventDefault) e.preventDefault();
    const otp = digits.join("");
    if (otp.length !== 6) { setError("Enter the 6-digit code sent to your phone."); return; }
    setLoading(true);
    setError("");
    setTimeout(() => {
      setLoading(false);
      if (otp !== demoOtp) { setError("Incorrect OTP. Check the demo code below."); return; }
      onVerified();
    }, 500);
  }

  return (
    <div className="max-w-md mx-auto mt-12">
      <button onClick={onBack} className="text-slate-400 hover:text-slate-100 text-sm mb-6 font-semibold">&larr; Change number</button>
      <h1 className="text-3xl font-black mb-2">Enter the code</h1>
      <p className="text-slate-400 mb-1">We sent a 6-digit code to +91 {phone}.</p>
      <p className="text-blue-400 mb-8 font-mono text-sm">Demo code: {demoOtp}</p>
      <div className="flex flex-col gap-3">
        <div className="flex gap-2">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => { refs.current[i] = el; }}
              value={d}
              onChange={(e) => updateDigit(i, e.target.value)}
              onKeyDown={(e) => {
                handleKeyDown(i, e);
                if (e.key === "Enter") handleSubmit(e);
              }}
              inputMode="numeric"
              maxLength={1}
              className="w-11 h-14 text-center font-mono font-bold text-xl bg-slate-900 border-2 border-slate-800 rounded-lg outline-none focus:border-amber-400"
            />
          ))}
        </div>
        {error && <p className="text-red-400 text-sm font-semibold">{error}</p>}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading}
          className="mt-2 bg-amber-400 text-slate-900 font-black uppercase tracking-wide py-3.5 rounded-lg hover:brightness-110 disabled:opacity-60"
        >
          {loading ? "Verifying..." : "Verify & Continue"}
        </button>
      </div>
    </div>
  );
}

/* ---------------- Search ---------------- */

function SearchScreen({ onSelectTrain }) {
  const [query, setQuery] = useState("");
  const q = query.toLowerCase();
  const results = TRAINS.filter(
    (t) => t.name.toLowerCase().indexOf(q) !== -1 || t.id.toLowerCase().indexOf(q) !== -1
  );

  return (
    <div className="max-w-2xl mx-auto mt-4">
      <h1 className="text-2xl font-black mb-1">Where are you headed?</h1>
      <p className="text-slate-400 mb-6">Search by train or metro name.</p>
      <div className="bg-slate-900 border-2 border-slate-800 rounded-lg mb-5">
        <input
          type="text"
          placeholder="e.g. Chennai Express, Blue Line..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
          className="w-full bg-transparent px-4 py-4 outline-none"
        />
      </div>
      <div className="border-2 border-slate-800 rounded-lg overflow-hidden">
        {results.length === 0 && <p className="p-6 text-center text-slate-500">No matches. Try a different name.</p>}
        {results.map((t) => (
          <button
            key={t.id}
            onClick={() => onSelectTrain(t)}
            className="w-full grid grid-cols-5 gap-3 items-center bg-slate-900 hover:bg-slate-800 border-b border-slate-800 last:border-b-0 px-4 py-4 text-left font-mono text-xs"
          >
            <span className="text-blue-400 tracking-wider font-bold">{t.type === "metro" ? "METRO" : "TRAIN"}</span>
            <span className="font-sans text-sm text-slate-100 font-semibold col-span-2">{t.name}</span>
            <span className={statusClass(t.status)}>{t.status}</span>
            <span className="text-slate-400 text-right">{t.departure}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Map ---------------- */

const FACILITY_FILTERS = [
  { type: "restroom", label: "Restrooms" },
  { type: "escalator", label: "Escalators" },
  { type: "lift", label: "Lifts" },
  { type: "shop", label: "Shops" },
  { type: "ticket", label: "Ticket Counters" }
];

function MapScreen({ train, onBack }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [filters, setFilters] = useState({});
  const [voiceOn, setVoiceOn] = useState(false);

  const targetNode = STATION_MAP.platformNodeMap[train.platform];
  const steps = targetNode ? findRoute("entrance", targetNode) : [];
  const routeIds = steps.map((s) => s.id);
  const walkMin = Math.max(1, Math.round(steps.length * 0.8));

  useEffect(() => {
    if (!voiceOn || !steps[stepIndex]) return;
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    const utter = new SpeechSynthesisUtterance("Step " + (stepIndex + 1) + ". Head to " + steps[stepIndex].label + ".");
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIndex, voiceOn]);

  function toggleFilter(type) {
    setFilters((prev) => {
      const next = Object.assign({}, prev);
      if (next[type]) delete next[type];
      else next[type] = true;
      return next;
    });
  }

  const activeFilterTypes = Object.keys(filters);
  const visibleFacilities = activeFilterTypes.length > 0
    ? STATION_MAP.nodes.filter((n) => filters[n.type])
    : [];
  const nodeById = {};
  STATION_MAP.nodes.forEach((n) => { nodeById[n.id] = n; });

  function isRouteEdge(a, b) {
    const ia = routeIds.indexOf(a);
    const ib = routeIds.indexOf(b);
    return ia !== -1 && ib !== -1 && Math.abs(ia - ib) === 1;
  }

  return (
    <div>
      <button onClick={onBack} className="text-slate-400 hover:text-slate-100 text-sm mb-4 font-semibold">&larr; Back to search</button>
      <div className="flex items-center gap-3 mb-5 flex-wrap">
        <h2 className="text-xl font-black">{train.name}</h2>
        <span className="font-mono text-xs px-2.5 py-1 rounded-full border-2 border-slate-700 text-slate-400 font-bold">Platform {train.platform}</span>
        <span className={"font-mono text-xs px-2.5 py-1 rounded-full border-2 border-slate-700 font-bold " + statusClass(train.status)}>{train.status}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-slate-900 border-2 border-slate-800 rounded-lg p-3">
          <svg viewBox="0 0 100 100" style={{ width: "100%", height: "60vh" }} role="img" aria-label={"Map of " + STATION_MAP.stationName}>
            {STATION_MAP.edges.map(([a, b], i) => {
              const na = nodeById[a];
              const nb = nodeById[b];
              const active = isRouteEdge(a, b);
              return (
                <line
                  key={i}
                  x1={na.x} y1={na.y} x2={nb.x} y2={nb.y}
                  stroke={active ? "#3b82f6" : "#232b4a"}
                  strokeWidth={active ? 0.8 : 0.4}
                />
              );
            })}
            {STATION_MAP.nodes.map((n) => {
              const onRoute = routeIds.indexOf(n.id) !== -1;
              const active = routeIds[stepIndex] === n.id;
              return (
                <g key={n.id} transform={"translate(" + n.x + "," + n.y + ")"}>
                  <circle
                    r={active ? 3.4 : onRoute ? 2.6 : 2}
                    fill={active ? "#fbbf24" : onRoute ? "rgba(59,130,246,0.25)" : "#171d38"}
                    stroke={active ? "#fbbf24" : onRoute ? "#3b82f6" : "#232b4a"}
                    strokeWidth={0.3}
                  />
                  <text x={0} y={-4} textAnchor="middle" fontSize={3.2}>{ICONS[n.type] || "\u2022"}</text>
                  <text x={0} y={6.5} textAnchor="middle" fontSize={2.4} fill="#64748b" fontFamily="monospace">{n.label}</text>
                </g>
              );
            })}
          </svg>
        </div>

        <aside className="flex flex-col gap-4">
          <div className="bg-slate-900 border-2 border-slate-800 rounded-lg p-4">
            <h3 className="text-xs uppercase tracking-wider text-slate-400 mb-3 font-black">Facilities</h3>
            <div className="flex flex-wrap gap-2">
              {FACILITY_FILTERS.map((f) => (
                <button
                  key={f.type}
                  onClick={() => toggleFilter(f.type)}
                  className={
                    "px-3 py-1.5 rounded-full text-sm border-2 font-semibold " +
                    (filters[f.type] ? "border-blue-400 text-blue-400" : "border-slate-700 text-slate-400 bg-slate-800")
                  }
                >
                  {f.label}
                </button>
              ))}
            </div>
            {visibleFacilities.length > 0 && (
              <ul className="mt-3 pl-4 text-sm text-slate-400 space-y-1.5 list-disc">
                {visibleFacilities.map((n) => <li key={n.id}>{n.label} - {n.level}</li>)}
              </ul>
            )}
          </div>

          <div className="bg-slate-900 border-2 border-slate-800 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs uppercase tracking-wider text-slate-400 font-black">Step-by-step guidance</h3>
              <button
                onClick={() => setVoiceOn((v) => !v)}
                className={"text-xs px-2.5 py-1 rounded-full border-2 font-bold " + (voiceOn ? "border-amber-400 text-amber-400" : "border-slate-700 text-slate-400 bg-slate-800")}
              >
                {voiceOn ? "Voice On" : "Voice Off"}
              </button>
            </div>
            <p className="font-mono text-sm text-blue-400 mb-3 font-bold">Estimated walk: {walkMin} min</p>

            <LineProgress steps={steps} activeIndex={stepIndex} onSelect={setStepIndex} />

            <ol className="flex flex-col gap-1.5" style={{ maxHeight: 260, overflowY: "auto" }}>
              {steps.map((s, i) => (
                <li
                  key={s.id}
                  onClick={() => setStepIndex(i)}
                  className={
                    "flex justify-between px-3 py-2.5 rounded-lg text-sm cursor-pointer border-2 " +
                    (i === stepIndex ? "border-amber-400 text-amber-400 bg-slate-800" : "border-transparent bg-slate-800 text-slate-100")
                  }
                >
                  <span>{s.label}</span>
                  <span className="font-mono text-xs text-slate-400">{s.level}</span>
                </li>
              ))}
            </ol>
            <div className="flex gap-2 mt-3">
              <button
                disabled={stepIndex === 0}
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="flex-1 py-2.5 rounded-lg border-2 border-slate-700 bg-slate-800 disabled:opacity-40 font-bold"
              >
                Previous
              </button>
              <button
                disabled={stepIndex >= steps.length - 1}
                onClick={() => setStepIndex((i) => Math.min(steps.length - 1, i + 1))}
                className="flex-1 py-2.5 rounded-lg border-2 border-slate-700 bg-slate-800 disabled:opacity-40 font-bold"
              >
                Next
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
