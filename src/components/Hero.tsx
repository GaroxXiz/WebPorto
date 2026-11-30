"use client";

import { useEffect, useState, useRef } from "react";
import { motion, useInView } from "framer-motion";
import { useLanguage } from "../context/LanguageContext";
import { useTheme } from "../context/ThemeContext";
import greetingsData from "../../src/data/greetings.json";
import Avatar3D from "./Avatar3D";

type LanguageGreeting = {
  lang: string;
  greeting: string;
};

type GreetingData = {
  lang: string;
  morning: string;
  afternoon: string;
  evening: string;
  night: string;
};

const shuffleArray = <T,>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[i], shuffled[j]];
  }
  return shuffled;
};

interface HeroProps {
  onModelLoaded?: () => void;
  isReady?: boolean;
}

const Hero = ({ onModelLoaded, isReady = true }: HeroProps) => {
  const { t } = useLanguage();
  const { colors } = useTheme();
  const [greetings, setGreetings] = useState<LanguageGreeting[]>([]);
  const [displayText, setDisplayText] = useState("");
  const [index, setIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const [hasFadedIn, setHasFadedIn] = useState(false);

  const ref = useRef(null);
  const isInView = useInView(ref, { once: false });
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    if (isReady && isInView && !hasAnimated) {
      setHasFadedIn(false);
      setHasAnimated(true);
    }

    if (!isInView && hasAnimated) {
      setHasAnimated(false);
      setDisplayText("");
      setCharIndex(0);
      setIndex(0);
      setIsDeleting(false);
    }
  }, [isInView, isReady, hasAnimated]);

  useEffect(() => {
    const hour = new Date().getHours();

    const determineGreeting = (g: GreetingData): string => {
      if (hour >= 4 && hour < 10) return g.morning;
      if (hour >= 10 && hour < 15) return g.afternoon;
      if (hour >= 15 && hour < 18) return g.evening;
      return g.night;
    };

    const greetingList: LanguageGreeting[] = greetingsData.map(
      (g: GreetingData) => ({
        lang: g.lang,
        greeting: determineGreeting(g),
      }),
    );

    const englishGreeting = greetingList.find((g) => g.lang === "Inggris")!;
    const otherGreetings = greetingList.filter((g) => g.lang !== "Inggris");

    setGreetings([englishGreeting, ...shuffleArray(otherGreetings)]);
  }, []);

  useEffect(() => {
    if (!isReady || !isInView || greetings.length === 0) return;

    const currentGreeting = greetings[index].greeting + "!";
    const typingSpeed = isDeleting ? 60 : 120;

    const timeout = setTimeout(() => {
      setDisplayText(currentGreeting.slice(0, charIndex));

      if (!isDeleting) {
        if (charIndex < currentGreeting.length) {
          setCharIndex((prev) => prev + 1);
          if (charIndex === 1 && !hasFadedIn) {
            setHasFadedIn(true);
          }
        } else {
          setTimeout(() => setIsDeleting(true), 1500);
        }
      } else {
        if (charIndex > 0) {
          setCharIndex((prev) => prev - 1);
        } else {
          setIsDeleting(false);
          setIndex((prev) => (prev + 1) % greetings.length);
        }
      }
    }, typingSpeed);

    return () => clearTimeout(timeout);
  }, [charIndex, isDeleting, greetings, index, hasFadedIn, isInView, isReady]);

  return (
    <section
      ref={ref}
      className="min-h-screen flex items-center justify-center relative overflow-hidden px-4 py-16 sm:py-20"
    >
      {/* DARK OVERLAY */}
      <div className="absolute inset-0 bg-black/50 z-[-1]" />

      {/* Background Glow Blobs */}
      <div className="absolute inset-0 opacity-25 pointer-events-none z-0">
        <div
          className="absolute top-[20%] left-[10%] w-72 h-72 rounded-full blur-3xl transition-colors duration-700"
          style={{ backgroundColor: colors.primary }}
        />
        <div
          className="absolute top-[60%] right-[10%] w-96 h-96 rounded-full blur-3xl transition-colors duration-700"
          style={{ backgroundColor: colors.secondary }}
        />
        <div
          className="absolute top-[40%] left-1/2 transform -translate-x-1/2 w-64 h-64 rounded-full blur-3xl transition-colors duration-700"
          style={{ backgroundColor: colors.accent }}
        />
      </div>

      <motion.div
        key={isInView ? "visible" : "hidden"}
        className="z-10 text-center w-full max-w-xl pt-16 sm:pt-20 md:pt-0 mb-64 sm:mb-72 md:mb-0 px-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.5, ease: "easeOut" }}
      >
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-8 sm:mb-10 text-white">
          <span
            className={`inline-block ${
              !hasFadedIn && displayText !== ""
                ? "opacity-0 animate-fade-in"
                : ""
            }`}
          >
            {displayText}
          </span>
          <span className="animate-pulse" style={{ color: colors.primary }}>
            |
          </span>
        </h1>

        <p className="text-white/80 mb-8 sm:mb-10 text-base sm:text-lg md:text-xl px-2">
          {t("heroWelcome")}
        </p>

        <div className="flex justify-center">
          <motion.a
            href="#about"
            className="px-6 sm:px-8 py-3 text-black font-semibold rounded-lg hover:shadow-lg transition-all duration-300 hover:scale-105 hover:-translate-y-1 text-sm sm:text-base"
            style={{
              background: `linear-gradient(to right, ${colors.primary}, ${colors.secondary})`,
              boxShadow: `0 4px 20px ${colors.primary}33`,
            }}
            animate={{ y: [0, -5, 0] }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 2,
            }}
          >
            {t("heroBtn")}
          </motion.a>
        </div>
      </motion.div>

      {/* 3D AVATAR MODEL (CENTERED ON MOBILE WITH FULL MARGINS, BOTTOM-RIGHT ON DESKTOP) */}
      <div 
        className="absolute bottom-0 left-1/2 -translate-x-1/2 md:translate-x-0 md:left-auto md:right-16 z-0 w-[320px] h-[390px] sm:w-88 sm:h-[430px] md:w-[600px] md:h-[620px] pointer-events-none"
        style={{
          maskImage: "linear-gradient(to bottom, rgba(0,0,0,1) 60%, rgba(0,0,0,0) 98%)",
          WebkitMaskImage: "linear-gradient(to bottom, rgba(0,0,0,1) 60%, rgba(0,0,0,0) 98%)",
        }}
      >
        <Avatar3D onLoaded={onModelLoaded} />
      </div>
    </section>
  );
};

export default Hero;
