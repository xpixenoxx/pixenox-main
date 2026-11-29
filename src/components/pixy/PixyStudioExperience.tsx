"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BUDGET_OPTIONS,
  LAUNCH_OPTIONS,
  MAIN_SEQUENCE,
  SERVICE_OPTIONS,
} from "@/lib/pixy/conversation";
import { getOfflineFallback } from "@/lib/pixy/fallback";
import {
  ChatRequestBody,
  EMPTY_FORM_DATA,
  FormData,
  StepId,
} from "@/lib/pixy/types";
import type {
  PixyBotOpticState,
  PixyGazeMode,
  PixyReactiveMood,
} from "./scene/springMath";
import type { PixyBotModuleZone } from "./scene/PixyStudioStage";
import { SpeechPlaybackHandle, usePixyAudio } from "./audio/usePixyAudio";
import { DialogueStack } from "./ui/DialogueStack";
import {
  InputFocusNDC,
  MinimalDualInput,
  MinimalProjectInput,
  MinimalSingleInput,
} from "./ui/MinimalInput";
import {
  BotActionCommandDock,
  BottomLinearProgress,
  CircularBackButton,
  PixyBotAction,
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
  "Come work here",
  "Send a brief hello",
  "See how we operate",
];

const STUDIO_COMPLETE_OPTIONS = [
  "Explore Pixenox",
  "Pixenox Culture",
  "Start again",
];

/**
 * Conversational telemetry cue detectors mapping Groq `tone` + `step` + spoken phrasing
 * to Pixy's professional AI-bot optic state and 12 Blender-authored skeletal actions!
 */
const PROTOCOL_GREET_RE =
  /\b(hey|hello|welcome|systems online|connection established|signal locked|glad|nice to meet|pleasure to meet|standing by|pixy online|hi there)\b/i;
const ARCHITECTURE_CUE_RE =
  /\b(architecture|platform|multi-agent|infrastructure|engenox|geo|aeo|system|autonomous|production-grade|operating system|pipeline)\b/i;
const DIRECTIVE_CUE_RE =
  /\b(budget|investment|scope|calibrate|timeline|trajectory|launch|direct|skip the formalities|zero small talk)\b/i;
const UPLINK_CUE_RE =
  /\b(locked in|routed to|transmitted|safely locked|we're in|routing you|reach out shortly|follow up)\b/i;
const SCAN_CUE_RE =
  /\b(curious|telemetry|radar|scanning|listening|what's the big|what are we building|what are we engineering|breakdown|challenge)\b/i;

function resolveSentencePerformance(
  step: StepId,
  sentenceIndex: number,
  totalSentences: number,
  sentenceText: string,
  turnTone: string
): { optic: PixyBotOpticState; action: PixyBotAction | null } {
  const isFirst = sentenceIndex === 0;
  const isLast = sentenceIndex === totalSentences - 1;

  // 1) INTRO: Executive Protocol Salute on opening -> Optic Gimbal Lock on invite!
  if (step === "intro") {
    if (isFirst) {
      return { optic: "online", action: "salute_greet" };
    }
    if (isLast) {
      return { optic: "presenting", action: "optic_recalibrate" };
    }
    return { optic: "online", action: null };
  }

  // 2) COMPLETE & CAREERS_REDIRECT: Encrypted Uplink Transmit -> Servo System Pulse!
  if (step === "complete" || step === "careers_redirect") {
    if (sentenceIndex === 0) {
      return { optic: "confirmed", action: "uplink_transmit" };
    }
    if (sentenceIndex === 1) {
      return { optic: "presenting", action: "system_pulse" };
    }
    return { optic: "online", action: "affirm_lock" };
  }

  // 3) EXPLORE & CULTURE: Multi-Agent Core Synthesis -> Architecture Blueprint Frame -> Directive Callout!
  if (step === "explore" || step === "culture") {
    if (sentenceIndex === 0) {
      return { optic: "computing", action: "architecture_map" };
    }
    if (sentenceIndex === 1) {
      return { optic: "presenting", action: "data_compute" };
    }
    if (isLast) {
      return { optic: "directive", action: "directive_point" };
    }
    return { optic: "computing", action: null };
  }

  // 4) BUDGET & LAUNCH: Composed Executive Scope & Trajectory Directive!
  if (step === "budget" || step === "launch") {
    return {
      optic: "directive",
      action: isFirst ? "directive_point" : null,
    };
  }

  // 5) Sentence-level technical keyword cues
  if (UPLINK_CUE_RE.test(sentenceText)) {
    return {
      optic: "confirmed",
      action: isFirst ? "uplink_transmit" : "affirm_lock",
    };
  }
  if (ARCHITECTURE_CUE_RE.test(sentenceText)) {
    return {
      optic: "computing",
      action: isFirst ? "architecture_map" : "data_compute",
    };
  }
  if (DIRECTIVE_CUE_RE.test(sentenceText)) {
    return {
      optic: "directive",
      action: isFirst ? "directive_point" : null,
    };
  }
  if (PROTOCOL_GREET_RE.test(sentenceText)) {
    return {
      optic: "online",
      action: isFirst ? "salute_greet" : null,
    };
  }
  if (SCAN_CUE_RE.test(sentenceText) && isLast) {
    return {
      optic: "scanning",
      action: "radar_scan",
    };
  }

  // 6) Groq tone & step fallbacks
  if (turnTone === "celebratory") {
    return { optic: "confirmed", action: isFirst ? "uplink_transmit" : "affirm_lock" };
  }
  if (turnTone === "analytical") {
    return { optic: "computing", action: isFirst ? "data_compute" : null };
  }
  if (turnTone === "directive" || turnTone === "witty") {
    return { optic: "directive", action: isFirst ? "directive_point" : null };
  }
  if (turnTone === "curious" || step === "project") {
    return { optic: "scanning", action: isFirst ? "radar_scan" : null };
  }
  if (step === "services") {
    return { optic: "presenting", action: isFirst ? "architecture_map" : null };
  }
  if (step === "email") {
    return { optic: "online", action: isFirst ? "affirm_lock" : null };
  }
  return { optic: "online", action: null };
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
    stopSpeech,
  } = usePixyAudio({ defaultEnabled: true, stageElementRef: stageRootRef });

  const [step, setStep] = useState<StepId>("intro");
  const [flowMode, setFlowMode] = useState<"project" | "hello">("project");
  const [formData, setFormData] = useState<FormData>(EMPTY_FORM_DATA);

  const [messages, setMessages] = useState<string[]>([]);
  const [turnTone, setTurnTone] = useState<string>("welcoming");
  const [sentenceOptic, setSentenceOptic] = useState<PixyBotOpticState>("online");
  const [msgIndex, setMsgIndex] = useState(0);
  const [previousLine, setPreviousLine] = useState<string | null>(null);
  const [playbackHandle, setPlaybackHandle] = useState<SpeechPlaybackHandle | null>(null);
  const [isTypingDone, setIsTypingDone] = useState(false);
  const [isAudioDone, setIsAudioDone] = useState(false);
  const [isThinking, setIsThinking] = useState(true);

  const [inputFocused, setInputFocused] = useState(false);
  const [inputTargetNDC, setInputTargetNDC] = useState<InputFocusNDC | null>(null);
  const [hoveredPillNDC, setHoveredPillNDC] = useState<{ x: number; y: number } | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [errorBurstId, setErrorBurstId] = useState(0);
  const [gestureEvent, setGestureEvent] = useState<{
    id: number;
    kind: PixyBotAction;
  } | null>(null);
  const [activeBotAction, setActiveBotAction] = useState<PixyBotAction | null>(null);
  const [telemetryOverride, setTelemetryOverride] = useState<string | null>(null);
  const [typingNodId, setTypingNodId] = useState(0);
  const [errorMoodActive, setErrorMoodActive] = useState(false);
  const [submissionStatus, setSubmissionStatus] = useState<string | null>(null);

  const historyRef = useRef<HistorySnapshot[]>([]);
  const [historyDepth, setHistoryDepth] = useState(0);
  const requestVersionRef = useRef(0);
  const recentResponsesRef = useRef<string[]>([]);
  const errorMoodTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const telemetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const keystrokeCountRef = useRef(0);
  const moduleCycleRef = useRef({ optic: 0, core: 0, servo: 0 });

  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      if (telemetryTimerRef.current) clearTimeout(telemetryTimerRef.current);
      if (errorMoodTimerRef.current) clearTimeout(errorMoodTimerRef.current);
    };
  }, []);

  const flashTelemetry = useCallback((text: string, durationMs = 2400) => {
    setTelemetryOverride(text);
    if (telemetryTimerRef.current) clearTimeout(telemetryTimerRef.current);
    telemetryTimerRef.current = setTimeout(() => {
      setTelemetryOverride(null);
    }, durationMs);
  }, []);

  const fireBotAction = useCallback((kind: PixyBotAction) => {
    setGestureEvent((prev) => ({ id: (prev?.id ?? 0) + 1, kind }));
  }, []);

  /**
   * Direct 3D Hardware Module Clicks on Pixy (Optic Array, Core Reactor, Servo Chassis)
   */
  const handlePixyModuleInteract = useCallback(
    (zone: PixyBotModuleZone) => {
      unlockAudio(false);
      if (zone === "optic_array") {
        moduleCycleRef.current.optic += 1;
        const useScan = moduleCycleRef.current.optic % 2 === 1;
        playSfx("scan");
        fireBotAction(useScan ? "radar_scan" : "optic_recalibrate");
        flashTelemetry(
          useScan
            ? "OPTIC ARRAY // RADAR TELEMETRY SWEEP"
            : "GIMBAL // PRECISION OPTIC LOCK"
        );
      } else if (zone === "core_reactor") {
        moduleCycleRef.current.core += 1;
        const useCompute = moduleCycleRef.current.core % 2 === 1;
        playSfx("compute");
        fireBotAction(useCompute ? "data_compute" : "architecture_map");
        flashTelemetry(
          useCompute
            ? "CORE ENGINE // MULTI-AGENT SYNTHESIS"
            : "HOLO DECK // ARCHITECTURE PROJECTION"
        );
      } else if (zone === "servo_chassis") {
        moduleCycleRef.current.servo += 1;
        const usePulse = moduleCycleRef.current.servo % 2 === 1;
        playSfx("servo");
        fireBotAction(usePulse ? "system_pulse" : "salute_greet");
        flashTelemetry(
          usePulse
            ? "ACTUATORS // ALL SERVOS NOMINAL"
            : "PROTOCOL // EXECUTIVE HANDSHAKE"
        );
      }
    },
    [fireBotAction, flashTelemetry, playSfx, unlockAudio]
  );

  /**
   * Interactive Command Dock Trigger (8 on-demand professional bot actions!)
   */
  const handleDockCommand = useCallback(
    (action: PixyBotAction, telemetry: string) => {
      unlockAudio(false);
      if (action === "radar_scan" || action === "optic_recalibrate") {
        playSfx("scan");
      } else if (action === "data_compute" || action === "architecture_map") {
        playSfx("compute");
      } else if (action === "uplink_transmit") {
        playSfx("uplink");
      } else {
        playSfx("servo");
      }
      fireBotAction(action);
      flashTelemetry(telemetry);
    },
    [fireBotAction, flashTelemetry, playSfx, unlockAudio]
  );

  const handleUserKeystroke = useCallback(() => {
    keystrokeCountRef.current += 1;
    if (keystrokeCountRef.current % 9 === 0) {
      setTypingNodId((n) => n + 1);
    }
  }, []);

  const activeLine = messages[msgIndex] ?? "";
  const isSequenceReadyForControls =
    !isThinking &&
    messages.length > 0 &&
    msgIndex === messages.length - 1 &&
    isTypingDone &&
    isAudioDone;

  const triggerValidationError = useCallback(
    (msg: string) => {
      setValidationError(msg);
      setErrorBurstId((n) => n + 1);
      setErrorMoodActive(true);
      playSfx("error");
      flashTelemetry("GUARDRAIL // INPUT VALIDATION REQUIRED", 2000);
      if (errorMoodTimerRef.current) clearTimeout(errorMoodTimerRef.current);
      errorMoodTimerRef.current = setTimeout(() => {
        setErrorMoodActive(false);
      }, 980);
    },
    [flashTelemetry, playSfx]
  );

  const clearValidationError = useCallback(() => {
    setValidationError(null);
  }, []);

  const handleInputFocusChange = useCallback(
    (focused: boolean, ndc: InputFocusNDC | null) => {
      setInputFocused(focused);
      setInputTargetNDC(ndc);
    },
    []
  );

  // Fetch initial dynamic AI-bot greeting from Groq ONCE cleanly
  useEffect(() => {
    let cancelled = false;
    const version = ++requestVersionRef.current;
    const fallbackIntro = [
      "Systems online — I'm Pixy, Pixenox's autonomous studio bot.",
      "Tell me what ambitious system we're engineering today.",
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
        setTurnTone(typeof data.tone === "string" ? data.tone : "welcoming");
        setPreviousLine(null);
        setMessages(introLines);
        setMsgIndex(0);
        setIsThinking(false);
      } catch {
        if (cancelled || requestVersionRef.current !== version) return;
        setTurnTone("welcoming");
        setPreviousLine(null);
        setMessages(fallbackIntro);
        setMsgIndex(0);
        setIsThinking(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Prepare & start Kokoro speech AND drive Pixy's contextual bot optics + skeletal action!
  useEffect(() => {
    if (isThinking || !activeLine) {
      setPlaybackHandle(null);
      return;
    }

    let cancelled = false;
    setPlaybackHandle(null);
    setIsTypingDone(false);
    setIsAudioDone(false);

    const perf = resolveSentencePerformance(
      step,
      msgIndex,
      messages.length,
      activeLine,
      turnTone
    );
    setSentenceOptic(perf.optic);

    speakLine(activeLine).then((handle) => {
      if (cancelled) return;
      setPlaybackHandle(handle);

      if (perf.action) {
        if (perf.action === "uplink_transmit") playSfx("uplink");
        else if (perf.action === "radar_scan") playSfx("scan");
        else if (perf.action === "data_compute" || perf.action === "architecture_map")
          playSfx("compute");
        fireBotAction(perf.action);
      }

      if (msgIndex + 1 < messages.length) {
        prefetchLine(messages[msgIndex + 1]);
      }

      handle.done.then(() => {
        if (!cancelled) {
          setIsAudioDone(true);
        }
      });
    });

    return () => {
      cancelled = true;
    };
  }, [
    activeLine,
    msgIndex,
    messages,
    isThinking,
    step,
    turnTone,
    speakLine,
    prefetchLine,
    fireBotAction,
    playSfx,
  ]);

  // Promote completed active sentence into blurred upper slot & advance to next sentence!
  useEffect(() => {
    if (isThinking || !activeLine) return;
    if (!isTypingDone || !isAudioDone) return;

    if (msgIndex < messages.length - 1) {
      const promoteTimer = setTimeout(() => {
        setPreviousLine(messages[msgIndex]);
        setMsgIndex((prev) => prev + 1);
      }, 220);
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
      options?: { skipHistory?: boolean; nextFlowMode?: "project" | "hello" }
    ) => {
      unlockAudio(false);
      stopSpeech();
      clearValidationError();
      setHoveredPillNDC(null);
      setInputFocused(false);
      setInputTargetNDC(null);
      setPlaybackHandle(null);
      fireBotAction("affirm_lock");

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

        prefetchLine(nextLines[0]);

        if (nextStep === "complete") {
          playSfx("uplink");
        }

        setTurnTone(typeof data.tone === "string" ? data.tone : "analytical");
        setMessages(nextLines);
        setMsgIndex(0);
        setIsThinking(false);
      } catch {
        if (requestVersionRef.current !== version) return;
        const fallbackLines = getOfflineFallback(nextStep, nextFormData, userInput);
        prefetchLine(fallbackLines[0]);
        if (nextStep === "complete") {
          playSfx("uplink");
        }
        setTurnTone("analytical");
        setMessages(fallbackLines);
        setMsgIndex(0);
        setIsThinking(false);
      }
    },
    [
      clearValidationError,
      fireBotAction,
      flowMode,
      formData,
      messages,
      msgIndex,
      playSfx,
      prefetchLine,
      previousLine,
      step,
      stopSpeech,
      turnTone,
      unlockAudio,
    ]
  );

  const handleBack = useCallback(() => {
    playSfx("servo");
    stopSpeech();
    clearValidationError();
    setHoveredPillNDC(null);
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
    setIsThinking(false);
    fireBotAction("optic_recalibrate");
  }, [clearValidationError, fireBotAction, playSfx, stopSpeech]);

  const submitLeadAndComplete = useCallback(
    async (email: string, phone: string) => {
      playSfx("uplink");
      const updated: FormData = { ...formData, email, phone };
      setSubmissionStatus("Encrypting & routing brief to Pixenox…");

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

      advanceToStep("complete", updated, email);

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
          setSubmissionStatus(errJson.error || "Saved locally — reach us at hello@pixenox.com");
        } else {
          setSubmissionStatus(null);
        }
      } catch {
        setSubmissionStatus("Offline — copy hello@pixenox.com below");
      }
    },
    [advanceToStep, formData, playSfx]
  );

  const isActivelySpeaking =
    !isThinking &&
    Boolean(playbackHandle) &&
    (!isTypingDone || !isAudioDone);

  const reactiveMood: PixyReactiveMood = useMemo(() => {
    if (errorMoodActive) return "error";
    if (isThinking) return "thinking";
    if (step === "complete") return "complete";
    if (step === "budget" || step === "launch") return "scope";
    if (isActivelySpeaking) return "speaking";
    if (inputFocused) return "listening";
    return "idle";
  }, [errorMoodActive, inputFocused, isActivelySpeaking, isThinking, step]);

  const activeOpticState: PixyBotOpticState = useMemo(() => {
    if (errorMoodActive) return "alert";
    if (isThinking) return "scanning";
    if ((step === "budget" || step === "launch") && !isActivelySpeaking) return "directive";
    if (inputFocused && step === "project") return "scanning";
    if (inputFocused) return "standby";
    return sentenceOptic;
  }, [errorMoodActive, inputFocused, isActivelySpeaking, isThinking, sentenceOptic, step]);

  const gazeMode: PixyGazeMode = useMemo(() => {
    if (isActivelySpeaking) return "camera";
    if (inputFocused) return "input";
    return "cursor";
  }, [inputFocused, isActivelySpeaking]);

  const liveStatusLabel = useMemo(() => {
    if (telemetryOverride) return telemetryOverride;
    if (errorMoodActive) return "GUARDRAIL // INPUT CHECK";
    if (isThinking) return "PIXY // RADAR TELEMETRY SCAN";
    if (isActivelySpeaking) return "PIXY // VOICE ARTICULATION";
    if (hoveredPillNDC) return "PIXY // HOLO OPTION LOCK";
    if (inputFocused) return "PIXY // ACTIVE ACOUSTIC INTAKE";
    if (step === "complete") return "PIXY // UPLINK CONFIRMED";
    return "PIXY // AUTONOMOUS STANDBY";
  }, [
    errorMoodActive,
    hoveredPillNDC,
    inputFocused,
    isActivelySpeaking,
    isThinking,
    step,
    telemetryOverride,
  ]);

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
        : reactiveMood === "complete"
          ? "complete"
          : reactiveMood === "scope"
            ? "scope"
            : "default";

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

      {/* Layer 1: GPU-Optimized 3D Pixy Bot Rig with 15 Blender Skeletal Actions & Hardware Sensor Modules */}
      <PixyStudioStage
        mood={reactiveMood}
        emotion={activeOpticState}
        gazeMode={gazeMode}
        inputTargetNDC={inputTargetNDC}
        hoveredPillNDC={hoveredPillNDC}
        errorBurstId={errorBurstId}
        gestureEvent={gestureEvent}
        typingNodId={typingNodId}
        visemeRef={visemeRef}
        onModuleInteract={handlePixyModuleInteract}
        onActiveActionChange={setActiveBotAction}
      />

      {/* Layer 2: Left-Anchored Two-Slot Editorial Dialogue & Minimal Controls */}
      <div className="pointer-events-none relative z-10 flex h-full w-full flex-col justify-end lg:justify-center px-6 pb-28 pt-24 sm:px-12 md:px-16 lg:px-[56px] lg:pb-16">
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
                        fireBotAction("affirm_lock");
                        flashTelemetry("CLIPBOARD // HELLO@PIXENOX.COM COPIED");
                      }}
                      onSelect={(choice) => {
                        playSfx("click");
                        if (choice === "Start a project") {
                          advanceToStep("name", formData, choice, {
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
                    <MinimalSingleInput
                      placeholder="Your first name or full name…"
                      initialValue={formData.name}
                      errorMessage={validationError}
                      onFocusChange={handleInputFocusChange}
                      onTypingPulse={handleUserKeystroke}
                      onValidationError={triggerValidationError}
                      onClearError={clearValidationError}
                      onHoverSfx={() => playSfx("hover")}
                      validate={(val) => {
                        if (!val) return "Enter your name to initialize session";
                        if (val.length < 2) return "At least 2 characters required";
                        return null;
                      }}
                      onSubmit={(name) => {
                        playSfx("click");
                        const next = { ...formData, name };
                        advanceToStep(
                          flowMode === "hello" ? "project" : "services",
                          next,
                          name
                        );
                      }}
                    />
                  )}

                  {step === "services" && (
                    <StudioOptionPills
                      options={SERVICE_OPTIONS}
                      onHoverSfx={() => playSfx("hover")}
                      onPillHoverNDC={setHoveredPillNDC}
                      onSelect={(service) => {
                        playSfx("click");
                        const next = { ...formData, services: service };
                        advanceToStep("company", next, service);
                      }}
                    />
                  )}

                  {step === "company" && (
                    <MinimalDualInput
                      firstPlaceholder="Company or venture…"
                      secondPlaceholder="Your role…"
                      initialFirst={formData.company}
                      initialSecond={formData.jobTitle}
                      errorMessage={validationError}
                      onFocusChange={handleInputFocusChange}
                      onTypingPulse={handleUserKeystroke}
                      onValidationError={triggerValidationError}
                      onClearError={clearValidationError}
                      onHoverSfx={() => playSfx("hover")}
                      validate={(comp, role) => {
                        if (!comp) return "Company or venture name required";
                        if (!role) return "Role or title required";
                        return null;
                      }}
                      onSubmit={(company, jobTitle) => {
                        playSfx("click");
                        const next = { ...formData, company, jobTitle };
                        advanceToStep("budget", next, `${jobTitle} at ${company}`);
                      }}
                    />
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
                      placeholder="What system are we engineering together? Share your architecture or challenge…"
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
                    <MinimalDualInput
                      firstPlaceholder="you@company.com"
                      secondPlaceholder="Phone (optional)"
                      firstType="email"
                      secondType="tel"
                      initialFirst={formData.email}
                      initialSecond={formData.phone}
                      submitLabel="Transmit to Pixenox"
                      errorMessage={validationError}
                      onFocusChange={handleInputFocusChange}
                      onTypingPulse={handleUserKeystroke}
                      onValidationError={triggerValidationError}
                      onClearError={clearValidationError}
                      onHoverSfx={() => playSfx("hover")}
                      validate={(email, phone) => {
                        if (!email) return "Email address required";
                        if (!EMAIL_REGEX.test(email))
                          return "Enter a valid email (e.g. name@domain.com)";
                        if (phone && phone.replace(/[\s+()-]/g, "").length < 7)
                          return "Phone number looks incomplete";
                        return null;
                      }}
                      onSubmit={submitLeadAndComplete}
                    />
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
                          fireBotAction("affirm_lock");
                          flashTelemetry("CLIPBOARD // HELLO@PIXENOX.COM COPIED");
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

      {/* Layer 3: Studio Perimeter Chrome + Interactive Bot Telemetry & Action Dock */}
      <CircularBackButton
        visible={historyDepth > 0 && step !== "careers_redirect"}
        onClick={handleBack}
        onHoverSfx={() => playSfx("hover")}
      />

      <BotActionCommandDock
        statusLabel={liveStatusLabel}
        activeAction={activeBotAction}
        onTriggerAction={handleDockCommand}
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
