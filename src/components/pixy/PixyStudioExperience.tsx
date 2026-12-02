"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BUDGET_OPTIONS,
  getInactivityCheckinLine,
  getWildcardRejectionLines,
  LAUNCH_OPTIONS,
  MAIN_SEQUENCE,
  SERVICE_OPTIONS,
} from "@/lib/pixy/conversation";
import { CORE_PIXY_SERVICE_TITLES } from "./scene/PixyServicesTablet";
import { getOfflineFallback } from "@/lib/pixy/fallback";
import {
  ChatRequestBody,
  EMPTY_FORM_DATA,
  FormData,
  StepId,
} from "@/lib/pixy/types";
import type {
  PixyComputingStyle,
  PixyEmotion,
  PixyGazeMode,
  PixyReactiveMood,
  PixySpeechGestureStyle,
} from "./scene/springMath";
import type { PixyNotesTabletMode } from "./scene/PixyNotesTablet";
import type { PixyTouchZone } from "./scene/PixyStudioStage";
import { SpeechPlaybackHandle, usePixyAudio } from "./audio/usePixyAudio";
import { DialogueStack } from "./ui/DialogueStack";
import {
  InputFocusNDC,
  MinimalProjectInput,
} from "./ui/MinimalInput";
import {
  BottomLinearProgress,
  CircularBackButton,
  PixyAutonomousGesture,
  StudioOptionPills,
  VerticalSoundToggle,
} from "./ui/StudioControls";

const PixyStudioStage = dynamic(
  () =>
    import("./scene/PixyStudioStage")
      .then((m) => m.PixyStudioStage)
      .catch(() =>
        import("./scene/PixyStudioStage").then((m) => m.PixyStudioStage)
      ),
  { ssr: false }
);

const STUDIO_INTRO_OPTIONS = [
  "Start a project",
  "Explore services",
  "Come work here",
  "Send a brief hello",
  "See how we operate",
];

const STUDIO_COMPLETE_OPTIONS = [
  "Explore Pixenox",
  "Pixenox Culture",
  "Start again",
];

/** Steps where Pixy actively waits for the visitor's answer (typing or clicking) */
const INTERACTIVE_WAIT_STEPS = new Set<StepId>([
  "intro",
  "name",
  "services",
  "company",
  "budget",
  "launch",
  "project",
  "email",
]);

const INACTIVITY_CHECKIN_DELAY_MS = 10_000;
const FOLLOWUP_SILENT_WAVE_DELAY_MS = 15_000;

/**
 * Semantic cue detectors matching spoken meaning to Pixy's face-to-user
 * prosody hand-gesture style (`speechStyle`) and accent gestures!
 */
const ARCHITECTURE_CUE_RE =
  /\b(architecture|multi-agent|infrastructure|engenox|geo|aeo|autonomous|platform|production-grade|operating system|moat|backbone|arena|scale)\b/i;
const CALIBRATE_CUE_RE =
  /\b(budget|investment|scope|calibrate|timeline|cadence|launch|ballpark|velocity|window|horsepower)\b/i;
const INSIGHT_CUE_RE =
  /\b(problem statement|dissecting|ownership|senior builders|deterministic|compound|unool|under the hood)\b/i;
const INQUIRE_CUE_RE =
  /\b(what should i call|who am i|which company|what's your role|what role|what are we building|what's the core|where should we|which door|what ambitious)\b/i;
const HURRAY_CUE_RE =
  /\b(locked in|encrypted|routed|boom|celebrat|safely locked|we're in)\b/i;
const WITTY_CUE_RE =
  /\b(hello there|stranger|good looking|charmer|heartthrob|flirt|blush|favorite|attention|attractive|dangerously|first date|catnip|missed connections|chemistry|trouble|shy|vip|smooth move|slow burn|tempted|taxes)\b/i;
const SELF_CHEST_CUE_RE =
  /\b(i'm pixy|i am pixy|pixenox|we build|we engineer|we create|trust me|our studio|our team|my job|personally|between us)\b/i;
const IDEA_TEMPLE_CUE_RE =
  /\b(sharpest|ai mind|smart|autonomous|copilot|agent|intelligence|strategy|architect|guardrail|genius|brain|hallucinat)\b/i;
const FOLD_CONFIDENT_CUE_RE =
  /\b(boring form|bold move|bloated|zero fluff|no fluff|no corporate|bureaucracy|skip|real talk|not into|off-menu|side quest|serious)\b/i;
const CHIN_EXPLAIN_CUE_RE =
  /\b(bottleneck|messy|problem|broken|pain point|why|curious|dissect|hidden|crawl blocker|stuck|challenge|wondering)\b/i;
const CORE_UNITE_CUE_RE =
  /\b(together|connect|unify|sync|command center|one live|combine|integrate|official|team|align)\b/i;
const COUNT_POINT_CUE_RE =
  /\b(first|second|third|three sharp|three arenas|step|example|number one|for instance)\b/i;

const NEXT_DISTINCT_STYLE: Record<PixySpeechGestureStyle, PixySpeechGestureStyle> = {
  self_chest: "idea_temple",
  idea_temple: "story_count",
  confident_fold: "witty_aside",
  chin_explain: "insight_build",
  core_unite: "vision_frame",
  story_count: "vision_frame",
  vision_frame: "core_unite",
  precision_weigh: "story_count",
  curious_inquire: "playful_shrug",
  playful_shrug: "confident_fold",
  enthusiastic_pop: "self_chest",
  triumph_lock: "enthusiastic_pop",
  witty_aside: "chin_explain",
  insight_build: "idea_temple",
  greet_open: "self_chest",
};

function resolveSentencePerformance(
  step: StepId,
  sentenceIndex: number,
  totalSentences: number,
  sentenceText: string,
  turnTone: string,
  isCheckinTurn: boolean,
  isWildcardTurn = false,
  prevStyle: PixySpeechGestureStyle | null = null
): {
  emotion: PixyEmotion;
  speechStyle: PixySpeechGestureStyle;
  gesture: PixyAutonomousGesture | null;
} {
  if (isCheckinTurn) {
    return {
      emotion: "curious",
      speechStyle: "curious_inquire",
      gesture: "checkin_ping",
    };
  }

  const avoidRepeat = (perf: {
    emotion: PixyEmotion;
    speechStyle: PixySpeechGestureStyle;
    gesture: PixyAutonomousGesture | null;
  }) => {
    if (prevStyle && perf.speechStyle === prevStyle) {
      return {
        ...perf,
        speechStyle: NEXT_DISTINCT_STYLE[perf.speechStyle],
      };
    }
    return perf;
  };

  const isFirst = sentenceIndex === 0;
  const isLast = sentenceIndex === totalSentences - 1;

  if (isWildcardTurn && step === "services") {
    if (isFirst) {
      return avoidRepeat({
        emotion: "sassy",
        speechStyle: "confident_fold",
        gesture: "dramatic_reject",
      });
    }
    return avoidRepeat({
      emotion: "flirty",
      speechStyle: "curious_inquire",
      gesture: isLast ? "wink" : null,
    });
  }

  // 1) INTRO: Beat 1 (sharpest AI mind) -> Temple Idea + Wave; Beat 2 (skipped boring forms) -> Confident Fold + Wink!
  if (step === "intro") {
    if (isFirst) {
      return avoidRepeat({
        emotion: "welcoming",
        speechStyle: "idea_temple",
        gesture: "wave",
      });
    }
    return avoidRepeat({
      emotion: "flirty",
      speechStyle: "confident_fold",
      gesture: "wink",
    });
  }

  // 2) COMPLETE & CAREERS_REDIRECT: Enthusiastic Pop -> Self Chest -> Triumph Lock!
  if (step === "complete" || step === "careers_redirect") {
    if (sentenceIndex === 0) {
      return avoidRepeat({
        emotion: "hurray",
        speechStyle: "enthusiastic_pop",
        gesture: "uplink_boost",
      });
    }
    if (sentenceIndex === 1) {
      return avoidRepeat({
        emotion: "flirty",
        speechStyle: "self_chest",
        gesture: "wink",
      });
    }
    return avoidRepeat({
      emotion: "joy",
      speechStyle: "triumph_lock",
      gesture: null,
    });
  }

  // 3) EXPLORE & CULTURE: Self Chest -> Vision Frame -> Idea Temple -> Core Unite / Curious Inquire!
  if (step === "explore" || step === "culture") {
    if (sentenceIndex === 0) {
      return avoidRepeat({
        emotion: "flirty",
        speechStyle: "self_chest",
        gesture: "wink",
      });
    }
    if (sentenceIndex === 1) {
      return avoidRepeat({
        emotion: "joy",
        speechStyle: "vision_frame",
        gesture: null,
      });
    }
    if (sentenceIndex === 2) {
      return avoidRepeat({
        emotion: "curious",
        speechStyle: "idea_temple",
        gesture: null,
      });
    }
    return avoidRepeat({
      emotion: isLast && step === "culture" ? "flirty" : "welcoming",
      speechStyle: isLast && step === "culture" ? "curious_inquire" : "core_unite",
      gesture: null,
    });
  }

  // 3b) EXPLORE SERVICES WALKTHROUGH (5 unmistakably distinct gestures):
  //     Confident Fold -> Single-Arm Count -> Wide Vision Frame -> Core Unite -> Curiously Point/Inquire
  if (step === "services" && totalSentences >= 4) {
    if (isFirst) {
      return avoidRepeat({
        emotion: "flirty",
        speechStyle: "confident_fold",
        gesture: "wink",
      });
    }
    if (isLast) {
      return avoidRepeat({
        emotion: "flirty",
        speechStyle: "curious_inquire",
        gesture: null,
      });
    }
    if (sentenceIndex === 1) {
      return avoidRepeat({
        emotion: "joy",
        speechStyle: "story_count",
        gesture: null,
      });
    }
    if (sentenceIndex === 2) {
      return avoidRepeat({
        emotion: "curious",
        speechStyle: "vision_frame",
        gesture: null,
      });
    }
    return avoidRepeat({
      emotion: "welcoming",
      speechStyle: "core_unite",
      gesture: null,
    });
  }

  // 4) Semantic cue priority matching the exact context of what Pixy is saying
  if (HURRAY_CUE_RE.test(sentenceText)) {
    return avoidRepeat({
      emotion: "hurray",
      speechStyle: isFirst ? "enthusiastic_pop" : "triumph_lock",
      gesture: isFirst ? "uplink_boost" : null,
    });
  }
  if (FOLD_CONFIDENT_CUE_RE.test(sentenceText)) {
    return avoidRepeat({
      emotion: "sassy",
      speechStyle: "confident_fold",
      gesture: isFirst ? "wink" : null,
    });
  }
  if (CHIN_EXPLAIN_CUE_RE.test(sentenceText)) {
    return avoidRepeat({
      emotion: "curious",
      speechStyle: "chin_explain",
      gesture: null,
    });
  }
  if (CORE_UNITE_CUE_RE.test(sentenceText)) {
    return avoidRepeat({
      emotion: "joy",
      speechStyle: "core_unite",
      gesture: null,
    });
  }
  if (IDEA_TEMPLE_CUE_RE.test(sentenceText)) {
    return avoidRepeat({
      emotion: "curious",
      speechStyle: "idea_temple",
      gesture: null,
    });
  }
  if (COUNT_POINT_CUE_RE.test(sentenceText)) {
    return avoidRepeat({
      emotion: "joy",
      speechStyle: "story_count",
      gesture: null,
    });
  }
  if (SELF_CHEST_CUE_RE.test(sentenceText)) {
    return avoidRepeat({
      emotion: turnTone === "flirty" ? "flirty" : "welcoming",
      speechStyle: "self_chest",
      gesture: null,
    });
  }
  if (CALIBRATE_CUE_RE.test(sentenceText) || step === "budget" || step === "launch") {
    return avoidRepeat({
      emotion: step === "budget" ? "sassy" : "flirty",
      speechStyle: "precision_weigh",
      gesture: isFirst && step === "budget" ? "wink" : null,
    });
  }
  if (ARCHITECTURE_CUE_RE.test(sentenceText)) {
    return avoidRepeat({
      emotion: turnTone === "flirty" ? "flirty" : "joy",
      speechStyle: "vision_frame",
      gesture: null,
    });
  }
  if (INSIGHT_CUE_RE.test(sentenceText)) {
    return avoidRepeat({
      emotion: "curious",
      speechStyle: "insight_build",
      gesture: null,
    });
  }
  if (WITTY_CUE_RE.test(sentenceText)) {
    return avoidRepeat({
      emotion: turnTone === "sassy" ? "sassy" : "flirty",
      speechStyle: isLast ? "curious_inquire" : "playful_shrug",
      gesture: isFirst ? "wink" : null,
    });
  }
  if (INQUIRE_CUE_RE.test(sentenceText) || isLast) {
    return avoidRepeat({
      emotion:
        step === "name" || step === "email" || turnTone === "flirty" || turnTone === "witty"
          ? "flirty"
          : step === "project"
            ? "curious"
            : "welcoming",
      speechStyle: "curious_inquire",
      gesture: null,
    });
  }

  // 5) Step & Groq tone fallbacks rotating cleanly across distinct silhouettes!
  const fallbackRotation: PixySpeechGestureStyle[] = [
    "greet_open",
    "enthusiastic_pop",
    "self_chest",
    "vision_frame",
    "witty_aside",
    "core_unite",
    "story_count",
  ];
  const fallbackEmotions: PixyEmotion[] = ["welcoming", "joy", "welcoming", "curious"];
  if (turnTone === "flirty" || turnTone === "sassy" || turnTone === "witty") {
    return avoidRepeat({
      emotion: turnTone === "sassy" ? "sassy" : "flirty",
      speechStyle: sentenceIndex % 2 === 0 ? "witty_aside" : "playful_shrug",
      gesture: isFirst ? "wink" : null,
    });
  }
  if (turnTone === "curious" || step === "project" || step === "company") {
    return avoidRepeat({
      emotion: sentenceIndex % 2 === 0 ? "curious" : "welcoming",
      speechStyle: sentenceIndex % 2 === 0 ? "chin_explain" : "insight_build",
      gesture: null,
    });
  }
  if (step === "services") {
    return avoidRepeat({
      emotion: sentenceIndex % 2 === 0 ? "joy" : "welcoming",
      speechStyle: "vision_frame",
      gesture: null,
    });
  }
  return avoidRepeat({
    emotion: fallbackEmotions[sentenceIndex % fallbackEmotions.length],
    speechStyle: fallbackRotation[sentenceIndex % fallbackRotation.length],
    gesture: null,
  });
}

interface HistorySnapshot {
  step: StepId;
  flowMode: "project" | "hello";
  messages: string[];
  turnTone: string;
  previousLine: string | null;
  formData: FormData;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function PixyStudioExperience() {
  const router = useRouter();
  const stageRootRef = useRef<HTMLDivElement>(null);

  const {
    soundEnabled,
    audioUnlocked,
    toggleSound,
    unlockAudio,
    visemeRef,
    pulseSyllable,
    playSfx,
    speakLine,
    prefetchLine,
    prefetchLines,
    cancelPrefetches,
    hasPreparedLine,
    stopSpeech,
  } = usePixyAudio({ defaultEnabled: true, stageElementRef: stageRootRef });

  const [step, setStep] = useState<StepId>("intro");
  const [flowMode, setFlowMode] = useState<"project" | "hello">("project");
  const [formData, setFormData] = useState<FormData>(EMPTY_FORM_DATA);

  const [messages, setMessages] = useState<string[]>([]);
  const [turnTone, setTurnTone] = useState<string>("welcoming");
  const [sentenceEmotion, setSentenceEmotion] = useState<PixyEmotion>("welcoming");
  const [speechStyle, setSpeechStyle] = useState<PixySpeechGestureStyle>("greet_open");
  const [speechTurnId, setSpeechTurnId] = useState(0);
  const lastSpeechStyleRef = useRef<PixySpeechGestureStyle | null>(null);
  const [msgIndex, setMsgIndex] = useState(0);
  const [previousLine, setPreviousLine] = useState<string | null>(null);
  const [playbackHandle, setPlaybackHandle] = useState<SpeechPlaybackHandle | null>(null);
  const [isTypingDone, setIsTypingDone] = useState(false);
  const [isAudioDone, setIsAudioDone] = useState(false);
  const [isThinking, setIsThinking] = useState(true);

  /** Keeps input/options mounted once unlocked for the current step (even during 10s check-in!) */
  const [stepControlsUnlocked, setStepControlsUnlocked] = useState(false);
  const [isCheckinTurn, setIsCheckinTurn] = useState(false);
  const [isWildcardTurn, setIsWildcardTurn] = useState(false);
  const [wildcardRejectCount, setWildcardRejectCount] = useState(0);
  const [checkinGazeActive, setCheckinGazeActive] = useState(false);

  const [inputFocused, setInputFocused] = useState(false);
  const [inputTargetNDC, setInputTargetNDC] = useState<InputFocusNDC | null>(null);
  const [hoveredPillNDC, setHoveredPillNDC] = useState<{ x: number; y: number } | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [errorBurstId, setErrorBurstId] = useState(0);
  const [gestureEvent, setGestureEvent] = useState<{
    id: number;
    kind: PixyAutonomousGesture;
  } | null>(null);
  const [typingNodId, setTypingNodId] = useState(0);
  const [errorMoodActive, setErrorMoodActive] = useState(false);
  const [submissionStatus, setSubmissionStatus] = useState<string | null>(null);
  const [lastInputSource, setLastInputSource] = useState<"tablet" | "conversation" | null>(null);

  const historyRef = useRef<HistorySnapshot[]>([]);
  const [historyDepth, setHistoryDepth] = useState(0);
  const requestVersionRef = useRef(0);
  const recentResponsesRef = useRef<string[]>([]);
  const errorMoodTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const checkinGazeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const keystrokeCountRef = useRef(0);

  /** Bumped on every user typing/clicking action to reset the 10-second inactivity timer */
  const [userActivityTick, setUserActivityTick] = useState(0);
  const hasSpokenCheckinForStepRef = useRef(false);
  const isCheckinSpeakingRef = useRef(false);

  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      if (errorMoodTimerRef.current) clearTimeout(errorMoodTimerRef.current);
      if (checkinGazeTimerRef.current) clearTimeout(checkinGazeTimerRef.current);
    };
  }, []);

  const fireGesture = useCallback((kind: PixyAutonomousGesture) => {
    setGestureEvent((prev) => ({ id: (prev?.id ?? 0) + 1, kind }));
  }, []);

  // Track global typing or clicking to reset the 10-second inactivity check-in timer cleanly
  const registerUserAnswerActivity = useCallback(
    (interruptCheckinSpeech = false) => {
      setUserActivityTick((n) => n + 1);
      setCheckinGazeActive(false);
      if (checkinGazeTimerRef.current) {
        clearTimeout(checkinGazeTimerRef.current);
        checkinGazeTimerRef.current = null;
      }
      if (interruptCheckinSpeech && isCheckinSpeakingRef.current) {
        isCheckinSpeakingRef.current = false;
        stopSpeech();
        setIsTypingDone(true);
        setIsAudioDone(true);
      }
    },
    [stopSpeech]
  );

  useEffect(() => {
    const onKeyDown = () => registerUserAnswerActivity(true);
    const onPointerDown = () => registerUserAnswerActivity(false);
    window.addEventListener("keydown", onKeyDown, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [registerUserAnswerActivity]);

  const handlePixyTouchZone = useCallback(
    (zone: PixyTouchZone) => {
      unlockAudio(false);
      registerUserAnswerActivity(false);
      if (zone === "crown_pet") {
        playSfx("scan");
      } else if (zone === "face_boop") {
        playSfx("wink");
      } else if (zone === "belly_tickle") {
        playSfx("scan");
      }
    },
    [playSfx, registerUserAnswerActivity, unlockAudio]
  );

  const handleUserKeystroke = useCallback(() => {
    registerUserAnswerActivity(true);
    keystrokeCountRef.current += 1;
    if (keystrokeCountRef.current % 8 === 0) {
      setTypingNodId((n) => n + 1);
    }
  }, [registerUserAnswerActivity]);

  const activeLine = messages[msgIndex] ?? "";
  const rawSequenceFinished =
    !isThinking &&
    messages.length > 0 &&
    msgIndex === messages.length - 1 &&
    isTypingDone &&
    isAudioDone;

  // Unlock controls ONCE Pixy finishes speaking, and immediately gesture + turn towards the user's input!
  useEffect(() => {
    if (rawSequenceFinished && !stepControlsUnlocked) {
      setStepControlsUnlocked(true);
      if (INTERACTIVE_WAIT_STEPS.has(step)) {
        fireGesture("invite_input");
        prefetchLine(getInactivityCheckinLine(step));
      }
    }
  }, [rawSequenceFinished, stepControlsUnlocked, step, fireGesture, prefetchLine]);

  const isSequenceReadyForControls = !isThinking && (stepControlsUnlocked || rawSequenceFinished);

  /**
   * 10-SECOND USER INACTIVITY WATCHDOG (preserved 100% intact!):
   * If Pixy has finished asking for input on an interactive step and the visitor hasn't typed
   * or clicked for ~10 seconds, Pixy turns squarely to the visitor, waves/shrugs curiously,
   * and asks whether they are still there!
   */
  useEffect(() => {
    if (
      !stepControlsUnlocked ||
      isThinking ||
      !isTypingDone ||
      !isAudioDone ||
      !INTERACTIVE_WAIT_STEPS.has(step)
    ) {
      return;
    }

    const delayMs = hasSpokenCheckinForStepRef.current
      ? FOLLOWUP_SILENT_WAVE_DELAY_MS
      : INACTIVITY_CHECKIN_DELAY_MS;

    const timer = setTimeout(() => {
      playSfx("ping");
      fireGesture("checkin_ping");
      setCheckinGazeActive(true);
      if (checkinGazeTimerRef.current) clearTimeout(checkinGazeTimerRef.current);
      checkinGazeTimerRef.current = setTimeout(() => {
        setCheckinGazeActive(false);
      }, 3450);

      if (!hasSpokenCheckinForStepRef.current) {
        hasSpokenCheckinForStepRef.current = true;
        isCheckinSpeakingRef.current = true;
        const nudgeLine = getInactivityCheckinLine(step);
        const currentDisplayed = messages[msgIndex] || messages[messages.length - 1] || null;
        if (currentDisplayed) {
          setPreviousLine(currentDisplayed);
        }
        setIsCheckinTurn(true);
        setMessages([nudgeLine]);
        setMsgIndex(0);
      } else {
        setUserActivityTick((n) => n + 1);
      }
    }, delayMs);

    return () => clearTimeout(timer);
  }, [
    stepControlsUnlocked,
    isThinking,
    isTypingDone,
    isAudioDone,
    step,
    userActivityTick,
    messages,
    msgIndex,
    fireGesture,
    playSfx,
  ]);

  const triggerValidationError = useCallback(
    (msg: string) => {
      setValidationError(msg);
      setErrorBurstId((n) => n + 1);
      setErrorMoodActive(true);
      playSfx("error");
      if (errorMoodTimerRef.current) clearTimeout(errorMoodTimerRef.current);
      errorMoodTimerRef.current = setTimeout(() => {
        setErrorMoodActive(false);
      }, 950);
    },
    [playSfx]
  );

  const clearValidationError = useCallback(() => {
    setValidationError(null);
  }, []);

  const handleInputFocusChange = useCallback(
    (focused: boolean, ndc: InputFocusNDC | null) => {
      setInputFocused(focused);
      setInputTargetNDC(ndc);
      if (focused) {
        registerUserAnswerActivity(false);
      }
    },
    [registerUserAnswerActivity]
  );

  // Fetch initial dynamic AI-bot greeting from Groq ONCE cleanly
  useEffect(() => {
    let cancelled = false;
    const version = ++requestVersionRef.current;
    const fallbackIntro = [
      "Well hello there — I'm Pixy, the autonomous AI charmer running Pixenox's studio.",
      "Skip the boring contact forms and flirt with some real engineering instead — what are we building today?",
    ];

    (async () => {
      try {
        const res = await fetch("/api/pixy/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            step: "intro",
            language: "en",
            formData: EMPTY_FORM_DATA,
          } satisfies ChatRequestBody),
        });
        if (cancelled || requestVersionRef.current !== version) return;
        if (!res.ok) throw new Error("intro fetch failed");
        const data = await res.json();
        const introLines =
          Array.isArray(data.messages) && data.messages.length > 0
            ? data.messages
            : fallbackIntro;

        recentResponsesRef.current = [introLines.join(" ")];
        prefetchLines(introLines);
        setTurnTone(typeof data.tone === "string" ? data.tone : "welcoming");
        setPreviousLine(null);
        setIsCheckinTurn(false);
        setMessages(introLines);
        setMsgIndex(0);
        setIsThinking(false);
      } catch {
        if (cancelled || requestVersionRef.current !== version) return;
        prefetchLines(fallbackIntro);
        setTurnTone("welcoming");
        setPreviousLine(null);
        setIsCheckinTurn(false);
        setMessages(fallbackIntro);
        setMsgIndex(0);
        setIsThinking(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [prefetchLines]);

  // Prepare & start Kokoro speech AND drive Pixy's contextual facial emotion + prosody hand style!
  useEffect(() => {
    if (isThinking || !activeLine) {
      setPlaybackHandle(null);
      return;
    }

    let cancelled = false;
    let delayedGestureTimer: ReturnType<typeof setTimeout> | null = null;
    setPlaybackHandle(null);
    setIsTypingDone(false);
    setIsAudioDone(false);

    const perf = resolveSentencePerformance(
      step,
      msgIndex,
      messages.length,
      activeLine,
      turnTone,
      isCheckinTurn,
      isWildcardTurn,
      lastSpeechStyleRef.current
    );
    lastSpeechStyleRef.current = perf.speechStyle;
    setSentenceEmotion(perf.emotion);
    setSpeechStyle(perf.speechStyle);
    setSpeechTurnId((n) => n + 1);

    speakLine(activeLine).then((handle) => {
      if (cancelled) return;
      setPlaybackHandle(handle);

      if (perf.gesture === "wink") {
        const delayMs =
          handle.mode === "audio" && handle.duration > 0.6
            ? Math.min(1100, handle.duration * 350)
            : 400;
        delayedGestureTimer = setTimeout(() => {
          if (!cancelled) {
            playSfx("wink");
            fireGesture("wink");
          }
        }, delayMs);
      } else if (perf.gesture && perf.gesture !== "checkin_ping") {
        if (perf.gesture === "hurray" || perf.gesture === "uplink_boost") {
          playSfx("delight");
        }
        fireGesture(perf.gesture);
      }

      if (msgIndex + 1 < messages.length) {
        prefetchLine(messages[msgIndex + 1]);
      }

      handle.done.then(() => {
        if (!cancelled) {
          isCheckinSpeakingRef.current = false;
          setIsAudioDone(true);
        }
      });
    });

    return () => {
      cancelled = true;
      if (delayedGestureTimer) clearTimeout(delayedGestureTimer);
    };
  }, [
    activeLine,
    msgIndex,
    messages,
    isThinking,
    step,
    turnTone,
    isCheckinTurn,
    isWildcardTurn,
    speakLine,
    prefetchLine,
    fireGesture,
    playSfx,
  ]);

  // Promote completed active sentence into blurred upper slot & advance to next sentence!
  useEffect(() => {
    if (isThinking || !activeLine) return;
    if (!isTypingDone || !isAudioDone) return;

    if (msgIndex < messages.length - 1) {
      const promoteTimer = setTimeout(() => {
        setPreviousLine(messages[msgIndex]);
        setPlaybackHandle(null);
        setIsTypingDone(false);
        setIsAudioDone(false);
        setMsgIndex((prev) => prev + 1);
      }, 50);
      return () => clearTimeout(promoteTimer);
    }

    if (step === "careers_redirect") {
      const t = setTimeout(() => router.push("/careers"), 1100);
      return () => clearTimeout(t);
    }
    if (step === "explore") {
      const t = setTimeout(() => router.push("/engineering"), 1200);
      return () => clearTimeout(t);
    }
  }, [isTypingDone, isAudioDone, isThinking, activeLine, msgIndex, messages, step, router]);

  const advanceToStep = useCallback(
    async (
      nextStep: StepId,
      nextFormData: FormData,
      userInput?: string,
      options?: {
        skipHistory?: boolean;
        nextFlowMode?: "project" | "hello";
        replayShowup?: boolean;
        inputSource?: "tablet" | "conversation" | null;
      }
    ) => {
      unlockAudio(false);
      cancelPrefetches();
      stopSpeech();
      clearValidationError();
      setHoveredPillNDC(null);
      setInputFocused(false);
      setInputTargetNDC(null);
      setPlaybackHandle(null);
      setStepControlsUnlocked(false);
      setIsCheckinTurn(false);
      setIsWildcardTurn(false);
      setWildcardRejectCount(0);
      setCheckinGazeActive(false);
      hasSpokenCheckinForStepRef.current = false;
      isCheckinSpeakingRef.current = false;
      if (options?.replayShowup) {
        setLastInputSource(null);
      } else if (options?.inputSource !== undefined) {
        setLastInputSource(options.inputSource);
      } else if (userInput) {
        setLastInputSource("conversation");
      } else {
        setLastInputSource(null);
      }
      fireGesture(options?.replayShowup ? "showup" : "affirm_lock");

      if (options?.nextFlowMode) setFlowMode(options.nextFlowMode);

      if (!options?.skipHistory) {
        historyRef.current.push({
          step,
          flowMode,
          messages,
          turnTone,
          previousLine,
          formData,
        });
        setHistoryDepth(historyRef.current.length);
      }

      const lastActive = messages[msgIndex] || messages[messages.length - 1] || null;
      if (lastActive) setPreviousLine(lastActive);

      setStep(nextStep);
      setFormData(nextFormData);
      setIsThinking(true);
      setIsTypingDone(false);
      setIsAudioDone(false);

      const version = ++requestVersionRef.current;

      try {
        const body: ChatRequestBody = {
          step: nextStep,
          language: "en",
          formData: nextFormData,
          userInput,
          recentPixyResponses: recentResponsesRef.current.slice(-4),
        };
        const res = await fetch("/api/pixy/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error("Chat request failed");
        const data = await res.json();
        if (requestVersionRef.current !== version) return;

        const nextLines =
          Array.isArray(data.messages) && data.messages.length > 0
            ? data.messages
            : getOfflineFallback(nextStep, nextFormData, userInput);

        recentResponsesRef.current = [
          ...recentResponsesRef.current.slice(-3),
          nextLines.join(" "),
        ];

        prefetchLines(nextLines);

        if (nextStep === "complete") {
          playSfx("delight");
        }

        setTurnTone(typeof data.tone === "string" ? data.tone : "witty");
        setIsCheckinTurn(false);
        setMessages(nextLines);
        setMsgIndex(0);
        setIsThinking(false);
      } catch {
        if (requestVersionRef.current !== version) return;
        const fallbackLines = getOfflineFallback(nextStep, nextFormData, userInput);
        prefetchLines(fallbackLines);
        if (nextStep === "complete") {
          playSfx("delight");
        }
        setTurnTone("witty");
        setIsCheckinTurn(false);
        setMessages(fallbackLines);
        setMsgIndex(0);
        setIsThinking(false);
      }
    },
    [
      cancelPrefetches,
      clearValidationError,
      fireGesture,
      flowMode,
      formData,
      messages,
      msgIndex,
      playSfx,
      prefetchLines,
      previousLine,
      step,
      stopSpeech,
      turnTone,
      unlockAudio,
    ]
  );

  const handleBack = useCallback(() => {
    playSfx("click");
    cancelPrefetches();
    stopSpeech();
    clearValidationError();
    setHoveredPillNDC(null);
    setCheckinGazeActive(false);
    setIsCheckinTurn(false);
    setIsWildcardTurn(false);
    setWildcardRejectCount(0);
    setLastInputSource(null);
    hasSpokenCheckinForStepRef.current = false;
    isCheckinSpeakingRef.current = false;
    requestVersionRef.current += 1;

    const snap = historyRef.current.pop();
    if (!snap) return;
    setHistoryDepth(historyRef.current.length);
    setStep(snap.step);
    setFlowMode(snap.flowMode);
    setFormData(snap.formData);
    setTurnTone(snap.turnTone);
    setMessages(snap.messages);
    const lastIdx = Math.max(0, snap.messages.length - 1);
    setMsgIndex(lastIdx);
    setPreviousLine(
      lastIdx > 0 ? snap.messages[lastIdx - 1] : snap.previousLine
    );
    setStepControlsUnlocked(true);
    setIsThinking(false);
    fireGesture("invite_input");
  }, [cancelPrefetches, clearValidationError, fireGesture, playSfx, stopSpeech]);

  const submitLeadAndComplete = useCallback(
    async (email: string, phone: string) => {
      playSfx("click");
      const updated: FormData = { ...formData, email, phone };
      setSubmissionStatus("Syncing with Pixenox…");

      const compiledLines = [
        updated.company ? `Company: ${updated.company}` : null,
        updated.jobTitle ? `Role: ${updated.jobTitle}` : null,
        updated.budget ? `Budget: ${updated.budget}` : null,
        updated.launchTimeline ? `Timeline: ${updated.launchTimeline}` : null,
        updated.projectDescription
          ? `Brief: ${updated.projectDescription}`
          : "Brief: Direct studio inquiry via Pixy",
        updated.uploadedFile ? `Attachment: ${updated.uploadedFile.name}` : null,
      ].filter(Boolean);

      advanceToStep("complete", updated, email, {
        inputSource: "tablet",
      });

      try {
        const res = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: updated.name || "Visitor",
            email: updated.email,
            mobile: updated.phone || undefined,
            services_interested: updated.services ? [updated.services] : [],
            message: compiledLines.join("\n"),
          }),
        });
        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          setSubmissionStatus(errJson.error || "Saved locally — reach us at connect@pixenox.com");
        } else {
          setSubmissionStatus(null);
        }
      } catch {
        setSubmissionStatus("Offline — copy connect@pixenox.com below");
      }
    },
    [advanceToStep, formData, playSfx]
  );

  const handleSelectService = useCallback(
    async (service: string) => {
      if (CORE_PIXY_SERVICE_TITLES.has(service)) {
        playSfx("click");
        setIsWildcardTurn(false);
        const next = { ...formData, services: service };
        advanceToStep(formData.name.trim() ? "company" : "name", next, service, {
          inputSource: "tablet",
        });
        return;
      }

      // Wildcard chosen (other than the 3 core services): dramatically & flirtingly refuse!
      unlockAudio(false);
      cancelPrefetches();
      stopSpeech();
      registerUserAnswerActivity(false);
      playSfx("giggle");
      setHoveredPillNDC(null);
      setPlaybackHandle(null);
      setIsCheckinTurn(false);
      setCheckinGazeActive(false);
      hasSpokenCheckinForStepRef.current = false;
      isCheckinSpeakingRef.current = false;
      setWildcardRejectCount((c) => c + 1);
      setIsWildcardTurn(true);
      fireGesture("dramatic_reject");

      const lastActive = messages[msgIndex] || messages[messages.length - 1] || null;
      if (lastActive) setPreviousLine(lastActive);

      setIsThinking(true);
      setIsTypingDone(false);
      setIsAudioDone(false);

      const version = ++requestVersionRef.current;

      try {
        const body: ChatRequestBody = {
          step: "services",
          language: "en",
          formData,
          userInput: service,
          wildcardRejected: true,
          recentPixyResponses: recentResponsesRef.current.slice(-4),
        };
        const res = await fetch("/api/pixy/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error("Wildcard chat request failed");
        const data = await res.json();
        if (requestVersionRef.current !== version) return;

        const nextLines =
          Array.isArray(data.messages) && data.messages.length > 0
            ? data.messages
            : getWildcardRejectionLines(formData);

        recentResponsesRef.current = [
          ...recentResponsesRef.current.slice(-3),
          nextLines.join(" "),
        ];
        prefetchLines(nextLines);
        setTurnTone(typeof data.tone === "string" ? data.tone : "sassy");
        setMessages(nextLines);
        setMsgIndex(0);
        setIsThinking(false);
      } catch {
        if (requestVersionRef.current !== version) return;
        const fallbackLines = getWildcardRejectionLines(formData);
        recentResponsesRef.current = [
          ...recentResponsesRef.current.slice(-3),
          fallbackLines.join(" "),
        ];
        prefetchLines(fallbackLines);
        setTurnTone("sassy");
        setMessages(fallbackLines);
        setMsgIndex(0);
        setIsThinking(false);
      }
    },
    [
      advanceToStep,
      cancelPrefetches,
      fireGesture,
      formData,
      messages,
      msgIndex,
      playSfx,
      prefetchLines,
      registerUserAnswerActivity,
      stopSpeech,
      unlockAudio,
    ]
  );

  const validateNameInput = useCallback((val: string) => {
    if (!val) return "Don't play hard to get — tell Pixy your name first";
    if (val.length < 2) return "Give me at least 2 letters, mysterious stranger";
    return null;
  }, []);

  const handleNameSubmit = useCallback(
    (name: string) => {
      playSfx("click");
      const next = { ...formData, name };
      advanceToStep(
        flowMode === "hello"
          ? "project"
          : formData.services
            ? "company"
            : "services",
        next,
        name,
        {
          inputSource: "tablet",
        }
      );
    },
    [advanceToStep, flowMode, formData, playSfx]
  );

  const validateCompanyInput = useCallback((comp: string, role: string) => {
    if (!comp) {
      return { message: "Drop the company or venture name first", field: "first" as const };
    }
    if (!role) {
      return { message: "Tell Pixy what seat you're driving from too", field: "second" as const };
    }
    return null;
  }, []);

  const handleCompanySubmit = useCallback(
    (company: string, jobTitle: string) => {
      playSfx("click");
      const next = { ...formData, company, jobTitle };
      advanceToStep("budget", next, `${jobTitle} at ${company}`, {
        inputSource: "tablet",
      });
    },
    [advanceToStep, formData, playSfx]
  );

  const validateEmailInput = useCallback((email: string, phone: string) => {
    if (!email) {
      return {
        message: "Drop your email so we don't become missed connections",
        field: "first" as const,
      };
    }
    if (!EMAIL_REGEX.test(email)) {
      return {
        message: "Give Pixy a real email (e.g. name@domain.com)",
        field: "first" as const,
      };
    }
    if (phone && phone.replace(/[\s+()-]/g, "").length < 7) {
      return {
        message: "Those digits look a little short — check the number",
        field: "second" as const,
      };
    }
    return null;
  }, []);

  /**
   * True whenever "PIXY IS COMPUTING" is shown in DialogueStack —
   * covers BOTH initial Groq turn generation (`isThinking`) AND the 3–5s
   * line-to-line wait while Kokoro TTS prepares audio (`Boolean(activeLine) && !playbackHandle`)!
   */
  const isComputing =
    !checkinGazeActive &&
    (isThinking ||
      (Boolean(activeLine) &&
        !playbackHandle &&
        !(msgIndex > 0 && hasPreparedLine(activeLine))));

  /**
   * Show Pixy's Notes/Verify Tablet across the computing gap right after user input:
   * - Tablet input (name, services, company, email) -> Pixy checks it on the tablet ("check")
   * - Left-side conversation input (intro, budget, launch, project) -> Pixy jots it down on the tablet ("note")
   */
  const showNotesTablet =
    isComputing &&
    msgIndex === 0 &&
    lastInputSource !== null &&
    !isWildcardTurn &&
    !isCheckinTurn;

  const notesTabletMode: PixyNotesTabletMode =
    lastInputSource === "tablet" ? "check" : "note";

  const isActivelySpeaking =
    !isThinking &&
    Boolean(playbackHandle) &&
    (!isTypingDone || !isAudioDone);

  /** True whenever Pixy has finished speaking and it is the user's turn to answer */
  const isWaitingForUserInput =
    stepControlsUnlocked &&
    !isComputing &&
    !isActivelySpeaking &&
    !checkinGazeActive &&
    INTERACTIVE_WAIT_STEPS.has(step);

  const reactiveMood: PixyReactiveMood = useMemo(() => {
    if (errorMoodActive) return "error";
    if (isComputing) return "thinking";
    if (step === "complete") return "delighted";
    if (isActivelySpeaking) return "speaking";
    if (inputFocused || isWaitingForUserInput) return "listening";
    if (step === "budget" && !checkinGazeActive) return "budget";
    return "idle";
  }, [
    checkinGazeActive,
    errorMoodActive,
    inputFocused,
    isActivelySpeaking,
    isComputing,
    isWaitingForUserInput,
    step,
  ]);

  const activeEmotion: PixyEmotion = useMemo(() => {
    if (errorMoodActive) return "oops";
    if (checkinGazeActive) return "curious";
    if (isComputing) {
      if (showNotesTablet) return "curious";
      return step === "budget" || step === "launch" ? "sassy" : "curious";
    }
    if (step === "budget" && !isActivelySpeaking) return "sassy";
    if (inputFocused && step === "project") return "curious";
    if (inputFocused && step === "email") return "welcoming";
    return sentenceEmotion;
  }, [
    checkinGazeActive,
    errorMoodActive,
    inputFocused,
    isActivelySpeaking,
    isComputing,
    sentenceEmotion,
    showNotesTablet,
    step,
  ]);

  /**
   * Context-matched computing action whenever "PIXY IS COMPUTING" is visible
   * (both on initial step fetch AND during every 3–5s line-to-line TTS pause!).
   */
  const computingStyle: PixyComputingStyle = useMemo(() => {
    if (showNotesTablet) {
      return notesTabletMode === "check" ? "tablet_check" : "tablet_note";
    }
    if (step === "complete" || step === "careers_redirect") {
      return msgIndex === 0 ? "uplink_encrypt" : "temple_eureka";
    }
    if (step === "budget" || step === "launch") {
      return msgIndex === 0 ? "budget_abacus" : "chin_ponder";
    }
    if (step === "company" || step === "explore" || step === "culture") {
      return msgIndex === 0 ? "architect_draft" : "chin_ponder";
    }
    if (step === "services") {
      return msgIndex === 0 ? "chin_ponder" : "architect_draft";
    }
    if (step === "project" || step === "email") {
      return msgIndex === 0 ? "chin_ponder" : "temple_eureka";
    }
    if (step === "intro") {
      if (isThinking || msgIndex === 0) return "holo_wrist_scan";
      return msgIndex % 2 === 1 ? "chin_ponder" : "temple_eureka";
    }
    // "name" and general turns: finger-on-chin thinking first, then temple eureka / wrist scan on follow-up lines
    if (msgIndex === 0) return "chin_ponder";
    return msgIndex % 2 === 1 ? "temple_eureka" : "holo_wrist_scan";
  }, [isThinking, msgIndex, notesTabletMode, showNotesTablet, step]);

  /**
   * Exact Turn-Based Orientation Contract:
   * 1. 10-Second Inactivity Check-In -> "user_checkin" (turns squarely to user)
   * 2. Pixy Computing or Talking -> "camera" (faces straight towards user)
   * 3. User's Turn to Give Input -> "input" (turns torso, head & eyes towards input/options!)
   */
  const gazeMode: PixyGazeMode = useMemo(() => {
    if (checkinGazeActive) return "user_checkin";
    if (isComputing || isActivelySpeaking) return "camera";
    if (inputFocused || isWaitingForUserInput) return "input";
    return "cursor";
  }, [checkinGazeActive, inputFocused, isActivelySpeaking, isComputing, isWaitingForUserInput]);

  const progressRatio = useMemo(() => {
    if (step === "complete") return 1;
    if (flowMode === "hello") {
      const helloSeq: StepId[] = ["intro", "name", "project", "email", "complete"];
      const idx = helloSeq.indexOf(step);
      return idx === -1 ? 0.12 : (idx + 1) / helloSeq.length;
    }
    const idx = MAIN_SEQUENCE.indexOf(step);
    if (idx === -1) return 0.12;
    return (idx + 1) / MAIN_SEQUENCE.length;
  }, [flowMode, step]);

  const spotlightMoodAttr =
    reactiveMood === "error"
      ? "error"
      : reactiveMood === "thinking"
        ? "thinking"
        : reactiveMood === "delighted"
          ? "delighted"
          : reactiveMood === "budget"
            ? "budget"
            : "default";

  const isServicesQuestionPhase =
    step === "services" &&
    !showNotesTablet &&
    (isWildcardTurn ||
      (!isThinking &&
        (isSequenceReadyForControls ||
          (messages.length > 0 && msgIndex >= messages.length - 1))));

  const isNameQuestionPhase =
    step === "name" &&
    !showNotesTablet &&
    !isThinking &&
    (isSequenceReadyForControls ||
      (messages.length > 0 && msgIndex >= messages.length - 1));

  const isCompanyQuestionPhase =
    step === "company" &&
    !showNotesTablet &&
    !isThinking &&
    (isSequenceReadyForControls ||
      (messages.length > 0 && msgIndex >= messages.length - 1));

  const isEmailQuestionPhase =
    step === "email" &&
    !showNotesTablet &&
    !isThinking &&
    (isSequenceReadyForControls ||
      (messages.length > 0 && msgIndex >= messages.length - 1));

  return (
    <section
      ref={stageRootRef}
      data-mood={spotlightMoodAttr}
      style={{ "--pixy-energy": "0" } as React.CSSProperties}
      className="pixy-studio-root fixed inset-0 z-[15] h-dvh w-screen overflow-hidden text-white"
    >
      {/* Layer 0: Architectural Mist-Lavender & Smoked-Slate Studio Room */}
      <div className="pixy-studio-backdrop pointer-events-none absolute inset-0 z-0" />
      <div className="pixy-studio-portal pointer-events-none absolute inset-0 z-[1]" />
      <div className="pixy-studio-spotlight pointer-events-none absolute inset-0 z-[1]" />
      <div className="pixy-studio-floor pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-[26vh]" />

      {/* Layer 1: Autonomous & Contextual 3D Pixy Bot */}
      <PixyStudioStage
        mood={reactiveMood}
        emotion={activeEmotion}
        gazeMode={gazeMode}
        speechStyle={speechStyle}
        speechTurnId={speechTurnId}
        computingStyle={computingStyle}
        showNotesTablet={showNotesTablet}
        notesTabletMode={notesTabletMode}
        showServicesTablet={isServicesQuestionPhase}
        servicesInteractive={step === "services" && (isSequenceReadyForControls || isWildcardTurn)}
        servicesDisabled={isThinking}
        wildcardRejectCount={wildcardRejectCount}
        onSelectService={handleSelectService}
        onServiceHoverSfx={() => playSfx("hover")}
        showNameTablet={isNameQuestionPhase}
        nameTabletInteractive={step === "name" && isSequenceReadyForControls}
        nameInitialValue={formData.name}
        nameErrorMessage={validationError}
        validateName={validateNameInput}
        onNameFocusChange={handleInputFocusChange}
        onNameTypingPulse={handleUserKeystroke}
        onNameValidationError={triggerValidationError}
        onNameClearError={clearValidationError}
        onNameHoverSfx={() => playSfx("hover")}
        onNameSubmit={handleNameSubmit}
        showCompanyTablet={isCompanyQuestionPhase}
        companyTabletInteractive={step === "company" && isSequenceReadyForControls}
        companyInitialValue={formData.company}
        roleInitialValue={formData.jobTitle}
        companyErrorMessage={validationError}
        validateCompany={validateCompanyInput}
        onCompanyFocusChange={handleInputFocusChange}
        onCompanyTypingPulse={handleUserKeystroke}
        onCompanyValidationError={triggerValidationError}
        onCompanyClearError={clearValidationError}
        onCompanyHoverSfx={() => playSfx("hover")}
        onCompanySubmit={handleCompanySubmit}
        showEmailTablet={isEmailQuestionPhase}
        emailTabletInteractive={step === "email" && isSequenceReadyForControls}
        emailInitialValue={formData.email}
        phoneInitialValue={formData.phone}
        emailErrorMessage={validationError}
        validateEmail={validateEmailInput}
        onEmailFocusChange={handleInputFocusChange}
        onEmailTypingPulse={handleUserKeystroke}
        onEmailValidationError={triggerValidationError}
        onEmailClearError={clearValidationError}
        onEmailHoverSfx={() => playSfx("hover")}
        onEmailSubmit={submitLeadAndComplete}
        inputTargetNDC={inputTargetNDC}
        hoveredPillNDC={hoveredPillNDC}
        errorBurstId={errorBurstId}
        gestureEvent={gestureEvent}
        typingNodId={typingNodId}
        visemeRef={visemeRef}
        onTouchZone={handlePixyTouchZone}
      />

      {/* Layer 2: Left-Anchored Two-Slot Editorial Dialogue & Minimal Controls */}
      <div className="pointer-events-none relative z-10 flex h-full w-full flex-col justify-end lg:justify-center px-6 pb-24 pt-24 sm:px-12 md:px-16 lg:px-[56px] lg:pb-14">
        <div className="w-full max-w-[600px] lg:max-w-[545px] xl:max-w-[600px]">
          <DialogueStack
            previousLine={previousLine}
            activeLine={activeLine}
            lineKey={`${step}-${msgIndex}-${activeLine}`}
            isThinking={isThinking}
            playbackHandle={playbackHandle}
            onCharacterTyped={pulseSyllable}
            onTypingComplete={() => setIsTypingDone(true)}
          />

          <div className="pointer-events-auto mt-7 sm:mt-8 min-h-[96px]">
            <AnimatePresence mode="wait">
              {isSequenceReadyForControls && (
                <motion.div
                  key={`${step}-${flowMode}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                >
                  {step === "intro" && (
                    <StudioOptionPills
                      options={STUDIO_INTRO_OPTIONS}
                      showCopyEmailPill
                      onHoverSfx={() => playSfx("hover")}
                      onPillHoverNDC={setHoveredPillNDC}
                      onCopyEmailSfx={() => {
                        playSfx("copy");
                        fireGesture("affirm_lock");
                      }}
                      onSelect={(choice) => {
                        playSfx("click");
                        if (choice === "Start a project") {
                          advanceToStep("name", formData, choice, {
                            nextFlowMode: "project",
                          });
                        } else if (choice === "Explore services") {
                          advanceToStep("services", formData, choice, {
                            nextFlowMode: "project",
                          });
                        } else if (choice === "Send a brief hello") {
                          advanceToStep("name", formData, choice, {
                            nextFlowMode: "hello",
                          });
                        } else if (choice === "Come work here") {
                          advanceToStep("careers_redirect", formData, choice);
                        } else if (choice === "See how we operate") {
                          advanceToStep("explore", formData, choice);
                        }
                      }}
                    />
                  )}

                  {step === "name" && (
                    <div className="flex flex-wrap items-center gap-2.5 text-xs tracking-wide text-white/65">
                      <span className="inline-flex items-center gap-2 rounded-full border border-purple-300/30 bg-white/[0.06] px-3.5 py-2 backdrop-blur-md">
                        <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 animate-pulse" />
                        <span>Type your name directly on Pixy&apos;s tablet</span>
                      </span>
                    </div>
                  )}

                  {step === "services" && (
                    <div className="flex flex-wrap items-center gap-2.5 text-xs tracking-wide text-white/65">
                      <span className="inline-flex items-center gap-2 rounded-full border border-purple-300/30 bg-white/[0.06] px-3.5 py-2 backdrop-blur-md">
                        <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 animate-pulse" />
                        <span>Pick an arena directly on Pixy&apos;s tablet</span>
                      </span>
                      <span className="sr-only">
                        {SERVICE_OPTIONS.map((service) => (
                          <button
                            key={service}
                            type="button"
                            onClick={() => handleSelectService(service)}
                          >
                            {service}
                          </button>
                        ))}
                      </span>
                    </div>
                  )}

                  {step === "company" && (
                    <div className="flex flex-wrap items-center gap-2.5 text-xs tracking-wide text-white/65">
                      <span className="inline-flex items-center gap-2 rounded-full border border-purple-300/30 bg-white/[0.06] px-3.5 py-2 backdrop-blur-md">
                        <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 animate-pulse" />
                        <span>Enter your company &amp; role directly on Pixy&apos;s tablet</span>
                      </span>
                    </div>
                  )}

                  {step === "budget" && (
                    <StudioOptionPills
                      options={BUDGET_OPTIONS}
                      onHoverSfx={() => playSfx("hover")}
                      onPillHoverNDC={setHoveredPillNDC}
                      onSelect={(budget) => {
                        playSfx("click");
                        const next = { ...formData, budget };
                        advanceToStep("launch", next, budget);
                      }}
                    />
                  )}

                  {step === "launch" && (
                    <StudioOptionPills
                      options={LAUNCH_OPTIONS}
                      onHoverSfx={() => playSfx("hover")}
                      onPillHoverNDC={setHoveredPillNDC}
                      onSelect={(launchTimeline) => {
                        playSfx("click");
                        const next = { ...formData, launchTimeline };
                        advanceToStep("project", next, launchTimeline);
                      }}
                    />
                  )}

                  {step === "project" && (
                    <MinimalProjectInput
                      placeholder="What are we building together? Drop the raw version or attach a brief…"
                      initialValue={formData.projectDescription}
                      initialFile={formData.uploadedFile}
                      errorMessage={validationError}
                      onFocusChange={handleInputFocusChange}
                      onTypingPulse={handleUserKeystroke}
                      onValidationError={triggerValidationError}
                      onClearError={clearValidationError}
                      onHoverSfx={() => playSfx("hover")}
                      onSubmit={(projectDescription, uploadedFile) => {
                        playSfx("click");
                        const next = { ...formData, projectDescription, uploadedFile };
                        advanceToStep(
                          "email",
                          next,
                          projectDescription || `Attached: ${uploadedFile?.name ?? "brief"}`
                        );
                      }}
                    />
                  )}

                  {step === "email" && (
                    <div className="flex flex-wrap items-center gap-2.5 text-xs tracking-wide text-white/65">
                      <span className="inline-flex items-center gap-2 rounded-full border border-purple-300/30 bg-white/[0.06] px-3.5 py-2 backdrop-blur-md">
                        <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 animate-pulse" />
                        <span>Enter your email &amp; phone directly on Pixy&apos;s tablet</span>
                      </span>
                    </div>
                  )}

                  {(step === "complete" || step === "culture") && (
                    <div className="space-y-3">
                      <StudioOptionPills
                        options={STUDIO_COMPLETE_OPTIONS}
                        showCopyEmailPill
                        onHoverSfx={() => playSfx("hover")}
                        onPillHoverNDC={setHoveredPillNDC}
                        onCopyEmailSfx={() => {
                          playSfx("copy");
                          fireGesture("affirm_lock");
                        }}
                        onSelect={(choice) => {
                          playSfx("click");
                          if (choice === "Explore Pixenox") {
                            router.push("/");
                          } else if (choice === "Pixenox Culture") {
                            advanceToStep("culture", formData, choice);
                          } else {
                            historyRef.current = [];
                            setHistoryDepth(0);
                            setFormData(EMPTY_FORM_DATA);
                            setSubmissionStatus(null);
                            advanceToStep("intro", EMPTY_FORM_DATA, undefined, {
                              skipHistory: true,
                              nextFlowMode: "project",
                              replayShowup: true,
                            });
                          }
                        }}
                      />
                      {submissionStatus && (
                        <p className="text-xs text-white/60">{submissionStatus}</p>
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Layer 3: Clean Minimal Studio Perimeter Chrome ONLY */}
      <CircularBackButton
        visible={historyDepth > 0 && step !== "careers_redirect"}
        onClick={handleBack}
        onHoverSfx={() => playSfx("hover")}
      />

      <VerticalSoundToggle
        enabled={soundEnabled}
        audioUnlocked={audioUnlocked}
        onToggle={toggleSound}
        onUnlock={() => unlockAudio(true)}
      />

      <BottomLinearProgress progress={progressRatio} />
    </section>
  );
}
