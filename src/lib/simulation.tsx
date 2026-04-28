import { useState, useEffect, useRef, useCallback } from "react";
import {
  LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { navigateToPage } from "./site";

// ════════════════════════════════════════════════════
// TYPES
// ════════════════════════════════════════════════════

type PolicyKey =
  | "roads" | "bridges" | "energy" | "water" | "digital"
  | "education" | "health" | "industry" | "tourism"
  | "agriculture" | "technology" | "environment"
  | "disaster_prep" | "governance";

type Weights = Record<PolicyKey, number>;

type SimEvent = {
  uid: string;
  id: string;
  title: string;
  emoji: string;
  severity: "low" | "mid" | "high";
  turns: number;
  desc: string;
  impact: Record<string, number>;
};

type FeedItem = {
  year: number;
  text: string;
  type: "positive" | "negative" | "warning" | "info";
};

type HistoryPoint = {
  year: number; gdp: number; di: number; poverty: number;
  happiness: number; treasury: number; stability: number;
  corruption: number; environment: number;
};

type SimState = {
  year: number; gdp: number; population: number;
  treasury: number; revenue: number; spending: number; deficit: number;
  inflation: number; poverty: number; corruption: number;
  stability: number; happiness: number; di: number;
  competitiveness: number; resilience: number; innovation: number;
  infrastructure: number; health: number; education: number;
  tech: number; industry: number; tourism: number; agriculture: number;
  governance: number; energy: number; water: number;
  roads: number; bridges: number; digital: number;
  disasterPrep: number; environment: number;
  activeEvents: SimEvent[];
  history: HistoryPoint[];
  feed: FeedItem[];
};

// ════════════════════════════════════════════════════
// POLICY DEFINITIONS
// ════════════════════════════════════════════════════

const POLICY_DEFS: {
  key: PolicyKey; label: string; emoji: string; desc: string; affects: string;
}[] = [
  { key: "roads",        label: "Roads & Highways",      emoji: "🛣️",  desc: "Physical connectivity drives trade, industry, and daily life.", affects: "Infrastructure, Industry, Tourism" },
  { key: "bridges",      label: "Bridges",                emoji: "🌉",  desc: "Critical links across Nepal's mountains and rivers. Vulnerable to floods and earthquakes.", affects: "Infrastructure, Resilience" },
  { key: "energy",       label: "Energy & Power",         emoji: "⚡",  desc: "Nepal has massive hydropower potential. Energy drives industry, digital, and agriculture.", affects: "Industry, Digital, Agriculture" },
  { key: "water",        label: "Water & Sanitation",     emoji: "💧",  desc: "Clean water reduces disease and improves agricultural yield. High rural impact.", affects: "Health, Agriculture, Environment" },
  { key: "digital",      label: "Digital Infrastructure", emoji: "🌐",  desc: "Internet and mobile multiply education, governance, and innovation effects.", affects: "Tech, Governance, Education" },
  { key: "education",    label: "Education",              emoji: "📚",  desc: "Most powerful long-run multiplier. Takes 3–5 years to show GDP effects but transforms everything.", affects: "Tech, Governance, Poverty" },
  { key: "health",       label: "Healthcare",             emoji: "🏥",  desc: "Healthier workers are more productive. Reduces poverty faster than income alone.", affects: "Poverty, Happiness, Productivity" },
  { key: "industry",     label: "Industry & Mfg",         emoji: "🏭",  desc: "Fastest GDP driver, but degrades environment. Nepal needs manufacturing to industrialize.", affects: "GDP, Employment — Environment ↓" },
  { key: "tourism",      label: "Tourism",                emoji: "⛰️",  desc: "Nepal's natural advantage. High-revenue, low-pollution — but depends on environment.", affects: "GDP, Happiness, Environment synergy" },
  { key: "agriculture",  label: "Agriculture",            emoji: "🌾",  desc: "Feeds the majority of Nepalis. Vulnerable to drought and floods.", affects: "Poverty, Food Security, Rural GDP" },
  { key: "technology",   label: "Technology & R&D",       emoji: "🔬",  desc: "Starts slow but creates a powerful innovation flywheel when education and digital are high.", affects: "Innovation, Industry, Digital" },
  { key: "environment",  label: "Environment",            emoji: "🌿",  desc: "Protects tourism, agriculture, and long-run GDP. Industry degrades it fast.", affects: "Tourism multiplier, Agriculture, Resilience" },
  { key: "disaster_prep",label: "Disaster Prep",          emoji: "🛡️",  desc: "Reduces earthquake/flood damage by up to 65%. Nepal is extremely vulnerable to both.", affects: "Resilience, All sector protection" },
  { key: "governance",   label: "Governance & Law",       emoji: "⚖️",  desc: "Most underrated policy. Reduces corruption, which leaks revenue from every sector.", affects: "Corruption ↓, Revenue ↑, All sectors" },
];

const POLICY_KEYS = POLICY_DEFS.map(p => p.key) as PolicyKey[];

const DEFAULT_WEIGHTS: Weights = {
  roads: 9, bridges: 4, energy: 8, water: 6, digital: 5,
  education: 12, health: 10, industry: 8, tourism: 5,
  agriculture: 7, technology: 5, environment: 5,
  disaster_prep: 5, governance: 11,
};

const RAW_STRATEGIES: Record<string, Record<string, number>> = {
  "Balanced":            { ...DEFAULT_WEIGHTS },
  "Infrastructure First":{ roads:16, bridges:11, energy:14, water:7,  digital:5,  education:8,  health:7,  industry:8,  tourism:4,  agriculture:5,  technology:4,  environment:3,  disaster_prep:4,  governance:4  },
  "Human Capital":       { roads:5,  bridges:3,  energy:6,  water:7,  digital:7,  education:20, health:18, industry:5,  tourism:4,  agriculture:5,  technology:8,  environment:4,  disaster_prep:3,  governance:5  },
  "Green Growth":        { roads:5,  bridges:4,  energy:7,  water:8,  digital:5,  education:10, health:9,  industry:3,  tourism:13, agriculture:9,  technology:5,  environment:14, disaster_prep:9,  governance:9  },
  "Industrial Push":     { roads:10, bridges:5,  energy:18, water:4,  digital:7,  education:8,  health:6,  industry:20, tourism:3,  agriculture:4,  technology:6,  environment:2,  disaster_prep:3,  governance:4  },
};

function normalizeWeights(raw: Record<string, number>): Weights {
  const total = Object.values(raw).reduce((a, b) => a + b, 0);
  const out = {} as Weights;
  POLICY_KEYS.forEach(k => { out[k] = total > 0 ? ((raw[k] ?? 0) / total) * 100 : 100 / POLICY_KEYS.length; });
  return out;
}

const STRATEGY_PRESETS: Record<string, Weights> = {};
Object.keys(RAW_STRATEGIES).forEach(k => { STRATEGY_PRESETS[k] = normalizeWeights(RAW_STRATEGIES[k]); });

const EVENT_POOL: Omit<SimEvent, "uid">[] = [
  { id:"earthquake",    title:"Major Earthquake",        emoji:"🏔️", severity:"high", turns:3, desc:"Severe infrastructure damage. Roads, bridges, and buildings destroyed.", impact:{ infrastructure:-0.10, roads:-0.12, bridges:-0.16, tourism:-0.10, gdpDelta:-0.05, stability:-0.08, disasterMult:0.65 } },
  { id:"tourism_boom",  title:"Tourism Surge",           emoji:"🗻", severity:"low",  turns:2, desc:"Global interest in Nepal spikes. Revenue and happiness rise.", impact:{ tourism:0.15, gdpDelta:0.04, revenue:0.08, happiness:0.04 } },
  { id:"tech_startup",  title:"Startup Ecosystem Boom",  emoji:"💡", severity:"low",  turns:2, desc:"Nepali startups attract regional VC investment.", impact:{ tech:0.14, digital:0.08, gdpDelta:0.03, innovation:0.12 } },
  { id:"pol_crisis",    title:"Political Instability",   emoji:"🚨", severity:"high", turns:3, desc:"Government gridlock stalls policy execution completely.", impact:{ governance:-0.10, corruption:0.12, stability:-0.15, gdpDelta:-0.03 } },
  { id:"monsoon",       title:"Severe Flooding",         emoji:"🌊", severity:"high", turns:2, desc:"Monsoon floods destroy roads, bridges, and croplands.", impact:{ agriculture:-0.14, roads:-0.10, bridges:-0.09, poverty:0.04, disasterMult:0.55 } },
  { id:"remittance",    title:"Remittance Surge",        emoji:"💸", severity:"low",  turns:1, desc:"Record overseas worker remittances boost household income.", impact:{ revenue:0.10, poverty:-0.05, happiness:0.05 } },
  { id:"hydropower",    title:"Hydropower Export Deal",  emoji:"🔋", severity:"mid",  turns:3, desc:"Major energy export deal with India unlocks infrastructure funding.", impact:{ energy:0.18, industry:0.08, gdpDelta:0.05, revenue:0.12 } },
  { id:"drought",       title:"Drought Season",          emoji:"☀️", severity:"mid",  turns:2, desc:"Below-average rainfall hits crops and water supply hard.", impact:{ agriculture:-0.12, water:-0.08, poverty:0.03 } },
  { id:"foreign_aid",   title:"Major Aid Package",       emoji:"🤝", severity:"low",  turns:1, desc:"International donors unlock targeted development funding.", impact:{ revenue:0.15, infrastructure:0.04 } },
  { id:"brain_drain",   title:"Brain Drain Crisis",      emoji:"🎓", severity:"mid",  turns:3, desc:"Skilled professionals emigrate en masse due to low wages.", impact:{ tech:-0.10, health:-0.07, education:-0.06, governance:-0.05 } },
  { id:"trade_deal",    title:"Trade Agreement",         emoji:"📋", severity:"mid",  turns:2, desc:"New bilateral trade deal opens export markets for Nepali goods.", impact:{ industry:0.12, gdpDelta:0.04, revenue:0.08 } },
  { id:"outbreak",      title:"Disease Outbreak",        emoji:"🦠", severity:"high", turns:2, desc:"Waterborne illness spreads through regions with low sanitation.", impact:{ health:-0.12, tourism:-0.08, happiness:-0.06, poverty:0.03 } },
];

const INITIAL: SimState = {
  year:2024, gdp:43.0, population:30.5,
  treasury:12.8, revenue:13.15, spending:19.64, deficit:-6.49,
  inflation:0.054, poverty:0.242, corruption:0.600,
  stability:0.500, happiness:0.460, di:0.601,
  competitiveness:0.430, resilience:0.410, innovation:0.350,
  infrastructure:0.420, health:0.420, education:0.440, tech:0.350,
  industry:0.330, tourism:0.400, agriculture:0.460, governance:0.400,
  energy:0.390, water:0.410, roads:0.440, bridges:0.380,
  digital:0.310, disasterPrep:0.320, environment:0.720,
  activeEvents:[], history:[],
  feed:[{ year:2024, text:"Simulation begins. Nepal's 2024 baseline is locked in. You are in charge.", type:"info" }],
};

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const avg   = (...vs: number[]) => vs.reduce((a, b) => a + b, 0) / vs.length;

function evBoost(events: SimEvent[], key: string): number {
  return events.reduce((s, ev) => s + (ev.impact[key] ?? 0), 0);
}

function spawnEvent(): SimEvent {
  const raw = EVENT_POOL[Math.floor(Math.random() * EVENT_POOL.length)];
  return { ...raw, uid: Math.random().toString(36).substring(7) };
}

function computeNext(s: SimState, w: Weights, strat: string): SimState {
  const n  = (k: PolicyKey) => w[k] / 100;
  const ev = s.activeEvents;
  const e  = (k: string) => evBoost(ev, k);
  const dp = s.disasterPrep;

  const shock = (x: number) =>
    x * Math.max(0, 1 - Math.max(0, e("disasterMult")) * (1 - dp * 0.65));

  const sb = {
    gdp:   strat === "Industrial Push"    ? 0.015 : strat === "Infrastructure First" ? 0.008 : 0,
    env:   strat === "Green Growth"       ? 0.012 : 0,
    innov: strat === "Human Capital"      ? 0.010 : 0,
  };

  const nInfra = clamp(s.infrastructure
    + shock(0.12*n("roads") + 0.10*n("bridges") + 0.08*n("energy") + 0.05*n("digital"))
    - 0.020*s.infrastructure + e("infrastructure"));

  const nHealth = clamp(s.health
    + shock(0.14*n("health") + 0.04*n("water") + 0.02*nInfra)
    - 0.015*s.poverty + e("health"));

  const nEdu = clamp(s.education
    + 0.14*n("education") + 0.03*n("digital") + 0.02*s.tech
    - 0.012*s.corruption + e("education"));

  const nTech = clamp(s.tech + 0.15*n("technology") + 0.05*nEdu + 0.03*n("digital") - 0.01*s.tech + e("tech"));
  const nDigital = clamp(s.digital + 0.18*n("digital") + 0.05*n("energy") - 0.02*s.digital + e("digital"));
  const nEnergy = clamp(s.energy + 0.20*n("energy") + 0.05*nInfra - 0.01*s.energy + e("energy"));
  
  const nGovernance = clamp(s.governance + 0.12*n("governance") + 0.05*nEdu - 0.01*s.governance + e("governance"));
  const nCorruption = clamp(s.corruption - 0.05*nGovernance + 0.02*s.poverty - 0.01*nEdu + e("corruption"), 0.1, 0.9);
  
  const nStability = clamp(s.stability + 0.05*nGovernance - 0.03*nCorruption - 0.02*s.poverty + e("stability"));
  
  const nIndustry = clamp(s.industry + 0.15*n("industry") + 0.08*nInfra + 0.05*nEnergy - 0.05*s.environment + e("industry"));
  const nTourism = clamp(s.tourism + 0.18*n("tourism") + 0.05*nInfra + 0.05*s.environment - 0.05*nStability + e("tourism"));
  const nAgri = clamp(s.agriculture + 0.12*n("agriculture") + 0.05*n("water") - 0.05*s.environment + e("agriculture"));

  const gdpGrowth = (0.02 + 0.15*nIndustry + 0.10*nTourism + 0.05*nAgri + 0.05*nTech + sb.gdp + e("gdpDelta")) * (1 - nCorruption*0.2);
  const nGdp = s.gdp * (1 + gdpGrowth);
  
  const nPoverty = clamp(s.poverty - 0.02*gdpGrowth - 0.03*nHealth - 0.02*nEdu + 0.01*nCorruption + e("poverty"), 0.05, 0.8);
  const nHappiness = clamp(s.happiness + 0.05*gdpGrowth - 0.03*nPoverty + 0.05*nStability - 0.02*nCorruption + e("happiness"));
  
  const nEnvironment = clamp(s.environment - 0.03*nIndustry + 0.02*n("environment") + sb.env + e("environment"));
  const nResilience = clamp(s.resilience + 0.15*n("disaster_prep") + 0.05*n("bridges") + e("resilience"));
  const nInnovation = clamp(s.innovation + 0.10*nTech + 0.05*nEdu + sb.innov + e("innovation"));

  const nDi = avg(nHealth, nEdu, Math.min(1, nGdp/200));

  // Treasury logic
  const taxBase = nGdp * 0.15;
  const nRevenue = taxBase * (1 - nCorruption*0.3);
  const nSpending = s.gdp * 0.20; // Nepal spends roughly 20% of GDP
  const nDeficit = nRevenue - nSpending;
  const nTreasury = s.treasury + nDeficit;

  // Cleanup events
  const nextEvents = s.activeEvents.map(ev => ({ ...ev, turns: ev.turns - 1 })).filter(ev => ev.turns > 0);
  if (Math.random() < 0.15 && nextEvents.length < 3) {
    nextEvents.push(spawnEvent());
  }

  const newFeedItems: FeedItem[] = [];
  if (nextEvents.length > s.activeEvents.length) {
    const latest = nextEvents[nextEvents.length-1];
    newFeedItems.push({ year: s.year + 1, text: `ALERT: ${latest.title} — ${latest.desc}`, type: latest.severity === "high" ? "negative" : "warning" });
  }

  return {
    ...s,
    year: s.year + 1,
    gdp: nGdp,
    treasury: nTreasury,
    revenue: nRevenue,
    spending: nSpending,
    deficit: nDeficit,
    infrastructure: nInfra,
    health: nHealth,
    education: nEdu,
    tech: nTech,
    digital: nDigital,
    energy: nEnergy,
    governance: nGovernance,
    corruption: nCorruption,
    stability: nStability,
    industry: nIndustry,
    tourism: nTourism,
    agriculture: nAgri,
    poverty: nPoverty,
    happiness: nHappiness,
    environment: nEnvironment,
    resilience: nResilience,
    innovation: nInnovation,
    di: nDi,
    activeEvents: nextEvents,
    feed: [...newFeedItems, ...s.feed].slice(0, 15),
    history: [...s.history, { 
      year: s.year, gdp: s.gdp, di: s.di, poverty: s.poverty, 
      happiness: s.happiness, treasury: s.treasury, stability: s.stability, 
      corruption: s.corruption, environment: s.environment 
    }].slice(-50)
  };
}

function updateWeight(w: Weights, key: PolicyKey, val: number): Weights {
  const others = POLICY_KEYS.filter(k => k !== key);
  const currentOtherSum = others.reduce((s, k) => s + w[k], 0);
  const nextOtherSum = 100 - val;
  
  const next = { ...w, [key]: val };
  if (currentOtherSum > 0) {
    others.forEach(k => {
      next[k] = (w[k] / currentOtherSum) * nextOtherSum;
    });
  } else {
    others.forEach(k => { next[k] = nextOtherSum / others.length; });
  }
  return next;
}

function getVerdict(s: SimState) {
  if (s.di > 0.85) return { text: "Nepal has become a developed, high-income nation. A miracle in the Himalayas.", emoji: "🌟", color: "#10B981" };
  if (s.poverty < 0.05) return { text: "Extreme poverty has been eradicated. The people are flourishing.", emoji: "🥗", color: "#34D399" };
  if (s.stability < 0.2) return { text: "Political collapse imminent. Civil unrest is paralyzing the country.", emoji: "🔥", color: "#EF4444" };
  if (s.deficit < -15) return { text: "National bankruptcy risk. Debt load is unsustainable.", emoji: "🧨", color: "#F59E0B" };
  return { text: "Development is steady. Balance growth with social preservation.", emoji: "🏔️", color: "#3B82F6" };
}

// ════════════════════════════════════════════════════
// COMPONENTS
// ════════════════════════════════════════════════════

function TutorialModal({ onClose }: { onClose: () => void }) {
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.85)", backdropFilter:"blur(8px)", zIndex:1000, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
      <div style={{ background:"#0a1628", border:"1px solid rgba(255,255,255,0.1)", borderRadius:24, maxWidth:600, width:"100%", maxHeight:"90vh", overflowY:"auto", padding:30, position:"relative" }}>
        <button onClick={onClose} style={{ position:"absolute", top:20, right:20, background:"none", border:"none", color:"#6B7A9B", fontSize:24, cursor:"pointer" }}>×</button>
        <h2 style={{ fontSize:28, fontWeight:900, marginBottom:20, color:"#DC143C" }}>Governor's Manual</h2>
        <div style={{ display:"flex", flexDirection:"column", gap:16, fontSize:14, color:"#CBD5E1", lineHeight:1.6 }}>
          <p>Welcome, Governor. You are now responsible for the trajectory of <b>Federal Democratic Republic of Nepal</b>.</p>
          <div>
            <b style={{ color:"white" }}>The Zero-Sum Budget:</b> Your budget weights always sum to 100%. Increasing investment in Roads means taking it from elsewhere. There are no free lunches.
          </div>
          <div>
            <b style={{ color:"white" }}>Long-Run Multipliers:</b> Education and Health take years to show results, but they are the only way to escape the middle-income trap.
          </div>
          <div>
            <b style={{ color:"white" }}>Shocks & Resilience:</b> Earthquakes and Floods will happen. Investing in Disaster Prep and Bridges reduces the damage they cause.
          </div>
        </div>
        <button onClick={onClose} style={{ width:"100%", marginTop:30, padding:14, background:"#DC143C", border:"none", borderRadius:12, color:"white", fontWeight:800, cursor:"pointer" }}>I'M READY</button>
      </div>
    </div>
  );
}

function MetricBar({ label, value, inverted, tooltip }: { label: string; value: number; inverted?: boolean; tooltip: string }) {
  const pct = value * 100;
  const color = inverted 
    ? (pct < 15 ? "#10B981" : pct < 35 ? "#3B82F6" : "#EF4444")
    : (pct > 70 ? "#10B981" : pct > 40 ? "#3B82F6" : "#EF4444");

  return (
    <div title={tooltip} style={{ background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:14, padding:12 }}>
      <div style={{ fontSize:10, color:"#6B7A9B", marginBottom:6, fontWeight:700, textTransform:"uppercase" }}>{label}</div>
      <div style={{ fontSize:18, fontWeight:900, marginBottom:8 }}>{pct.toFixed(1)}%</div>
      <div style={{ height:4, background:"rgba(255,255,255,0.05)", borderRadius:2 }}>
        <div style={{ height:"100%", width:`${pct}%`, background:color, borderRadius:2, transition:"all 0.5s ease" }} />
      </div>
    </div>
  );
}

function PolicySlider({ policy, weight, treasury, onChange }: {
  policy: typeof POLICY_DEFS[0]; weight: number; treasury: number; onChange: (v: number) => void;
  key?: any;
}) {
  const [open, setOpen] = useState(false);
  const absVal = (weight/100)*treasury;
  return (
    <div style={{ background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.05)", borderRadius:9, padding:"8px 10px" }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:6 }}>
        <div style={{ display:"flex", alignItems:"center", gap:6, flex:1, minWidth:0 }}>
          <span style={{ fontSize:14, flexShrink:0 }}>{policy.emoji}</span>
          <button onClick={() => setOpen(!open)} style={{ background:"none", border:"none", color:"#CBD5E1", fontSize:11, fontWeight:600, cursor:"pointer", textAlign:"left", padding:0, display:"flex", alignItems:"center", gap:3 }}>
            {policy.label} <span style={{ fontSize:9, color:"#374151" }}>{open ? "▲" : "▼"}</span>
          </button>
        </div>
        <div style={{ display:"flex", gap:6, alignItems:"center", flexShrink:0 }}>
          <span style={{ fontSize:11, fontWeight:700, color:"#DC143C" }}>{weight.toFixed(1)}%</span>
          <span style={{ fontSize:9, color:"#374151" }}>${absVal.toFixed(1)}B</span>
        </div>
      </div>
      <input type="range" min={0} max={99} step={0.1} value={weight}
        onChange={e => onChange(parseFloat(e.target.value))}
        style={{ width:"100%", accentColor:"#DC143C" }} />
      {open && (
        <div style={{ marginTop:6, fontSize:10, color:"#4B5563", lineHeight:1.5, borderTop:"1px solid rgba(255,255,255,0.05)", paddingTop:6 }}>
          {policy.desc}<br />
          <span style={{ color:"#6B7A9B" }}>Affects: {policy.affects}</span>
        </div>
      )}
    </div>
  );
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { dataKey: string; color: string; value: number }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:"#0a1628", border:"1px solid rgba(255,255,255,0.12)", borderRadius:10, padding:"9px 13px", fontSize:11 }}>
      <div style={{ color:"#6B7A9B", fontWeight:700, marginBottom:5 }}>{label}</div>
      {payload.map(p => <div key={p.dataKey} style={{ color:p.color, fontWeight:600, marginBottom:2 }}>{p.dataKey}: {p.value}</div>)}
    </div>
  );
}

export function NepalSimulatorPage() {
  const [s, setS] = useState<SimState>(INITIAL);
  const [weights, setWeights] = useState<Weights>(DEFAULT_WEIGHTS);
  const [strategy, setStrategy] = useState("Balanced");
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [showTut, setShowTut] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const advance = useCallback(() => {
    setS(prev => computeNext(prev, weights, strategy));
  }, [weights, strategy]);

  const triggerEvent = () => {
    setS(prev => ({
      ...prev,
      activeEvents: [...prev.activeEvents, spawnEvent()],
      feed: [{ year: prev.year, text: "A new event has been triggered manually.", type: "warning" }, ...prev.feed].slice(0, 10)
    }));
  };

  const reset = () => {
    if (window.confirm("Reset simulation to 2024 baseline?")) {
      setS(INITIAL);
      setWeights(DEFAULT_WEIGHTS);
      setStrategy("Balanced");
      setRunning(false);
    }
  };

  const handleWeightChange = (key: PolicyKey, val: number) => {
    setWeights(prev => updateWeight(prev, key, val));
    setStrategy("Custom");
  };

  const applyStrategy = (name: string) => {
    setWeights(STRATEGY_PRESETS[name]);
    setStrategy(name);
  };

  useEffect(() => {
    if (running) {
      timerRef.current = setInterval(advance, 2000 / speed);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [running, speed, advance]);

  const chartData = s.history.slice(-20).map(h => ({
    yr: h.year,
    "Dev Index": Math.round(h.di * 100),
    Stability: Math.round(h.stability * 100),
    Happiness: Math.round(h.happiness * 100),
    Prosperity: Math.round((h.gdp / 200) * 100),
    Environment: Math.round(h.environment * 100),
  }));

  const verdict = getVerdict(s);

  return (
    <div style={{ minHeight:"100vh", background:"linear-gradient(160deg,#06101e 0%,#0a1525 60%,#060e1a 100%)", color:"#E8EAF0", fontFamily:"'Sora',system-ui,sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800;900&display=swap');
        *{box-sizing:border-box}
        ::-webkit-scrollbar{width:4px;height:4px}
        ::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.08);border-radius:4px}
        input[type=range]{-webkit-appearance:none;width:100%;height:4px;background:rgba(255,255,255,0.08);border-radius:4px;outline:none;cursor:pointer}
        input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:15px;height:15px;border-radius:50%;background:#DC143C;border:2px solid rgba(255,255,255,0.22);cursor:pointer}
        input[type=range]::-moz-range-thumb{width:13px;height:13px;border-radius:50%;background:#DC143C;border:2px solid rgba(255,255,255,0.22)}
        .btn{transition:all 0.14s}
        .btn:active{transform:scale(0.97)}
        @media(max-width:1000px){.mgrid{grid-template-columns:1fr !important}.lpanel,.rpanel{position:static !important}}
        @media(max-width:640px){.sgrid{grid-template-columns:repeat(2,1fr)!important}}
      `}</style>

      {showTut && <TutorialModal onClose={() => setShowTut(false)} />}

      <div style={{ maxWidth:1640, margin:"0 auto", padding:"12px 14px" }}>

        {/* ── HEADER ────────────────────────────── */}
        <header style={{ background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:16, padding:"11px 16px", display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:10, marginBottom:10 }}>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <button className="btn" onClick={() => navigateToPage('home')} style={{ background:"rgba(255,255,255,0.05)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:10, width:36, height:36, display:"flex", alignItems:"center", justifyContent:"center", color:"#E8EAF0", cursor:"pointer" }}>
              ←
            </button>
            <div style={{ background:"#DC143C", borderRadius:12, width:42, height:42, display:"flex", alignItems:"center", justifyContent:"center", fontSize:20 }}>🇳🇵</div>
            <div>
              <div style={{ fontSize:9, color:"#6B7A9B", letterSpacing:"0.28em", textTransform:"uppercase" }}>Country Simulator</div>
              <div style={{ fontSize:24, fontWeight:900, letterSpacing:"-0.05em", lineHeight:1.1 }}>Nepal</div>
            </div>
            <div style={{ background:"rgba(220,20,60,0.12)", border:"1px solid rgba(220,20,60,0.28)", borderRadius:8, padding:"3px 10px", fontSize:11, fontWeight:700, color:"#DC143C" }}>
              {s.year} · {strategy}
            </div>
          </div>
          <div style={{ display:"flex", gap:6, flexWrap:"wrap", alignItems:"center" }}>
            <button className="btn" onClick={() => setShowTut(true)} style={{ background:"rgba(59,130,246,0.12)", border:"1px solid rgba(59,130,246,0.28)", borderRadius:9, padding:"6px 13px", color:"#93C5FD", cursor:"pointer", fontSize:12, fontWeight:700 }}>📖 Tutorial</button>
            <button className="btn" onClick={() => setRunning(v => !v)} style={{ background: running ? "rgba(239,68,68,0.18)" : "rgba(16,185,129,0.18)", border:`1px solid ${running ? "rgba(239,68,68,0.38)" : "rgba(16,185,129,0.38)"}`, borderRadius:9, padding:"6px 18px", color: running ? "#F87171" : "#34D399", cursor:"pointer", fontSize:13, fontWeight:800 }}>
              {running ? "⏸ Pause" : "▶ Run"}
            </button>
            <button className="btn" onClick={advance} style={{ background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.09)", borderRadius:9, padding:"6px 13px", color:"#94a3b8", cursor:"pointer", fontSize:12, fontWeight:600 }}>⏭ Advance Year</button>
            <button className="btn" onClick={triggerEvent} style={{ background:"rgba(245,158,11,0.12)", border:"1px solid rgba(245,158,11,0.28)", borderRadius:9, padding:"6px 13px", color:"#F59E0B", cursor:"pointer", fontSize:12, fontWeight:700 }}>⚡ Trigger Event</button>
            <button className="btn" onClick={reset} style={{ background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.09)", borderRadius:9, padding:"6px 13px", color:"#ef4444", cursor:"pointer", fontSize:12, fontWeight:600 }}>↺ Reset</button>
          </div>
        </header>

        {/* ── STATS BAR ─────────────────────────── */}
        <div className="sgrid" style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10, marginBottom:10 }}>
          <div style={{ background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:16, padding:12 }}>
            <div style={{ fontSize:10, color:"#6B7A9B", marginBottom:4 }}>GDP MARKET CAP</div>
            <div style={{ fontSize:22, fontWeight:900, color:"#E8EAF0" }}>${s.gdp.toFixed(1)}B</div>
            <div style={{ fontSize:10, color:"#34D399" }}>+{(s.gdp/(s.history[s.history.length-2]?.gdp || s.gdp) - 1).toFixed(2)}% Growth</div>
          </div>
          <div style={{ background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:16, padding:12 }}>
            <div style={{ fontSize:10, color:"#6B7A9B", marginBottom:4 }}>POPULATION</div>
            <div style={{ fontSize:22, fontWeight:900, color:"#E8EAF0" }}>{s.population.toFixed(1)}M</div>
            <div style={{ fontSize:10, color:"#6B7A9B" }}>Net migration active</div>
          </div>
          <div style={{ background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:16, padding:12 }}>
            <div style={{ fontSize:10, color:"#6B7A9B", marginBottom:4 }}>CENTRAL TREASURY</div>
            <div style={{ fontSize:22, fontWeight:900, color:"#E8EAF0" }}>${s.treasury.toFixed(1)}B</div>
            <div style={{ fontSize:10, color: s.deficit < 0 ? "#EF4444" : "#34D399" }}>
              {s.deficit < 0 ? `Deficit -$${Math.abs(s.deficit).toFixed(1)}B` : `Surplus +$${s.deficit.toFixed(1)}B`}
            </div>
          </div>
          <div style={{ background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:16, padding:12 }}>
            <div style={{ fontSize:10, color:"#6B7A9B", marginBottom:4 }}>SIMULATION SPEED</div>
            <div style={{ display:"flex", gap:4, marginTop:6 }}>
               {[1, 2, 5].map(v => (
                 <button key={v} onClick={() => setSpeed(v)} style={{ flex:1, height:24, background: speed===v ? "#DC143C" : "rgba(255,255,255,0.04)", border:"none", borderRadius:4, color: speed===v ? "white" : "#4B5563", fontSize:11, fontWeight:700, cursor:"pointer" }}>{v}x</button>
               ))}
            </div>
          </div>
        </div>

        {/* ── MAIN GRID ──────────────────────────── */}
        <div className="mgrid" style={{ display:"grid", gridTemplateColumns:"1fr 340px", gap:10 }}>
          
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {/* Chart Area */}
            <div style={{ background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:22, padding:20, flex:1, minHeight:400 }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
                <div style={{ fontSize:15, fontWeight:800, color:"#E8EAF0" }}>National Development Indices</div>
                <div style={{ display:"flex", gap:12 }}>
                   <div style={{ display:"flex", alignItems:"center", gap:5, fontSize:10, color:"#E8EAF0" }}><span style={{ width:10, height:2, background:"#DC143C" }} /> Dev Index</div>
                   <div style={{ display:"flex", alignItems:"center", gap:5, fontSize:10, color:"#6B7A9B" }}><span style={{ width:10, height:2, background:"#6B7A9B" }} /> Stability</div>
                </div>
              </div>
              <div style={{ height:320 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                    <XAxis dataKey="yr" hide />
                    <YAxis domain={[0, 100]} hide />
                    <Tooltip content={(props) => <ChartTooltip {...props} />} />
                    <Line type="monotone" dataKey="Dev Index" stroke="#DC143C" strokeWidth={3} dot={false} animationDuration={600} />
                    <Line type="monotone" dataKey="Stability" stroke="#6B7A9B" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="Happiness" stroke="#3B82F6" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="Prosperity" stroke="#10B981" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="Environment" stroke="#F59E0B" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Metrics Grid */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(180px, 1fr))", gap:10 }}>
              <MetricBar label="Development Index" value={s.di} tooltip="Combines Health (life expectancy), Education (literacy/tech), and Income." />
              <MetricBar label="Political Stability" value={s.stability} tooltip="High stability reduces corruption and increases policy effectiveness by 15%." />
              <MetricBar label="Public Happiness" value={s.happiness} tooltip="Driven by low poverty, stability, and healthcare. Low happiness risks strikes." />
              <MetricBar label="Corruption Index" value={s.corruption} inverted tooltip="Nepal baseline is 60. High corruption leaks up to 18% of all potential revenue." />
              <MetricBar label="Poverty Rate" value={s.poverty} inverted tooltip="Current 24.2%. Reducing poverty requires GDP growth + direct health/edu spending." />
              <MetricBar label="Inflation" value={s.inflation} inverted tooltip="Target 5%. Above 8% reduces happiness and increases poverty fast." />
              <MetricBar label="Innovation Cap" value={s.innovation} tooltip="Boosted by high Education and Tech investment. Essential for high-income status." />
              <MetricBar label="Resilience" value={s.resilience} tooltip="Ability to survive earthquakes and floods without losing multiple GDP points." />
            </div>
            
            {/* Strategy Verdict */}
            <div style={{ background:`rgba(${verdict.color === "#DC143C" ? "220,20,60" : "15,28,50"}, 0.1)`, border:`1px solid ${verdict.color}44`, borderRadius:16, padding:"14px 18px", display:"flex", alignItems:"center", gap:14 }}>
              <span style={{ fontSize:28 }}>{verdict.emoji}</span>
              <div style={{ fontSize:14, fontWeight:600, color:verdict.color, lineHeight:1.4 }}>{verdict.text}</div>
            </div>
          </div>

          {/* Right Panel: Budget + Local Context */}
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {/* Live Feed */}
            <div style={{ background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:22, padding:16, display:"flex", flexDirection:"column", maxHeight:280 }}>
              <div style={{ fontSize:12, fontWeight:800, color:"#6B7A9B", marginBottom:12, display:"flex", justifyContent:"space-between" }}>
                LIVE FEED <span>{s.feed.length} EVENTS</span>
              </div>
              <div style={{ overflowY:"auto", flex:1, display:"flex", flexDirection:"column", gap:8 }}>
                {s.feed.map((f, i) => (
                  <div key={i} style={{ borderLeft:`2px solid ${f.type==="positive"?"#10B981":f.type==="negative"?"#EF4444":f.type==="warning"?"#F59E0B":"#3B82F6"}`, padding:"2px 0 2px 10px", fontSize:11, lineHeight:1.4 }}>
                    <span style={{ color:"#374151", fontWeight:700 }}>{f.year}</span> — {f.text}
                  </div>
                ))}
              </div>
            </div>

            {/* Active Events */}
            <div style={{ background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:22, padding:16 }}>
               <div style={{ fontSize:12, fontWeight:800, color:"#6B7A9B", marginBottom:12 }}>ACTIVE SHOCKS</div>
               {s.activeEvents.length === 0 ? (
                 <div style={{ fontSize:11, color:"#374151", fontStyle:"italic" }}>No active crises.</div>
               ) : (
                 <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                   {s.activeEvents.map(ev => (
                     <div key={ev.uid} style={{ background:"rgba(255,255,255,0.02)", border:`1px solid ${ev.severity==="high"?"#EF444455":ev.severity==="mid"?"#F59E0B55":"#3B82F655"}`, borderRadius:12, padding:10 }}>
                       <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
                         <span style={{ fontSize:12, fontWeight:800 }}>{ev.emoji} {ev.title}</span>
                         <span style={{ fontSize:10, fontWeight:700, color:"#6B7A9B" }}>{ev.turns}Y REMAINING</span>
                       </div>
                       <div style={{ fontSize:10, color:"#6B7A9B", lineHeight:1.4 }}>{ev.desc}</div>
                     </div>
                   ))}
                 </div>
               )}
            </div>

            {/* Budget Presets */}
            <div style={{ background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:22, padding:16 }}>
              <div style={{ fontSize:12, fontWeight:800, color:"#6B7A9B", marginBottom:12 }}>STRATEGY PRESETS</div>
              <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                {Object.keys(STRATEGY_PRESETS).map(name => (
                  <button key={name} onClick={() => applyStrategy(name)} style={{ background: strategy===name ? "#DC143C" : "rgba(255,255,255,0.04)", border:"none", borderRadius:8, padding:"6px 12px", color: strategy===name ? "white" : "#6B7A9B", fontSize:11, fontWeight:700, cursor:"pointer" }}>
                    {name}
                  </button>
                ))}
              </div>
            </div>

            {/* Sliders Area */}
            <div style={{ background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:22, padding:16, flex:1, overflowY:"auto" }}>
              <div style={{ fontSize:12, fontWeight:800, color:"#6B7A9B", marginBottom:12, display:"flex", justifyContent:"space-between" }}>
                BUDGET WEIGHTS <span>TOTAL 100%</span>
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                {POLICY_DEFS.map(p => (
                  <PolicySlider key={p.key} policy={p} weight={weights[p.key]} treasury={s.revenue} onChange={v => handleWeightChange(p.key, v)} />
                ))}
              </div>
            </div>
          </div>

        </div>

        {/* Footer info */}
        <footer style={{ marginTop:14, padding:"12px 20px", background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.05)", borderRadius:16, display:"flex", justifyContent:"space-between", fontSize:11, color:"#374151" }}>
           <div>NEPAL SIM v2.0 // CORE ENGINE COLD BOOT // 2024 BASELINE % SUM 100</div>
           <div style={{ fontWeight:700 }}>FISCAL DEFICIT: -${Math.abs(s.deficit).toFixed(2)}B // HDI TARGET: 80.0</div>
        </footer>

      </div>
    </div>
  );
}

export default NepalSimulatorPage;
