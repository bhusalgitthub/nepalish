/**
 * KunHoTa.tsx — "Let's Settle This." — Nepal Edition
 *
 * Features:
 *  - UUID-based unique voting per device (no login needed)
 *  - Votes persist to localStorage per question
 *  - No repeated votes from same device
 *  - Full-width layout with side decorations
 *  - Smooth Framer Motion animations
 *  - Realistic seeded vote baseline + real user votes stack on top
 */

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, CheckCircle2, Minus } from 'lucide-react';
import { doc, onSnapshot, writeBatch, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { navigateToPage } from '../lib/site';

// ─── QUESTION BANK ────────────────────────────────────────────────────────────
interface Option {
  label: string;
}

interface Question {
  id: string;
  question: string;
  options: Option[];
}

const QUESTIONS: Question[] = [
  {
    id: 'momo-buff-chicken',
    question: 'Buff Momo vs. Chicken Momo — which is the real deal?',
    options: [
      { label: 'Buff Momo' },
      { label: 'Chicken Momo' },
    ],
  },
  {
    id: 'dalBhat-once-twice',
    question: "Dal Bhat once a day or twice a day — there's no wrong answer, right?",
    options: [
      { label: 'Once is enough' },
      { label: 'Twice — dal bhat power 24hr' },
    ],
  },
  {
    id: 'chutney-momo',
    question: 'Yellow tomato chutney vs. nutty til/peanut sauce — which is the true momo companion?',
    options: [
      { label: 'Yellow Tomato' },
      { label: 'Til / Peanut' },
    ],
  },
  {
    id: 'chiya-coffee',
    question: 'Chiya (Rs. 20) vs. Coffee (Rs. 250) — is the latte ever worth it?',
    options: [
      { label: 'Chiya — always' },
      { label: 'Coffee when needed' },
    ],
  },
  {
    id: 'selroti-vs-puri',
    question: 'Sel Roti vs. Puri — which is the ultimate festival breakfast?',
    options: [
      { label: 'Sel Roti' },
      { label: 'Puri' },
    ],
  },
  {
    id: 'micro-pathao',
    question: 'Squeezed into a Micro vs. riding Pathao in rain — which is worse?',
    options: [
      { label: 'Micro at rush hour' },
      { label: 'Pathao in the rain' },
    ],
  },
  {
    id: 'sajha-walk',
    question: 'Waiting 40 min for Sajha Bus vs. just walking — what do you do?',
    options: [
      { label: 'Wait for Sajha' },
      { label: 'Just walk it' },
    ],
  },
  {
    id: 'tu-ku',
    question: 'TU (IOE/IOM) vs. KU — which one builds more character?',
    options: [
      { label: 'TU — the grind is real' },
      { label: 'KU — quality over survival' },
    ],
  },
  {
    id: 'loksewa-remote',
    question: "Lok Sewa government job vs. remote IT job — what's the dream?",
    options: [
      { label: 'Lok Sewa (stable pension)' },
      { label: 'Remote IT (USD)' },
    ],
  },
  {
    id: 'nepal-bidesh',
    question: 'Stay in Nepal and build something, or leave for Australia/USA?',
    options: [
      { label: 'Stay & build Nepal' },
      { label: 'Fly to better opportunities' },
    ],
  },
  {
    id: 'ktm-pkr',
    question: 'Kathmandu hustle vs. Pokhara chill — where would you live if you had to choose?',
    options: [
      { label: 'Kathmandu — energy & opportunity' },
      { label: 'Pokhara — peace & lakes' },
    ],
  },
  {
    id: 'load-shedding',
    question: "Load-shedding era Nepal vs. Today's Nepal — which had more \"character\"?",
    options: [
      { label: 'Load-shedding built us' },
      { label: 'Electricity all day, obviously' },
    ],
  },
  {
    id: 'pressure-cooker',
    question: 'Pressure cooker — you turn off the gas after 3 whistles or 4?',
    options: [
      { label: '3 whistles — done' },
      { label: '4 whistles — to be sure' },
    ],
  },
  {
    id: 'thali',
    question: 'Steel plate vs. Kansa (brass) ko thali — does food actually taste better on brass?',
    options: [
      { label: 'Steel — clean & easy' },
      { label: 'Brass — food tastes divine' },
    ],
  },
  {
    id: 'dashain-dakshina',
    question: 'Dashain dakshina — is Rs. 100 still acceptable from a distant kaka?',
    options: [
      { label: 'Rs. 100 is shuva, take it' },
      { label: 'Minimum Rs. 500 in 2025' },
    ],
  },
  {
    id: 'iphone-android',
    question: 'iPhone vs. Android — the Nepali debate has been settled?',
    options: [
      { label: 'iPhone (status check)' },
      { label: 'Android (practical wins)' },
    ],
  },
  {
    id: 'nepali-time',
    question: '"Ek ghanta maa aaunchu" — what does that actually mean in Nepal?',
    options: [
      { label: '1 hour — maybe 90 min' },
      { label: 'Could be 3 hours, no one knows' },
    ],
  },
  {
    id: 'goat-dashain',
    question: 'Goat at Dashain — family slaughter at home vs. buying from butcher?',
    options: [
      { label: 'Home tradition' },
      { label: 'Butcher is fine' },
    ],
  },
  {
    id: 'wifi-sim',
    question: 'Fiber home WiFi vs. NTC/Ncell data — which do you actually rely on?',
    options: [
      { label: 'Fiber WiFi — no contest' },
      { label: 'Mobile data — always with me' },
    ],
  },
];

// ─── PALETTE ──────────────────────────────────────────────────────────────────
// Muted, editorial — cream paper, ink accents, red for Nepal flag energy
const COLORS = {
  bg: '#F5F2EC',
  card: '#FFFFFF',
  ink: '#1C1917',
  muted: '#78716C',
  line: '#E7E3DC',
  accent: '#C41E3A', // Nepal red
  accentLight: '#FFF0F2',
  barA: '#1C1917',
  barB: '#78716C',
  barC: '#C8BDB7',
};

// ─── UTILS ───────────────────────────────────────────────────────────────────
function getOrCreateUID(forceReset = false): string {
  if (forceReset) {
    const newUid = 'u_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
    localStorage.setItem('kht_uid', newUid);
    return newUid;
  }
  let uid = localStorage.getItem('kht_uid');
  if (!uid) {
    uid = 'u_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
    localStorage.setItem('kht_uid', uid);
  }
  return uid;
}

function hasVoted(uid: string, qId: string): number | null {
  const raw = localStorage.getItem(`kht_choice_${uid}_${qId}`);
  return raw !== null ? parseInt(raw, 10) : null;
}

function recordVote(uid: string, qId: string, optIdx: number) {
  localStorage.setItem(`kht_choice_${uid}_${qId}`, String(optIdx));
}

// ─── VOTE BAR ─────────────────────────────────────────────────────────────────
function VoteBar({
  options,
  counts,
  chosenIdx,
}: {
  options: Option[];
  counts: number[];
  chosenIdx: number;
}) {
  const total = counts.reduce((s, c) => s + c, 0);
  const barColors = [COLORS.barA, COLORS.barB, COLORS.barC];
  const winnerIdx = counts.indexOf(Math.max(...counts));
  const isTie = counts.every((c, _, arr) => c === arr[0]);

  return (
    <div>
      {/* Result headline */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="text-center mb-10"
      >
        <div
          style={{
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: COLORS.muted,
            marginBottom: 12,
          }}
        >
          The Internet Has Decided.
        </div>
        <div
          style={{
            fontSize: 30,
            fontWeight: 700,
            color: COLORS.ink,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
          }}
        >
          {isTie ? (
            <>
              <Minus size={30} color="#92400E" />
              <span style={{ color: '#92400E' }}>It's a tie.</span>
            </>
          ) : (
            <>
              <CheckCircle2 size={30} color="#16A34A" />
              <span>
                <strong style={{ color: COLORS.accent }}>{options[winnerIdx].label}</strong> wins.
              </span>
            </>
          )}
        </div>
      </motion.div>

      {/* Stacked bar */}
      <div
        style={{
          height: 72,
          borderRadius: 12,
          overflow: 'hidden',
          display: 'flex',
          border: `2px solid ${COLORS.line}`,
          marginBottom: 20,
        }}
      >
        {counts.map((count, i) => {
          const pct = total > 0 ? (count / total) * 100 : 100 / counts.length;
          return (
            <motion.div
              key={i}
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.7, ease: 'easeOut', delay: 0.2 + i * 0.05 }}
              style={{
                background: barColors[i % barColors.length],
                height: '100%',
                borderRight: i < counts.length - 1 ? '3px solid white' : 'none',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              {i === winnerIdx && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundImage:
                      'repeating-linear-gradient(45deg, rgba(255,255,255,0.06) 0, rgba(255,255,255,0.06) 2px, transparent 0, transparent 50%)',
                    backgroundSize: '12px 12px',
                  }}
                />
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Labels */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px 32px' }}>
          {options.map((opt, i) => {
            const pct = total > 0 ? Math.round((counts[i] / total) * 100) : Math.round(100 / options.length);
            const isChosen = i === chosenIdx;
            return (
              <span
                key={i}
                style={{
                  fontSize: 22,
                  fontWeight: isChosen ? 700 : 500,
                  color: i === winnerIdx ? COLORS.ink : COLORS.muted,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <span
                  style={{
                    display: 'inline-block',
                    width: 16,
                    height: 16,
                    borderRadius: 4,
                    background: barColors[i % barColors.length],
                    flexShrink: 0,
                  }}
                />
                {opt.label} — {pct}%
                {isChosen && (
                  <span style={{ color: COLORS.accent, fontSize: 18, fontWeight: 700 }}>(You)</span>
                )}
              </span>
            );
          })}
        </div>
        <span
          style={{
            fontSize: 20,
            color: COLORS.muted,
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          {total.toLocaleString()} votes
        </span>
      </div>
    </div>
  );
}

// ─── CARD ─────────────────────────────────────────────────────────────────────
function DebateCard({
  q,
  uid,
  index,
}: {
  q: Question;
  uid: string;
  index: number;
  key?: string | number;
}) {
  const [counts, setCounts] = useState<number[]>(() => q.options.map(() => 0));
  const [chosenIdx, setChosenIdx] = useState<number | null>(() => hasVoted(uid, q.id));
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  // Sync with Firestore
  useEffect(() => {
    const docRef = doc(db, 'kunhota_stats', q.id);
    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.counts) {
          setCounts(data.counts);
        }
      } else {
        // Init logic for first time if needed - usually handled by rules or first vote
        setCounts(q.options.map(() => 0));
      }
    });
    return () => unsubscribe();
  }, [q.id, q.options.length]);

  const handleVote = async (optIdx: number) => {
    if (chosenIdx !== null) return;

    try {
      const batch = writeBatch(db);
      const statsRef = doc(db, 'kunhota_stats', q.id);
      const choiceRef = doc(db, 'kunhota_user_choices', `${uid}_${q.id}`);

      // Individual choice record
      batch.set(choiceRef, {
        userId: uid,
        questionId: q.id,
        optionIndex: optIdx,
        timestamp: serverTimestamp()
      });

      // Update aggregate counts
      const nextCounts = [...counts];
      nextCounts[optIdx] = (nextCounts[optIdx] || 0) + 1;
      
      batch.set(statsRef, {
        counts: nextCounts,
        lastUpdated: serverTimestamp(),
        lastVoter: uid
      }, { merge: true });

      await batch.commit();
      
      recordVote(uid, q.id, optIdx);
      setChosenIdx(optIdx);
    } catch (error) {
      console.error("Voting failed:", error);
    }
  };

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 48 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-120px' }}
      transition={{ duration: 0.45, ease: 'easeOut', delay: (index % 4) * 0.05 }}
      style={{
        background: COLORS.card,
        border: `2px solid ${COLORS.line}`,
        borderRadius: 24,
        overflow: 'hidden',
        marginBottom: 32,
      }}
    >
      <div style={{ padding: '44px 48px 48px' }}>
        {/* Question */}
        <p
          style={{
            fontFamily: "'Lora', Georgia, serif",
            fontSize: 36,
            fontWeight: 600,
            color: COLORS.ink,
            lineHeight: 1.45,
            marginBottom: 40,
            textAlign: 'center',
          }}
        >
          {q.question}
        </p>

        <AnimatePresence mode="wait">
          {chosenIdx === null ? (
            <motion.div
              key="buttons"
              initial={{ opacity: 1 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
              style={{
                display: 'flex',
                gap: 20,
                flexDirection: 'row'
              }}
            >
              {q.options.map((opt, i) => (
                <motion.button
                  key={i}
                  whileHover={{ y: -4, boxShadow: '0 8px 32px rgba(0,0,0,0.1)' }}
                  whileTap={{ scale: 0.98 }}
                  onHoverStart={() => setHoveredIdx(i)}
                  onHoverEnd={() => setHoveredIdx(null)}
                  onClick={() => handleVote(i)}
                  style={{
                    flex: 1,
                    padding: '28px 32px',
                    border: `3px solid ${hoveredIdx === i ? COLORS.ink : COLORS.line}`,
                    borderRadius: 16,
                    background: hoveredIdx === i ? COLORS.ink : COLORS.card,
                    color: hoveredIdx === i ? '#fff' : COLORS.ink,
                    fontSize: 28,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 16,
                    transition: 'border-color 0.15s, background 0.15s, color 0.15s',
                    fontFamily: 'inherit',
                  }}
                >
                  {opt.label}
                </motion.button>
              ))}
            </motion.div>
          ) : (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <VoteBar options={q.options} counts={counts} chosenIdx={chosenIdx} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

// ─── DECORATIVE SIDE STRIP ────────────────────────────────────────────────────
function SideStrip({ side }: { side: 'left' | 'right' }) {
  return (
    <div
      className="hidden xl:flex flex-col items-center justify-center gap-16 pointer-events-none select-none"
      style={{
        position: 'fixed',
        top: 0,
        bottom: 0,
        [side]: 0,
        width: 144,
        opacity: 0.05,
        zIndex: 0,
        flexDirection: 'column',
      }}
    >
      <div style={{ fontSize: 100, fontWeight: 900, color: COLORS.ink, transform: `rotate(${side==='left'?-90:90}deg)` }}>
        {side === 'left' ? 'KUNHOTA' : 'NEPAL'}
      </div>
    </div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
export const KunHoTa = () => {
  const [uid, setUid] = useState<string>(auth.currentUser?.uid || "guest_" + Math.random().toString(36).substring(7));

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) setUid(user.uid);
    });
    return () => unsub();
  }, []);

  const handleReset = () => {
    // Clear all local choices
    const keys = Object.keys(localStorage);
    keys.forEach(k => {
      if (k.startsWith('kht_choice_')) {
        localStorage.removeItem(k);
      }
    });
    // Force a new UID
    const newUid = getOrCreateUID(true);
    setUid(newUid);
    // Refresh page to reset all card states
    window.location.reload();
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: COLORS.bg,
        fontFamily: "'DM Sans', system-ui, sans-serif",
        position: 'relative',
        overflowX: 'hidden',
      }}
    >
      {/* Load fonts */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Lora:wght@500;600;700&family=DM+Sans:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        ::selection { background: ${COLORS.accent}; color: white; }
      `}</style>

      {/* Dot grid background */}
      <div
        aria-hidden
        style={{
          position: 'fixed',
          inset: 0,
          backgroundImage: `radial-gradient(circle, ${COLORS.line} 3px, transparent 3px)`,
          backgroundSize: '56px 56px',
          opacity: 0.5,
          zIndex: 0,
          pointerEvents: 'none',
        }}
      />

      <SideStrip side="left" />
      <SideStrip side="right" />

      {/* ── FLOATING BACK BUTTON ── */}
      <motion.button
        whileHover={{ scale: 1.1, backgroundColor: '#f9f9f9' }}
        whileTap={{ scale: 0.9 }}
        onClick={() => navigateToPage('home')}
        style={{
          position: 'fixed',
          top: 40,
          left: 40,
          zIndex: 100,
          width: 96,
          height: 96,
          borderRadius: '50%',
          background: '#FFFFFF',
          border: `2px solid ${COLORS.line}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
          color: COLORS.ink,
        }}
      >
        <ArrowLeft size={44} strokeWidth={2.5} />
      </motion.button>

      {/* ── HEADER ── */}
      <header
        style={{
          position: 'relative',
          zIndex: 10,
          textAlign: 'left',
          paddingTop: 120,
          paddingBottom: 48,
          paddingLeft: 40,
          paddingRight: 40,
          maxWidth: 1400,
          margin: '0 auto',
        }}
      >
        {/* Title */}
        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          style={{
            fontFamily: "'Lora', Georgia, serif",
            fontSize: 'clamp(32px, 6vw, 75px)',
            fontWeight: 700,
            color: COLORS.ink,
            lineHeight: 1,
            letterSpacing: '-0.04em',
            whiteSpace: 'nowrap',
          }}
        >
          Nepal's Unresolved Debates
        </motion.h1>
      </header>

      {/* ── DEBATE CARDS ── */}
      <main
        style={{
          position: 'relative',
          zIndex: 10,
          maxWidth: 1200,
          margin: '0 auto',
          padding: '0 40px 160px',
        }}
      >
        {QUESTIONS.map((q, i) => (
          <DebateCard
            key={q.id}
            q={q}
            uid={uid}
            index={i}
          />
        ))}

        {/* Footer */}
        <div
          style={{
            marginTop: 96,
            paddingTop: 64,
            borderTop: `4px solid ${COLORS.line}`,
            textAlign: 'center',
          }}
        >
          <p style={{ fontSize: 26, color: COLORS.muted, marginBottom: 48, lineHeight: 1.7 }}>
            Now that the internet has decided, you are free from the endless debates.
          </p>

          <div style={{ marginBottom: 80 }}>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleReset}
              style={{
                background: 'none',
                border: `3px solid ${COLORS.accent}`,
                color: COLORS.accent,
                padding: '24px 48px',
                borderRadius: 16,
                fontSize: 32,
                fontWeight: 800,
                cursor: 'pointer',
                fontFamily: 'inherit',
                letterSpacing: '-0.02em'
              }}
            >
              Reset and Vote Again
            </motion.button>
          </div>

          <div
            style={{
              fontSize: 18,
              fontWeight: 700,
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              color: COLORS.muted,
              marginBottom: 28,
            }}
          >
            You May Also Like
          </div>
          <div style={{ display: 'flex', gap: 20, justifyContent: 'center', flexWrap: 'wrap' }}>
            {[
              { label: 'Street View Nepal', page: 'wonders' as const },
              { label: 'Earnings Visualization', page: 'wealth' as const },
              { label: 'Development Simulator', page: 'simulator' as const },
            ].map(({ label, page }) => (
              <motion.button
                key={page}
                whileHover={{ y: -4, boxShadow: '0 8px 28px rgba(0,0,0,0.1)' }}
                whileTap={{ scale: 0.97 }}
                onClick={() => navigateToPage(page)}
                style={{
                  padding: '20px 36px',
                  background: COLORS.card,
                  border: `2px solid ${COLORS.line}`,
                  borderRadius: 16,
                  fontSize: 24,
                  fontWeight: 600,
                  color: COLORS.ink,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                {label}
              </motion.button>
            ))}
          </div>

          {/* Brand footer */}
          <div
            style={{
              marginTop: 80,
              fontSize: 22,
              color: COLORS.line,
              fontWeight: 600,
              letterSpacing: '0.1em',
            }}
          >
            Nepal<span style={{ color: COLORS.accent }}>.</span>fun
          </div>
        </div>
      </main>
    </div>
  );
};

export default KunHoTa;
