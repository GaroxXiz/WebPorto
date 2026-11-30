import { useEffect, useState, useRef } from "react";
import { motion } from "framer-motion";
import { useProgress } from "@react-three/drei";
// import { CheckCircle2, Loader2 } from "lucide-react";

interface LoadingScreenProps {
  isModelLoaded: boolean;
  onFinished: () => void;
}

export const LoadingScreen = ({ isModelLoaded, onFinished }: LoadingScreenProps) => {
  const { active: dreiActive, progress: dreiProgress, loaded: dreiLoaded } = useProgress();
  const [displayProgress, setDisplayProgress] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  const finishedRef = useRef(false);
  const onFinishedRef = useRef(onFinished);

  useEffect(() => {
    onFinishedRef.current = onFinished;
  }, [onFinished]);

  // Safety fallback timeout (7s) in case model download stalls or encounters an issue
  useEffect(() => {
    const timer = setTimeout(() => {
      setTimedOut(true);
    }, 7000);
    return () => clearTimeout(timer);
  }, []);

  // Multi-source detection for 3D model readiness:
  // 1. Direct onLoaded callback from Model in Avatar3D
  // 2. Drei's useProgress showing loading completed
  // 3. Safety timeout
  const isDreiDone = !dreiActive && dreiLoaded > 0 && dreiProgress >= 100;
  const modelReady = isModelLoaded || isDreiDone || timedOut;

  // Progress counter logic:
  // - If model is not loaded yet: smoothly climb to 95% and STAY at 95%
  // - Once model is loaded: move from 95% to 100%
  useEffect(() => {
    if (displayProgress >= 100) return;

    const timer = setInterval(() => {
      setDisplayProgress((prev) => {
        if (!modelReady) {
          // If GLB is not loaded yet, hold strictly at 95%
          if (prev >= 95) {
            return 95;
          }
          const remaining = 95 - prev;
          const step = Math.max(1, Math.ceil(remaining * 0.15));
          return Math.min(95, prev + step);
        }

        // Model is loaded -> advance smoothly to 100%
        if (prev < 100) {
          const remaining = 100 - prev;
          const step = Math.max(1, Math.ceil(remaining * 0.35));
          return Math.min(100, prev + step);
        }

        return 100;
      });
    }, 30);

    return () => clearInterval(timer);
  }, [displayProgress, modelReady]);

  // When progress reaches 100%, wait 1 second (1000ms) delay before revealing the website
  // Uses finishedRef so no state update triggers an accidental clearTimeout
  useEffect(() => {
    if (displayProgress >= 100 && !finishedRef.current) {
      finishedRef.current = true;
      const delayTimer = setTimeout(() => {
        onFinishedRef.current?.();
      }, 1000); // Tepat 1 detik delay

      return () => clearTimeout(delayTimer);
    }
  }, [displayProgress]);

  // Status text matching web style
  // const getStatusText = () => {
  //   if (displayProgress === 100) {
  //     return "3D Scene Ready • Entering Portfolio...";
  //   }
  //   if (displayProgress >= 95 && !modelReady) {
  //     return "Waiting for 3D GLB model to finish loading...";
  //   }
  //   if (displayProgress < 40) {
  //     return "Initializing environment & shaders...";
  //   }
  //   return "Loading 3D Avatar (RizwanWavingComp.glb)...";
  // };

  const handleCardClick = () => {
    if (displayProgress >= 100) {
      onFinishedRef.current?.();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{
        opacity: 0,
        scale: 0.98,
        transition: { duration: 0.7, ease: "easeInOut" },
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-gradient-to-br from-[#0a0a0a] via-[#121225] to-[#0a0a0a] text-white select-none overflow-hidden px-4"
    >
      {/* Background glow orbs matching Hero.tsx */}
      <div className="absolute inset-0 opacity-25 pointer-events-none z-0">
        <div className="absolute top-[15%] left-[10%] w-72 sm:w-96 h-72 sm:h-96 rounded-full blur-3xl bg-[#00d4ff] transition-colors duration-700" />
        <div className="absolute bottom-[15%] right-[10%] w-80 sm:w-96 h-80 sm:h-96 rounded-full blur-3xl bg-[#0066ff] transition-colors duration-700" />
        <div className="absolute top-[40%] left-1/2 -translate-x-1/2 w-64 sm:w-80 h-64 sm:h-80 rounded-full blur-3xl bg-[#a855f7] transition-colors duration-700" />
      </div>

      {/* Dark tint overlay */}
      <div className="absolute inset-0 bg-black/40 z-0" />

      {/* Main Glassmorphism Card matching About & Project cards */}
      <div
        onClick={handleCardClick}
        className={`relative z-10 w-full max-w-md p-6 sm:p-9 rounded-2xl backdrop-blur-xl bg-white/5 border border-white/10 shadow-2xl shadow-black/80 flex flex-col items-center text-center transition-all ${
          displayProgress >= 100 ? "cursor-pointer hover:border-[#00d4ff]/40" : ""
        }`}
      >
        {/* Top Pill Badge */}
        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-white/80 font-mono mb-6">
          <span className="relative flex h-2 w-2">
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full ${
                displayProgress === 100 ? "bg-emerald-400" : "bg-[#00d4ff]"
              } opacity-75`}
            />
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                displayProgress === 100 ? "bg-emerald-500" : "bg-[#00d4ff]"
              }`}
            />
          </span>
          <span>
             {displayProgress === 100 ? "Ready to Launch" : "Interactive 3D Portfolio"}
          </span>
        </div>

        {/* Brand Logo matching Navbar */}
        {/* <div className="text-3xl sm:text-4xl font-bold text-white font-mono flex items-center justify-center gap-1 mb-2">
          <span className="text-[#00d4ff]">{"<"}</span>
          <span>RizwanDev</span>
          <span className="text-[#00d4ff]">{"/>"}</span>
        </div> */}

        {/* Subtitle matching About section */}
        {/* <p className="text-sm sm:text-base text-white/70 mb-7 font-mono">
          Game Developer & Fullstack Developer
        </p> */}

        {/* Large Digital Counter */}
        <div className="mb-5 flex items-baseline justify-center font-mono">
          <span className="text-6xl sm:text-7xl font-extrabold text-white tracking-tight drop-shadow-[0_0_20px_rgba(0,212,255,0.4)]">
            {displayProgress}
          </span>
          <span className="text-2xl sm:text-3xl font-bold text-[#00d4ff] ml-1.5">%</span>
        </div>

        {/* Progress Bar matching Hero button gradient */}
        <div className="w-full h-3 bg-black/60 border border-white/15 rounded-full p-0.5 overflow-hidden backdrop-blur-md mb-6 relative">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#00d4ff] to-[#0066ff] shadow-[0_0_15px_rgba(0,212,255,0.5)] transition-all duration-150 ease-out"
            style={{ width: `${displayProgress}%` }}
          />
        </div>

        {/* Terminal Status Box */}
        {/* <div className="w-full bg-black/50 border border-white/10 rounded-xl p-4 font-mono text-xs sm:text-sm text-left flex flex-col gap-2.5 shadow-inner">
          <div className="flex items-center justify-between text-white/80">
            <span className="flex items-center gap-2 truncate pr-2">
              <span className="text-[#00d4ff] font-bold">&gt;</span>
              <span className="truncate">{getStatusText()}</span>
            </span>
            {displayProgress < 100 && (
              <span className="animate-pulse text-[#00d4ff] font-bold">|</span>
            )}
          </div>

          <div className="flex items-center justify-between text-xs text-white/50 pt-2 border-t border-white/5">
            <span>Asset: RizwanWavingComp.glb</span>
            {modelReady ? (
              <span className="text-[#00d4ff] font-semibold flex items-center gap-1.5">
                <CheckCircle2 size={13} className="text-[#00d4ff]" /> Loaded
              </span>
            ) : (
              <span className="text-white/60 flex items-center gap-1.5">
                <Loader2 size={13} className="animate-spin text-[#00d4ff]" /> Waiting (95%)
              </span>
            )}
          </div>
        </div> */}

        {displayProgress >= 100 && (
          <p className="text-[11px] font-mono text-[#00d4ff]/80 mt-4 animate-pulse">
            Launching ...
          </p>
        )}
      </div>
    </motion.div>
  );
};

export default LoadingScreen;
