import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Plus,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  X,
  Send,
  TrendingUp,
  Clock,
  Flame,
  ChevronRight,
  Hash,
  Shield,
  Sparkles,
  CornerDownRight,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Users,
  Check,
  Trash2,
} from "lucide-react";
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  increment,
  limit,
  getDocs,
} from "firebase/firestore";
import { db, auth } from "../lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { cn } from "@/lib/utils";
import { navigateToPage } from "../lib/site";

// ─── DEVICE & SESSION UTILS ───────────────────────────────────────────────────
const DEVICE_KEY = "npl_device_id";
const NAME_KEY = "npl_anon_name";

const getDeviceId = (): string => {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id =
      "dev_" +
      Date.now().toString(36) +
      Math.random().toString(36).slice(2, 9);
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
};

const getStoredName = (): string => localStorage.getItem(NAME_KEY) || "";
const saveStoredName = (n: string) => localStorage.setItem(NAME_KEY, n);

/** Returns false if rate-limited (too many posts in window). */
const passRateLimit = (
  limitKey: string,
  maxCount: number,
  windowMs: number
): boolean => {
  const key = `rl_${limitKey}`;
  const now = Date.now();
  const raw = localStorage.getItem(key);
  const times: number[] = raw ? JSON.parse(raw) : [];
  const recent = times.filter((t) => now - t < windowMs);
  if (recent.length >= maxCount) return false;
  recent.push(now);
  localStorage.setItem(key, JSON.stringify(recent));
  return true;
};

const getUserVote = (pointId: string, deviceId: string): "up" | "down" | null =>
  (localStorage.getItem(`vote_${pointId}_${deviceId}`) as "up" | "down") || null;

const setUserVote = (
  pointId: string,
  deviceId: string,
  vote: "up" | "down" | null
) => {
  const key = `vote_${pointId}_${deviceId}`;
  if (vote === null) localStorage.removeItem(key);
  else localStorage.setItem(key, vote);
};

const ADJS = [
  "Bold", "Quiet", "Brave", "Swift", "Calm", "Sharp", "Wise",
  "Fierce", "Gentle", "Wild", "Keen", "Lucid",
];
const NOUNS = [
  "Sherpa", "Yak", "Summit", "Guras", "Bagmati", "Koshi",
  "Mustang", "Himali", "Pokhara", "Bheri", "Dolpo", "Kantipur",
];
const randomName = () =>
  `${ADJS[Math.floor(Math.random() * ADJS.length)]} ${
    NOUNS[Math.floor(Math.random() * NOUNS.length)]
  }`;

const CATEGORIES = [
  "All", "Politics", "Technology", "Culture", "Society",
  "Education", "Economy", "Media", "Sports", "Ethics",
];

// ─── TYPES ────────────────────────────────────────────────────────────────────
interface Debate {
  id: string;
  title: string;
  category: string;
  creatorName: string;
  creatorId: string;
  createdAt: any;
}

interface Point {
  id: string;
  debateId: string;
  text: string;
  side: "pro" | "con";
  authorId: string;
  authorName: string;
  upvotes: number;
  downvotes: number;
  replyCount: number;
  parentId: string | null;
  createdAt: any;
}

type SortMode = "top" | "new" | "hot";

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
// Rate limits: 3 debates / 1 min, 8 points / 15 min per device
const RL_DEBATE = { max: 3, ms: 60 * 1000 };
const RL_POINT = { max: 8, ms: 15 * 60 * 1000 };

// ─── TOAST ────────────────────────────────────────────────────────────────────
interface ToastProps {
  message: string;
  type?: "error" | "success" | "warn";
  onClose: () => void;
}
const Toast: React.FC<ToastProps> = ({ message, type = "error", onClose }) => (
  <motion.div
    initial={{ opacity: 0, y: 40, scale: 0.95 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, y: 20, scale: 0.95 }}
    className={cn(
      "fixed bottom-8 left-1/2 -translate-x-1/2 z-[200] flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl border font-mono text-sm font-medium",
      type === "error" && "bg-rose-950 text-rose-100 border-rose-800",
      type === "success" && "bg-emerald-950 text-emerald-100 border-emerald-800",
      type === "warn" && "bg-amber-950 text-amber-100 border-amber-800"
    )}
  >
    {type === "error" && <AlertCircle size={15} />}
    {type === "success" && <Check size={15} />}
    {type === "warn" && <Shield size={15} />}
    <span>{message}</span>
    <button onClick={onClose} className="ml-2 opacity-60 hover:opacity-100">
      <X size={13} />
    </button>
  </motion.div>
);

// ─── POINT CHIP ───────────────────────────────────────────────────────────────
// ─── POINT CHIP ───────────────────────────────────────────────────────────────
interface PointChipProps {
  point: Point;
  deviceId: string;
  onVote: (pointId: string, type: "up" | "down") => Promise<void>;
  onCounterReply: (parentPoint: Point) => void;
  onOpenThread: (point: Point) => void;
}

const PointChip: React.FC<PointChipProps> = ({
  point,
  deviceId,
  onVote,
  onCounterReply,
  onOpenThread,
}) => {
  const [hovered, setHovered] = useState(false);
  const [voting, setVoting] = useState(false);
  const isPro = point.side === "pro";
  const score = point.upvotes - point.downvotes;
  const userVote = getUserVote(point.id, deviceId);

  const handleVote = async (e: React.MouseEvent, type: "up" | "down") => {
    e.stopPropagation();
    if (voting) return;
    setVoting(true);
    await onVote(point.id, type);
    setVoting(false);
  };

  return (
    <motion.div
      layout
      className="relative w-full"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <motion.div
        onClick={() => onOpenThread(point)}
        whileTap={{ scale: 0.985 }}
        className={cn(
          "cursor-pointer rounded-[2rem] border-4 p-8 transition-all duration-150 flex flex-col h-full",
          isPro
            ? "bg-emerald-50/70 border-emerald-200 hover:border-emerald-400 hover:bg-emerald-50"
            : "bg-rose-50/70 border-rose-200 hover:border-rose-400 hover:bg-rose-50 shadow-sm"
        )}
      >
        {/* SIDE BADGE */}
          <div className="flex justify-start mb-4">
            <span
              className={cn(
                "text-[16px] font-semibold uppercase tracking-[0.3em] px-5 py-2 rounded-full",
                isPro
                  ? "bg-emerald-200/80 text-emerald-900"
                  : "bg-rose-200/80 text-rose-900"
              )}
            >
              {isPro ? "FOR" : "AGAINST"}
            </span>
          </div>

          {/* Text */}
          <p
            className="text-[28px] font-bold text-black leading-tight mb-6 flex-1 break-words whitespace-pre-wrap"
          >
            {point.text}
          </p>

          {/* Footer info: Voting + Author */}
          <div className="flex items-center justify-between gap-6 mt-auto pt-6 border-t-4 border-black/5">
            <div
              className="flex items-center gap-3 bg-white/50 rounded-[1.5rem] p-3 border-4 border-stone-200 shadow-inner"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={(e) => handleVote(e, "up")}
                disabled={voting}
                className={cn(
                  "p-3 rounded-2xl transition-all",
                  userVote === "up"
                    ? "bg-emerald-600 text-white shadow-2xl scale-125"
                    : "text-stone-500 hover:text-emerald-700 hover:bg-emerald-50"
                )}
              >
                <ArrowUp size={36} strokeWidth={4} />
              </button>

              <span
                className={cn(
                  "text-[28px] font-bold min-w-[3.5rem] text-center",
                  score > 0
                    ? "text-emerald-700"
                    : score < 0
                    ? "text-rose-700"
                    : "text-black"
                )}
              >
                {score}
              </span>

              <button
                onClick={(e) => handleVote(e, "down")}
                disabled={voting}
                className={cn(
                  "p-3 rounded-2xl transition-all",
                  userVote === "down"
                    ? "bg-rose-600 text-white shadow-2xl scale-125"
                    : "text-stone-500 hover:text-rose-700 hover:bg-rose-50"
                )}
              >
                <ArrowDown size={36} strokeWidth={4} />
              </button>
            </div>

            <div className="flex flex-col items-end gap-3 max-w-[40%] overflow-hidden">
              <span
                className="text-[18px] font-semibold uppercase tracking-[0.2em] text-black truncate w-full text-right"
              >
                {point.authorName}
              </span>
              <div className="flex items-center gap-4 text-stone-600">
                <MessageSquare size={24} />
                <span className="text-[18px] font-semibold">{point.replyCount}</span>
              </div>
            </div>
          </div>

        {/* Hover counter-reply */}
        <AnimatePresence>
          {hovered && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mt-8 pt-8 flex gap-5">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onCounterReply(point);
                  }}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-4 text-[18px] font-semibold uppercase tracking-widest py-5 px-8 rounded-[1.5rem] transition-all shadow-md border-2",
                    isPro
                      ? "bg-rose-100 text-rose-700 border-rose-200 hover:bg-rose-200"
                      : "bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-200"
                  )}
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  <CornerDownRight size={22} />
                  Counter
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
};

// ─── THREAD MODAL ─────────────────────────────────────────────────────────────
interface ThreadModalProps {
  point: Point;
  debate: Debate;
  deviceId: string;
  userName: string;
  onClose: () => void;
  onVote: (pointId: string, type: "up" | "down") => Promise<void>;
  showToast: (msg: string, type?: "error" | "success" | "warn") => void;
}

const ThreadModal: React.FC<ThreadModalProps> = ({
  point,
  debate,
  deviceId,
  userName,
  onClose,
  onVote,
  showToast,
}) => {
  const [replies, setReplies] = useState<Point[]>([]);
  const [replyText, setReplyText] = useState("");
  const [replySide, setReplySide] = useState<"pro" | "con">(
    point.side === "pro" ? "con" : "pro"
  );
  const [submitting, setSubmitting] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query(
      collection(db, "debate_points"),
      where("debateId", "==", debate.id),
      where("parentId", "==", point.id),
      orderBy("createdAt", "asc"),
      limit(100)
    );
    return onSnapshot(q, (snap) => {
      setReplies(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Point)));
    });
  }, [point.id, debate.id]);

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    if (!passRateLimit(`point_${deviceId}`, RL_POINT.max, RL_POINT.ms)) {
      showToast("Max 8 points per 15 minutes.", "warn");
      return;
    }
    setSubmitting(true);
    try {
      await addDoc(collection(db, "debate_points"), {
        debateId: debate.id,
        text: replyText.trim(),
        side: replySide,
        authorId: deviceId,
        authorName: userName,
        upvotes: 0,
        downvotes: 0,
        replyCount: 0,
        parentId: point.id,
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, "debate_points", point.id), {
        replyCount: increment(1),
      });
      setReplyText("");
      showToast("Reply posted.", "success");
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    } catch {
      showToast("Failed to post reply.");
    } finally {
      setSubmitting(false);
    }
  };

  const score = point.upvotes - point.downvotes;
  const isPro = point.side === "pro";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[1000] flex items-center justify-center p-8 bg-black/80 backdrop-blur-3xl"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 100, opacity: 0, scale: 0.9 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 100, opacity: 0, scale: 0.9 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[1200px] h-[90vh] rounded-[4rem] shadow-[0_50px_150px_rgba(0,0,0,0.6)] overflow-hidden flex flex-col border-[10px] border-stone-200"
        style={{ background: "#F8F4EE" }}
      >
        {/* Parent point header */}
        <div className="px-20 py-20 border-b-[6px] border-slate-200/50 bg-white">
          <div className="flex items-center justify-between mb-10">
            <div className="flex items-center gap-6">
              <span
                className={cn(
                  "text-[18px] font-semibold uppercase tracking-[0.4em] px-6 py-3 rounded-full",
                  isPro
                    ? "bg-emerald-200 text-emerald-950"
                    : "bg-rose-200 text-rose-950"
                )}
              >
                {isPro ? "FOR" : "AGAINST"}
              </span>
              <span
                className="text-[20px] text-black font-semibold uppercase tracking-widest"
              >
                by {point.authorName}
              </span>
            </div>
            <button
              onClick={onClose}
              className="w-24 h-24 rounded-[2.5rem] bg-stone-100 flex items-center justify-center hover:bg-stone-200 transition-all border-4 border-stone-200 shadow-xl active:scale-90"
            >
              <X size={44} strokeWidth={3} />
            </button>
          </div>
          <p
            className="text-[48px] font-bold text-black font-claude-serif leading-[1.1] mb-12 break-words whitespace-pre-wrap"
          >
            {point.text}
          </p>
          <div className="flex items-center gap-10">
            <button
              onClick={() => onVote(point.id, "up")}
              className={cn(
                "flex items-center gap-4 px-8 py-4 rounded-[1.5rem] text-[18px] font-semibold transition-all border-2",
                getUserVote(point.id, deviceId) === "up"
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-xl"
                  : "bg-white text-black border-stone-200 hover:border-emerald-400"
              )}
            >
              <ArrowUp size={24} strokeWidth={3} /> {point.upvotes}
            </button>
            <button
              onClick={() => onVote(point.id, "down")}
              className={cn(
                "flex items-center gap-4 px-8 py-4 rounded-[1.5rem] text-[18px] font-semibold transition-all border-2",
                getUserVote(point.id, deviceId) === "down"
                  ? "bg-rose-600 text-white border-rose-600 shadow-xl"
                  : "bg-white text-black border-stone-200 hover:border-rose-400"
              )}
            >
              <ArrowDown size={24} strokeWidth={3} /> {point.downvotes}
            </button>
            <span
              className={cn(
                "text-[28px] font-bold ml-4",
                score > 0 ? "text-emerald-700" : score < 0 ? "text-rose-700" : "text-black"
              )}
            >
              {score > 0 ? "+" : ""}
              {score} net
            </span>
          </div>
        </div>

        {/* Replies list */}
        <div className="flex-1 overflow-y-auto px-20 py-16 space-y-12">
          {replies.length === 0 && (
            <div className="text-center py-40 opacity-30">
              <MessageSquare size={128} className="mx-auto text-slate-300 mb-10" />
              <p
                className="text-[24px] text-black font-semibold uppercase tracking-widest"
              >
                No replies yet
              </p>
            </div>
          )}
          {replies.map((r) => {
            const rScore = r.upvotes - r.downvotes;
            const rIsPro = r.side === "pro";
            return (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className={cn(
                  "rounded-[3rem] border-[6px] p-12",
                  rIsPro
                    ? "bg-emerald-50/80 border-emerald-200 shadow-xl"
                    : "bg-rose-50/80 border-rose-200 shadow-xl"
                )}
              >
                <div className="flex items-center gap-6 mb-6">
                  <span
                    className={cn(
                      "text-[18px] font-semibold uppercase tracking-[0.3em] px-5 py-2.5 rounded-full shadow-sm",
                      rIsPro
                        ? "bg-emerald-200 text-emerald-950"
                        : "bg-rose-200 text-rose-950"
                    )}
                  >
                    {rIsPro ? "FOR" : "AGAINST"}
                  </span>
                  <span
                    className="text-[18px] text-black font-semibold uppercase tracking-widest"
                  >
                    by {r.authorName}
                  </span>
                </div>
                <p
                  className="text-[32px] font-medium text-black leading-tight mb-10 break-words whitespace-pre-wrap font-claude"
                >
                  {r.text}
                </p>
                <div className="flex items-center gap-8">
                  <button
                    onClick={() => onVote(r.id, "up")}
                    className={cn(
                      "flex items-center gap-3 px-6 py-3 rounded-2xl text-[16px] font-semibold transition-all border-2",
                      getUserVote(r.id, deviceId) === "up"
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-md"
                        : "bg-white text-black border-stone-200 hover:border-emerald-400"
                    )}
                  >
                    <ArrowUp size={18} strokeWidth={3} /> {r.upvotes}
                  </button>
                  <button
                    onClick={() => onVote(r.id, "down")}
                    className={cn(
                      "flex items-center gap-3 px-6 py-3 rounded-2xl text-[16px] font-semibold transition-all border-2",
                      getUserVote(r.id, deviceId) === "down"
                        ? "bg-rose-600 text-white border-rose-600 shadow-md"
                        : "bg-white text-black border-stone-200 hover:border-rose-400"
                    )}
                  >
                    <ArrowDown size={18} strokeWidth={3} /> {r.downvotes}
                  </button>
                  <span
                    className={cn(
                      "text-[20px] font-semibold",
                      rScore > 0 ? "text-emerald-700" : rScore < 0 ? "text-rose-700" : "text-black"
                    )}
                  >
                    {rScore > 0 ? "+" : ""}{rScore}
                  </span>
                </div>
              </motion.div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Reply input */}
        <div className="px-20 py-16 border-t-[8px] border-slate-200/50 bg-white">
          <form onSubmit={handleReply}>
            <div className="flex gap-8 mb-10">
              {(["pro", "con"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setReplySide(s)}
                  className={cn(
                    "flex-1 py-8 rounded-[2.5rem] text-[24px] font-semibold uppercase tracking-[0.3em] transition-all border-4",
                    replySide === s
                      ? s === "pro"
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-2xl scale-[1.02]"
                        : "bg-rose-600 text-white border-rose-600 shadow-2xl scale-[1.02]"
                      : s === "pro"
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                      : "bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100"
                  )}
                >
                  {s === "pro" ? "For" : "Against"}
                </button>
              ))}
            </div>
            <div className="flex gap-8">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                maxLength={280}
                placeholder="Add your reply…"
                className="flex-1 bg-stone-50 border-4 border-stone-200 rounded-[3rem] px-12 py-10 text-[32px] font-medium focus:outline-none focus:border-stone-900 transition-all placeholder:text-stone-300 shadow-inner font-claude"
              />
              <button
                type="submit"
                disabled={submitting || !replyText.trim()}
                className="w-32 h-32 rounded-[3.5rem] bg-stone-900 text-white flex items-center justify-center hover:bg-stone-700 disabled:opacity-40 transition-all active:scale-90 shadow-2xl"
              >
                <Plus size={64} strokeWidth={3} />
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </motion.div>
  );
};

// ─── CREATE DEBATE MODAL ──────────────────────────────────────────────────────
interface CreateDebateModalProps {
  deviceId: string;
  onClose: () => void;
  onCreated: (debateId: string) => void;
  showToast: (msg: string, type?: "error" | "success" | "warn") => void;
}

const CreateDebateModal: React.FC<CreateDebateModalProps> = ({
  deviceId,
  onClose,
  onCreated,
  showToast,
}) => {
  const [name, setName] = useState(getStoredName() || randomName());
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [customCategory, setCustomCategory] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const finalCategory =
    category === "__custom__" ? customCategory.trim() : category;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !title.trim() || !finalCategory) return;

    if (!passRateLimit(`debate_${deviceId}`, RL_DEBATE.max, RL_DEBATE.ms)) {
      showToast("Max 3 debates per 30 minutes.", "warn");
      return;
    }

    setSubmitting(true);
    try {
      saveStoredName(name.trim());
      const ref = await addDoc(collection(db, "debates"), {
        title: title.trim(),
        category: finalCategory,
        creatorName: name.trim(),
        creatorId: deviceId,
        createdAt: serverTimestamp(),
      });
      showToast("Debate launched!", "success");
      onCreated(ref.id);
      onClose();
    } catch {
      showToast("Failed to create debate.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[500] flex items-center justify-center p-10 bg-black/80 backdrop-blur-3xl"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 50, opacity: 0, scale: 0.9 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 50, opacity: 0, scale: 0.9 }}
        transition={{ type: "spring", stiffness: 350, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[900px] rounded-[5rem] shadow-[0_60px_160px_rgba(0,0,0,0.6)] overflow-hidden border-[10px] border-stone-200"
        style={{ background: "#F8F4EE" }}
      >
        {/* Header */}
        <div className="px-24 pt-24 pb-16 bg-white border-b-[8px] border-stone-100 relative">
          <button
            onClick={onClose}
            className="absolute top-12 right-12 w-24 h-24 rounded-[2.5rem] flex items-center justify-center bg-stone-50 hover:bg-stone-100 transition-all border-4 border-stone-100 shadow-sm"
          >
            <X size={44} strokeWidth={3} />
          </button>
          <span
            className="text-[20px] font-semibold uppercase tracking-[0.4em] text-amber-800 mb-6 block"
          >
            debate-sim://new
          </span>
          <h2
            className="text-[80px] font-bold text-slate-900 leading-[0.95] tracking-tight font-claude-serif"
          >
            Start Topic
          </h2>
          <p
            className="text-3xl text-stone-500 mt-6 font-medium"
          >
            Share your question with the world.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-24 py-20 space-y-14 bg-[#F8F4EE]">
          {/* Name */}
          <div>
            <label
              className="block text-[14px] font-semibold uppercase tracking-[0.2em] text-stone-500 mb-6"
            >
              Your Alias
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={32}
              required
              className="w-full bg-white border-4 border-stone-200 rounded-[2.5rem] px-12 py-10 text-4xl font-semibold focus:outline-none focus:border-stone-900 transition-all shadow-inner"
            />
          </div>

          {/* Topic */}
          <div>
            <label
              className="block text-[14px] font-semibold uppercase tracking-[0.2em] text-stone-500 mb-6"
            >
              The Question *
            </label>
            <textarea
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={160}
              rows={2}
              required
              placeholder="e.g. Is wealth inherently immoral?"
              className="w-full bg-white border-4 border-stone-200 rounded-[2.5rem] px-12 py-10 text-4xl font-semibold focus:outline-none focus:border-stone-900 transition-all resize-none shadow-inner"
            />
          </div>

          {/* Category */}
          <div>
            <label
              className="block text-[14px] font-semibold uppercase tracking-[0.2em] text-stone-500 mb-6"
            >
              Label / Sector
            </label>
            <div className="flex flex-wrap gap-4 mb-8">
              {CATEGORIES.filter((c) => c !== "All").map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setCategory(c);
                    setCustomCategory("");
                  }}
                  className={cn(
                    "px-10 py-5 rounded-[1.5rem] text-[18px] font-semibold uppercase tracking-widest border-2 transition-all",
                    category === c
                      ? "bg-slate-900 text-white border-slate-900 shadow-xl scale-105"
                      : "bg-white text-black border-stone-200 hover:border-stone-400 shadow-md"
                  )}
                >
                  {c}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCategory("__custom__")}
                className={cn(
                  "px-10 py-5 rounded-[1.5rem] text-[18px] font-semibold uppercase tracking-widest border-2 transition-all",
                  category === "__custom__"
                    ? "bg-amber-600 text-white border-amber-600 shadow-xl"
                    : "bg-white text-black border-dashed border-stone-300 hover:border-stone-500"
                )}
              >
                + Custom
              </button>
            </div>
            {category === "__custom__" && (
              <motion.input
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                type="text"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                maxLength={24}
                placeholder="Custom Label…"
                required
                className="w-full bg-white border-4 border-amber-400 rounded-[2.5rem] px-12 py-10 text-4xl font-semibold focus:outline-none focus:border-amber-600 transition-all shadow-inner"
              />
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting || !name.trim() || !title.trim() || !finalCategory}
            className="w-full py-12 rounded-[2.5rem] bg-stone-900 text-white text-[28px] font-semibold uppercase tracking-[0.4em] hover:bg-black disabled:opacity-40 transition-all active:scale-[0.96] shadow-xl"
          >
            {submitting ? "Launching..." : "Deploy Topic →"}
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
};

// ─── ADD POINT ROW ─────────────────────────────────────────────────────────────
interface AddPointRowProps {
  debateId: string;
  deviceId: string;
  userName: string;
  defaultSide?: "pro" | "con";
  parentPoint?: Point | null;
  showToast: (msg: string, type?: "error" | "success" | "warn") => void;
  onAfterPost?: () => void;
}

const AddPointRow: React.FC<AddPointRowProps> = ({
  debateId,
  deviceId,
  userName,
  defaultSide = "pro",
  parentPoint = null,
  showToast,
  onAfterPost,
}) => {
  const [text, setText] = useState("");
  const [side, setSide] = useState<"pro" | "con">(defaultSide);
  const [submitting, setSubmitting] = useState(false);
  const [focused, setFocused] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    if (!passRateLimit(`point_${deviceId}`, RL_POINT.max, RL_POINT.ms)) {
      showToast("Max 8 points per 15 minutes.", "warn");
      return;
    }
    setSubmitting(true);
    try {
      await addDoc(collection(db, "debate_points"), {
        debateId,
        text: text.trim(),
        side,
        authorId: deviceId,
        authorName: userName,
        upvotes: 0,
        downvotes: 0,
        replyCount: 0,
        parentId: parentPoint ? parentPoint.id : null,
        createdAt: serverTimestamp(),
      });
      if (parentPoint) {
        await updateDoc(doc(db, "debate_points", parentPoint.id), {
          replyCount: increment(1),
        });
      }
      setText("");
      showToast("Point added!", "success");
      onAfterPost?.();
    } catch {
      showToast("Failed to post.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.form
      onSubmit={handleSubmit}
      layout
      className={cn(
        "rounded-[3rem] border-[6px] p-8 transition-all duration-300",
        focused ? "border-slate-300 bg-stone-50 shadow-2xl" : "border-dashed border-stone-100 bg-white"
      )}
    >
      <div className="flex gap-6 mb-8">
        <button
          type="button"
          onClick={() => setSide("pro")}
          className={cn(
            "flex-1 py-6 rounded-[2rem] text-[18px] font-semibold uppercase tracking-widest transition-all border-2",
            side === "pro"
              ? "bg-emerald-500 text-white border-emerald-500 shadow-xl scale-105"
              : "bg-emerald-50 text-emerald-900 hover:bg-emerald-100 border-emerald-200"
          )}
        >
          + For
        </button>
        <button
          type="button"
          onClick={() => setSide("con")}
          className={cn(
            "flex-1 py-6 rounded-[2rem] text-[18px] font-semibold uppercase tracking-widest transition-all border-2",
            side === "con"
              ? "bg-rose-500 text-white border-rose-500 shadow-xl scale-105"
              : "bg-rose-50 text-rose-900 hover:bg-rose-100 border-rose-200"
          )}
        >
          + Against
        </button>
      </div>
      <div className="flex gap-6">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          maxLength={220}
          placeholder="Construct your argument…"
          className="flex-1 bg-transparent text-[32px] font-medium text-black placeholder:text-stone-300 focus:outline-none"
        />
        <button
          type="submit"
          disabled={submitting || !text.trim()}
          className={cn(
            "w-24 h-24 rounded-[2rem] flex items-center justify-center transition-all active:scale-90 shadow-xl",
            side === "pro"
              ? "bg-emerald-500 text-white disabled:opacity-30"
              : "bg-rose-500 text-white disabled:opacity-30"
          )}
        >
          <Plus size={44} strokeWidth={3} />
        </button>
      </div>
    </motion.form>
  );
};

// ─── DEBATE CARD ──────────────────────────────────────────────────────────────
interface DebateCardProps {
  debate: Debate;
  deviceId: string;
  userName: string;
  sortMode: SortMode;
  showToast: (msg: string, type?: "error" | "success" | "warn") => void;
  onOpenThread: (point: Point) => void;
  onCounterReply: (point: Point) => void;
}

const DebateCard: React.FC<DebateCardProps> = ({
  debate,
  deviceId,
  userName,
  sortMode,
  showToast,
  onOpenThread,
  onCounterReply,
}) => {
  const [points, setPoints] = useState<Point[]>([]);
  const [collapsed, setCollapsed] = useState(false);
  const [showAddPoint, setShowAddPoint] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, "debate_points"),
      where("debateId", "==", debate.id),
      where("parentId", "==", null),
      orderBy("createdAt", "desc"),
      limit(40)
    );
    return onSnapshot(q, (snap) => {
      setPoints(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Point)));
    });
  }, [debate.id]);

  const sortedPoints = useMemo(() => {
    if (sortMode === "top")
      return [...points].sort(
        (a, b) => b.upvotes - b.downvotes - (a.upvotes - a.downvotes)
      );
    if (sortMode === "hot")
      return [...points].sort(
        (a, b) => b.upvotes + b.replyCount * 2 - (a.upvotes + a.replyCount * 2)
      );
    return points; // new: already desc by createdAt
  }, [points, sortMode]);

  const proPoints = sortedPoints.filter((p) => p.side === "pro");
  const conPoints = sortedPoints.filter((p) => p.side === "con");
  const totalVotes = points.reduce((s, p) => s + p.upvotes + p.downvotes, 0);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  const handleVote = async (pointId: string, type: "up" | "down") => {
    const existing = getUserVote(pointId, deviceId);
    const ref = doc(db, "debate_points", pointId);
    try {
      if (existing === type) {
        // Toggle off
        await updateDoc(ref, {
          [type === "up" ? "upvotes" : "downvotes"]: increment(-1),
        });
        setUserVote(pointId, deviceId, null);
      } else {
        const updates: Record<string, any> = {
          [type === "up" ? "upvotes" : "downvotes"]: increment(1),
        };
        if (existing) {
          updates[existing === "up" ? "upvotes" : "downvotes"] = increment(-1);
        }
        await updateDoc(ref, updates);
        setUserVote(pointId, deviceId, type);
      }
    } catch {
      showToast("Vote failed. Try again.");
    }
  };

  const canDelete = deviceId === debate.creatorId;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-[2.5rem] border-4 border-stone-200 overflow-hidden shadow-sm hover:shadow-xl transition-all mb-12"
      style={{ background: "#FEFCF9" }}
    >
      {/* Card header */}
      <div className="px-10 py-6 border-b-2 border-stone-100 flex items-start gap-10">
        <div className="flex-1 min-w-0">
          <h3
            className="text-4xl font-bold text-slate-900 leading-[1.2] break-words whitespace-pre-wrap font-claude-serif"
          >
            {debate.title}
          </h3>
          <div className="flex items-center gap-4 mt-4 flex-wrap">
            <span
              className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.15em] bg-amber-100/80 text-amber-950 px-3 py-1 rounded-full shadow-inner"
            >
              <Hash size={12} />
              {debate.category}
            </span>
            <span
              className="text-[12px] font-medium uppercase tracking-[0.05em] text-stone-500"
            >
              by {debate.creatorName}
            </span>
            {canDelete && (
              <button
                onClick={() => setShowConfirmDelete(true)}
                className="ml-auto p-2 rounded-2xl bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition-all shadow-sm active:scale-90"
                title="Delete Debate"
              >
                <Trash2 size={24} />
              </button>
            )}
          </div>
        </div>

        {/* Stats + collapse */}
        <div className="flex flex-col items-end gap-4 shrink-0">
          <button
            onClick={() => setCollapsed((p) => !p)}
            className="w-16 h-16 rounded-2xl bg-stone-100 hover:bg-stone-200 flex items-center justify-center transition-all shadow-md active:scale-90 border-2 border-stone-200"
          >
            {collapsed ? <ChevronDown size={28} strokeWidth={2} /> : <ChevronUp size={28} strokeWidth={2} />}
          </button>
          <div className="flex items-center gap-6 text-black">
            <div
              className="flex items-center gap-2"
              title="Total votes cast"
            >
              <TrendingUp size={24} />
              <span
                className="text-lg font-semibold"
              >
                {totalVotes}
              </span>
            </div>
            <div className="flex items-center gap-2" title="Arguments">
              <MessageSquare size={24} />
              <span
                className="text-lg font-semibold"
              >
                {points.length}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Overlay */}
      <AnimatePresence>
        {showConfirmDelete && (
          <div className="fixed inset-0 z-[1000] bg-black/80 backdrop-blur-2xl flex items-center justify-center p-10" onClick={() => setShowConfirmDelete(false)}>
            <motion.div 
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-[4rem] p-20 max-w-2xl w-full border-[6px] border-stone-200 shadow-[0_40px_100px_rgba(0,0,0,0.4)] text-center"
            >
              <div className="w-32 h-32 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-10 text-rose-600 shadow-inner">
                <Trash2 size={64} />
              </div>
              <h4 className="text-4xl font-bold text-stone-900 mb-6 font-claude-serif">
                Delete Debate?
              </h4>
              <p className="text-xl text-stone-600 mb-14 leading-relaxed font-medium">
                This will permanently remove this entire topic and all arguments. This action cannot be undone.
              </p>
              <div className="flex flex-col gap-6">
                <button 
                  onClick={async () => {
                    await deleteDoc(doc(db, "debates", debate.id));
                    setShowConfirmDelete(false);
                    showToast("Debate deleted", "success");
                  }}
                  className="w-full py-8 rounded-[2rem] bg-rose-600 text-white text-xl font-semibold uppercase tracking-[0.1em] hover:bg-rose-700 transition-all shadow-2xl active:scale-95"
                >
                  Yes, Delete Topic
                </button>
                <button 
                  onClick={() => setShowConfirmDelete(false)}
                  className="w-full py-8 rounded-[2rem] bg-stone-100 text-stone-600 text-xl font-semibold uppercase tracking-[0.1em] hover:bg-stone-200 transition-all"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Card body */}
      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
            className="overflow-hidden"
          >
            <div className="px-12 py-8">
              {/* Split layout: FOR on left, AGAINST on right */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-0 relative min-h-[500px]">
                {/* Vertical Divider */}
                <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-2 bg-stone-200 -translate-x-1/2 z-0" />

                {/* FOR Side */}
                <div className="md:pr-16 pb-16 md:pb-0">
                  <div className="flex items-center gap-6 mb-12 sticky top-0 bg-[#FEFCF9] py-6 z-10">
                    <div className="w-8 h-8 rounded-full bg-emerald-500 shadow-md" />
                    <span
                      className="text-[20px] font-semibold uppercase tracking-[0.2em] text-emerald-950"
                    >
                      For ({proPoints.length})
                    </span>
                  </div>
                  
                  <div className="space-y-8">
                    {proPoints.length > 0 ? (
                      proPoints.map((p) => (
                        <PointChip
                          key={p.id}
                          point={p}
                          deviceId={deviceId}
                          onVote={handleVote}
                          onCounterReply={onCounterReply}
                          onOpenThread={onOpenThread}
                        />
                      ))
                    ) : (
                      <div className="py-32 text-center border-4 border-dashed border-stone-100 rounded-[3rem]">
                        <p className="text-stone-300 font-mono text-xl uppercase tracking-[0.2em] font-medium">No arguments</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* AGAINST Side */}
                <div className="md:pl-16 pt-16 md:pt-0 border-t-8 border-stone-200 md:border-t-0">
                  <div className="flex items-center justify-end gap-6 mb-12 sticky top-0 bg-[#FEFCF9] py-6 z-10">
                    <span
                      className="text-[20px] font-semibold uppercase tracking-[0.2em] text-rose-950"
                    >
                      Against ({conPoints.length})
                    </span>
                    <div className="w-8 h-8 rounded-full bg-rose-500 shadow-md" />
                  </div>

                  <div className="space-y-8">
                    {conPoints.length > 0 ? (
                      conPoints.map((p) => (
                        <PointChip
                          key={p.id}
                          point={p}
                          deviceId={deviceId}
                          onVote={handleVote}
                          onCounterReply={onCounterReply}
                          onOpenThread={onOpenThread}
                        />
                      ))
                    ) : (
                      <div className="py-32 text-center border-4 border-dashed border-stone-100 rounded-[3rem]">
                        <p className="text-stone-300 font-mono text-xl uppercase tracking-[0.2em] font-medium">No arguments</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Add point row */}
              <AnimatePresence>
                {showAddPoint && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden mt-20 bg-white rounded-[3.5rem] border-[6px] border-stone-200 p-4 shadow-inner"
                  >
                    <AddPointRow
                      debateId={debate.id}
                      deviceId={deviceId}
                      userName={userName}
                      showToast={showToast}
                      onAfterPost={() => setShowAddPoint(false)}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Card footer */}
            <div className="px-12 pb-12">
              <button
                onClick={() => setShowAddPoint((p) => !p)}
                className={cn(
                  "w-full py-8 rounded-[2.5rem] border-4 text-[20px] font-semibold uppercase tracking-[0.2em] transition-all",
                  showAddPoint
                    ? "bg-stone-900 text-white border-stone-900 shadow-xl"
                    : "bg-white text-black border-dashed border-stone-200 hover:border-stone-500 hover:bg-stone-50"
                )}
              >
                {showAddPoint ? "✕ Cancel" : "+ Add your point"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
};

// ─── COUNTER REPLY DRAWER ──────────────────────────────────────────────────────
interface CounterReplyDrawerProps {
  parentPoint: Point;
  debate: Debate;
  deviceId: string;
  userName: string;
  onClose: () => void;
  showToast: (msg: string, type?: "error" | "success" | "warn") => void;
}

const CounterReplyDrawer: React.FC<CounterReplyDrawerProps> = ({
  parentPoint,
  debate,
  deviceId,
  userName,
  onClose,
  showToast,
}) => {
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const oppositeSide: "pro" | "con" =
    parentPoint.side === "pro" ? "con" : "pro";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    if (!passRateLimit(`point_${deviceId}`, RL_POINT.max, RL_POINT.ms)) {
      showToast("Max 8 points per 15 min.", "warn");
      return;
    }
    setSubmitting(true);
    try {
      await addDoc(collection(db, "debate_points"), {
        debateId: debate.id,
        text: text.trim(),
        side: oppositeSide,
        authorId: deviceId,
        authorName: userName,
        upvotes: 0,
        downvotes: 0,
        replyCount: 0,
        parentId: parentPoint.id,
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, "debate_points", parentPoint.id), {
        replyCount: increment(1),
      });
      showToast("Counter argument posted!", "success");
      onClose();
    } catch {
      showToast("Failed to post. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/80 backdrop-blur-2xl"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 300, damping: 40 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[1400px] rounded-t-[5rem] shadow-[0_-20px_100px_rgba(0,0,0,0.5)] overflow-hidden border-t-[10px] border-x-[10px] border-stone-200"
        style={{ background: "#F8F4EE" }}
      >
        {/* Handle */}
        <div className="flex justify-center pt-8 pb-4">
          <div className="w-32 h-3 rounded-full bg-stone-300" />
        </div>

        <div className="px-24 pb-20">
          <div className="flex items-start justify-between mb-12">
            <div>
              <span
                className={cn(
                  "text-[18px] font-semibold uppercase tracking-[0.2em] px-8 py-4 rounded-full shadow-sm",
                  oppositeSide === "pro"
                    ? "bg-emerald-200 text-emerald-950"
                    : "bg-rose-200 text-rose-950"
                )}
              >
                Counter as {oppositeSide === "pro" ? "For" : "Against"}
              </span>
              <p
                className="text-4xl text-stone-600 mt-8 line-clamp-2 font-medium leading-tight"
              >
                Replying to: <span className="text-black italic break-words whitespace-pre-wrap font-claude-serif">"{parentPoint.text}"</span>
              </p>
            </div>
            <button
              onClick={onClose}
              className="w-24 h-24 rounded-[2.5rem] bg-stone-100 flex items-center justify-center hover:bg-stone-200 transition-all border-4 border-stone-200 shadow-xl active:scale-90"
            >
              <X size={44} strokeWidth={3} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex gap-10">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={220}
              autoFocus
              placeholder={`Counter with a ${oppositeSide === "pro" ? "FOR" : "AGAINST"} argument…`}
              className="flex-1 bg-white border-4 border-stone-200 rounded-[3rem] px-12 py-10 text-[32px] font-medium focus:outline-none focus:border-stone-900 transition-all shadow-inner"
            />
            <button
              type="submit"
              disabled={submitting || !text.trim()}
              className={cn(
                "px-14 py-10 rounded-[2.5rem] text-[24px] font-semibold uppercase tracking-[0.2em] transition-all active:scale-95 disabled:opacity-40 shadow-2xl",
                oppositeSide === "pro"
                  ? "bg-emerald-600 text-white"
                  : "bg-rose-600 text-white"
              )}
            >
              Post
            </button>
          </form>
        </div>
      </motion.div>
    </motion.div>
  );
};

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
export const DebatePage: React.FC = () => {
  const [currentUid, setCurrentUid] = useState<string | null>(auth.currentUser?.uid || null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) setCurrentUid(user.uid);
    });
    return () => unsub();
  }, []);

  // Effective ID for identity checks
  const deviceId = currentUid || "anonymous";

  const [userName, setUserName] = useState(
    getStoredName() || randomName()
  );

  // Persist name if newly randomised
  useEffect(() => {
    if (!getStoredName()) saveStoredName(userName);
  }, []);

  const [debates, setDebates] = useState<Debate[]>([]);
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [sortMode, setSortMode] = useState<SortMode>("new");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [threadPoint, setThreadPoint] = useState<{
    point: Point;
    debate: Debate;
  } | null>(null);
  const [counterPoint, setCounterPoint] = useState<{
    point: Point;
    debate: Debate;
  } | null>(null);
  const [toast, setToast] = useState<{
    msg: string;
    type: "error" | "success" | "warn";
  } | null>(null);

  const showToast = useCallback(
    (msg: string, type: "error" | "success" | "warn" = "error") => {
      setToast({ msg, type });
      setTimeout(() => setToast(null), 3500);
    },
    []
  );

  // Live fetch debates
  useEffect(() => {
    const q = query(
      collection(db, "debates"),
      orderBy("createdAt", "desc"),
      limit(50)
    );
    return onSnapshot(q, (snap) => {
      setDebates(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Debate)));
    });
  }, []);

  const filteredDebates = useMemo(
    () =>
      categoryFilter === "All"
        ? debates
        : debates.filter(
            (d) => d.category.toLowerCase() === categoryFilter.toLowerCase()
          ),
    [debates, categoryFilter]
  );

  const openThread = useCallback(
    (point: Point) => {
      const debate = debates.find((d) => d.id === point.debateId);
      if (debate) setThreadPoint({ point, debate });
    },
    [debates]
  );

  const openCounter = useCallback(
    (point: Point) => {
      const debate = debates.find((d) => d.id === point.debateId);
      if (debate) setCounterPoint({ point, debate });
    },
    [debates]
  );

  return (
    <>
      <style>{`
        * { box-sizing: border-box; }
        body { background: #F5F0E8; }
        ::-webkit-scrollbar { width: 8px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #D6CEBF; border-radius: 99px; }
        ::-webkit-scrollbar-thumb:hover { background: #B5AAA0; }
      `}</style>

      <div
        className="min-h-screen font-claude"
        style={{ background: "#F5F0E8" }}
      >
        {/* ── TOP NAV ── */}
        <header
          className="sticky top-0 z-50 border-b-4 border-stone-200/80 backdrop-blur-md"
          style={{ background: "rgba(245, 240, 232, 0.95)" }}
        >
          <div className="px-10 md:px-14">
            {/* Main row */}
            <div className="h-32 flex items-center justify-between gap-10">
              <div className="flex items-center gap-10">
                <button
                  onClick={() => navigateToPage('home')}
                  className="w-16 h-16 rounded-full flex items-center justify-center bg-white border-4 border-stone-200 hover:bg-stone-50 transition-all shadow-md active:scale-90"
                >
                  <ArrowLeft size={28} className="text-stone-700" />
                </button>
                <div>
                  <h1
                    className="text-6xl font-bold text-stone-900 leading-none font-claude-serif"
                  >
                    Debates
                  </h1>
                  <div className="flex items-center gap-4 mt-3">
                    <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
                    <span
                      className="text-[18px] font-semibold uppercase tracking-[0.2em] text-black"
                    >
                      Live · {debates.length} active
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-8">
                {/* Sort modes */}
                <div className="hidden md:flex bg-white border-4 border-stone-200 rounded-[2rem] p-2.5 gap-2.5 shadow-sm">
                  {(
                    [
                      { key: "new", icon: Clock, label: "New" },
                      { key: "top", icon: TrendingUp, label: "Top" },
                      { key: "hot", icon: Flame, label: "Hot" },
                    ] as const
                  ).map(({ key, icon: Icon, label }) => (
                    <button
                      key={key}
                      onClick={() => setSortMode(key)}
                      className={cn(
                        "flex items-center gap-3 px-8 py-4 rounded-3xl text-[16px] font-semibold uppercase tracking-widest transition-all",
                        sortMode === key
                          ? "bg-stone-900 text-white shadow-xl"
                          : "text-stone-600 hover:text-stone-900 hover:bg-stone-50"
                      )}
                    >
                      <Icon size={18} />
                      {label}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setShowCreateModal(true)}
                  className="flex items-center gap-4 px-10 py-5 rounded-[2rem] bg-stone-900 text-white text-[18px] font-semibold uppercase tracking-[0.1em] hover:bg-stone-700 transition-all active:scale-95 shadow-2xl"
                >
                  <Plus size={24} />
                  <span className="hidden sm:block">Create debate</span>
                </button>
              </div>
            </div>

            {/* Category filter row */}
            <div className="flex items-center gap-5 pb-8 overflow-x-auto scrollbar-hide mt-4">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  className={cn(
                    "shrink-0 px-8 py-4 rounded-[1.5rem] text-[16px] font-semibold uppercase tracking-[0.1em] transition-all border-4",
                    categoryFilter === cat
                      ? "bg-stone-900 text-white border-stone-900 shadow-xl"
                      : "bg-white text-stone-600 border-stone-200 hover:border-stone-500 hover:text-stone-900 shadow-md"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* ── MAIN FEED ── */}
        <main className="px-6 md:px-10 py-12 max-w-[1700px] mx-auto">
          {/* Mobile sort */}
          <div className="flex md:hidden gap-3 mb-8">
            {(
              [
                { key: "new", icon: Clock, label: "New" },
                { key: "top", icon: TrendingUp, label: "Top" },
                { key: "hot", icon: Flame, label: "Hot" },
              ] as const
            ).map(({ key, icon: Icon, label }) => (
              <button
                key={key}
                onClick={() => setSortMode(key)}
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 px-3 py-3.5 rounded-xl text-[12px] font-semibold uppercase tracking-widest transition-all border-2 shadow-sm",
                  sortMode === key
                    ? "bg-stone-900 text-white border-stone-900 shadow-md"
                    : "bg-white text-stone-600 border-stone-200"
                )}
              >
                <Icon size={12} />
                {label}
              </button>
            ))}
          </div>

          {filteredDebates.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-32"
            >
              <div
                className="w-24 h-24 rounded-[2rem] bg-white border-2 border-dashed border-stone-300 flex items-center justify-center mx-auto mb-6"
              >
                <MessageSquare size={32} className="text-stone-300" />
              </div>
              <h3
                style={{ fontFamily: "'Playfair Display', serif" }}
                className="text-4xl font-bold text-black mb-3"
              >
                No debates here yet.
              </h3>
              <p
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
                className="text-[14px] font-semibold uppercase tracking-widest text-black mb-10"
              >
                Be the first to start one in this category.
              </p>
              <button
                onClick={() => setShowCreateModal(true)}
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
                className="px-10 py-4 rounded-2xl bg-stone-900 text-white text-[14px] font-semibold uppercase tracking-widest hover:bg-stone-700 transition-all shadow-xl"
              >
                + Create debate
              </button>
            </motion.div>
          ) : (
            <div className="space-y-10">
              <AnimatePresence mode="popLayout">
                {filteredDebates.map((debate) => (
                  <DebateCard
                    key={debate.id}
                    debate={debate}
                    deviceId={deviceId}
                    userName={userName}
                    sortMode={sortMode}
                    showToast={showToast}
                    onOpenThread={openThread}
                    onCounterReply={openCounter}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}

          {/* Footer */}
          <div className="mt-24 pb-12 text-center">
            <div className="inline-flex items-center gap-4 px-8 py-5 rounded-[2rem] bg-white border-2 border-stone-200 shadow-sm">
              <Shield size={18} className="text-black" />
              <span
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
                className="text-[13px] font-bold uppercase tracking-[0.25em] text-black"
              >
                Device-based ID · No login · Rate-limited · Nepalish
              </span>
            </div>
          </div>
        </main>

        {/* ── MODALS ── */}
        <AnimatePresence>
          {showCreateModal && (
            <CreateDebateModal
              deviceId={deviceId}
              onClose={() => setShowCreateModal(false)}
              onCreated={(id) => {
                setCategoryFilter("All");
              }}
              showToast={showToast}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {threadPoint && (
            <ThreadModal
              point={threadPoint.point}
              debate={threadPoint.debate}
              deviceId={deviceId}
              userName={userName}
              onClose={() => setThreadPoint(null)}
              onVote={async (pointId, type) => {
                const existing = getUserVote(pointId, deviceId);
                const ref = doc(db, "debate_points", pointId);
                if (existing === type) {
                  await updateDoc(ref, {
                    [type === "up" ? "upvotes" : "downvotes"]: increment(-1),
                  });
                  setUserVote(pointId, deviceId, null);
                } else {
                  const updates: Record<string, any> = {
                    [type === "up" ? "upvotes" : "downvotes"]: increment(1),
                  };
                  if (existing)
                    updates[existing === "up" ? "upvotes" : "downvotes"] =
                      increment(-1);
                  await updateDoc(ref, updates);
                  setUserVote(pointId, deviceId, type);
                }
              }}
              showToast={showToast}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {counterPoint && (
            <CounterReplyDrawer
              parentPoint={counterPoint.point}
              debate={counterPoint.debate}
              deviceId={deviceId}
              userName={userName}
              onClose={() => setCounterPoint(null)}
              showToast={showToast}
            />
          )}
        </AnimatePresence>

        {/* ── TOAST ── */}
        <AnimatePresence>
          {toast && (
            <Toast
              message={toast.msg}
              type={toast.type}
              onClose={() => setToast(null)}
            />
          )}
        </AnimatePresence>
      </div>
    </>
  );
};

export default DebatePage;
