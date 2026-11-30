import { useEffect, useMemo, useState, useRef, cloneElement, type ReactElement } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { GitHubCalendar } from "react-github-calendar";
import { ActivityCalendar, type Activity } from "react-activity-calendar";
import { useLanguage } from "../context/LanguageContext";
import { Github, ExternalLink, Star, GitFork, BookOpen, Code2, Calendar as CalendarIcon } from "lucide-react";

// Cyan theme scale matching portfolio styling (#00d4ff)
const customTheme = {
  dark: ["#161b22", "#003847", "#00708f", "#00a3cc", "#00d4ff"],
};

interface Repo {
  name: string;
  description: string;
  language: string;
  langColor: string;
  stars?: number;
  forks?: number;
  url: string;
}

type YearOption = "last" | number;

const ACCOUNT_START_YEAR = 2024;

/**
 * Loads the pre-aggregated daily counts produced server-side by
 * scripts/fetch-contributions.mjs. The file only holds { date, count, level }.
 * Resolves to "unavailable" on any failure so the UI can fall back gracefully.
 */
const useUnifiedContributions = () => {
  const [days, setDays] = useState<Activity[] | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${import.meta.env.BASE_URL}data/contributions.json`, {
      signal: controller.signal,
      cache: "no-cache",
    })
      .then((res) => {
        if (!res.ok) throw new Error("no data");
        return res.json();
      })
      .then((json) => {
        const list: unknown = json?.days;
        const valid =
          Array.isArray(list) &&
          list.length > 0 &&
          list.every(
            (d) =>
              d &&
              typeof d.date === "string" &&
              /^\d{4}-\d{2}-\d{2}$/.test(d.date) &&
              Number.isFinite(d.count) &&
              [0, 1, 2, 3, 4].includes(d.level),
          );
        if (!valid) throw new Error("bad data");
        setDays(list as Activity[]);
        setStatus("ready");
      })
      .catch((err) => {
        if (err?.name !== "AbortError") setStatus("unavailable");
      });
    return () => controller.abort();
  }, []);

  return { days, status };
};

// ----- Custom Hover Tooltip State & Helpers -----
interface HoverInfo {
  activity: Activity;
  rect: {
    left: number;
    top: number;
    width: number;
    height: number;
  };
}

const getLevelColor = (level: number): string => {
  const colors = ["#161b22", "#003847", "#00708f", "#00a3cc", "#00d4ff"];
  return colors[level] ?? colors[0];
};

const formatDate = (dateStr: string, lang = "en") => {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString(lang === "id" ? "id-ID" : "en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const FloatingTooltip = ({
  hover,
  language,
}: {
  hover: HoverInfo;
  language: string;
}) => {
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [tooltipWidth, setTooltipWidth] = useState(240);

  useEffect(() => {
    if (tooltipRef.current) {
      setTooltipWidth(tooltipRef.current.offsetWidth);
    }
  }, [hover.activity.date]);

  const centerX = hover.rect.left + hover.rect.width / 2;
  const tooltipY = hover.rect.top - 8;

  const halfWidth = tooltipWidth / 2;
  const margin = 12;
  const minX = halfWidth + margin;
  const maxX = window.innerWidth - halfWidth - margin;
  const clampedX = Math.max(minX, Math.min(maxX, centerX));
  const caretOffset = Math.max(
    -halfWidth + 14,
    Math.min(halfWidth - 14, centerX - clampedX)
  );

  return (
    <motion.div
      ref={tooltipRef}
      initial={{ opacity: 0, y: 4, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 2, scale: 0.96 }}
      transition={{ duration: 0.12, ease: "easeOut" }}
      style={{
        position: "fixed",
        left: clampedX,
        top: tooltipY,
        transform: "translate(-50%, -100%)",
        pointerEvents: "none",
        zIndex: 9990,
      }}
      className="whitespace-nowrap"
    >
      <div className="relative flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0a0e17]/95 border border-[#00d4ff]/40 shadow-[0_4px_24px_rgba(0,0,0,0.7),0_0_12px_rgba(0,212,255,0.25)] backdrop-blur-md text-xs font-mono">
        {/* Glow indicator dot */}
        <span
          className="w-2.5 h-2.5 rounded-full flex-shrink-0 shadow-[0_0_8px_currentColor]"
          style={{
            backgroundColor: getLevelColor(hover.activity.level),
            color: getLevelColor(hover.activity.level),
          }}
        />

        {/* Count */}
        <span className="text-white font-semibold">
          {language === "id"
            ? hover.activity.count === 0
              ? "Tidak ada kontribusi"
              : `${hover.activity.count} kontribusi`
            : hover.activity.count === 0
            ? "No contributions"
            : `${hover.activity.count} ${
                hover.activity.count === 1 ? "contribution" : "contributions"
              }`}
        </span>

        {/* Divider */}
        <span className="text-white/30">•</span>

        {/* Date */}
        <span className="text-white/70">
          {formatDate(hover.activity.date, language)}
        </span>

        {/* Downward Caret Arrow */}
        <div
          className="absolute -bottom-[5px] w-2.5 h-2.5 rotate-45 bg-[#0a0e17] border-r border-b border-[#00d4ff]/40"
          style={{
            left: `calc(50% + ${caretOffset}px)`,
            transform: "translateX(-50%) rotate(45deg)",
          }}
        />
      </div>
    </motion.div>
  );
};

// ----- Main component -----
const GithubContributions = () => {
  const { t, language } = useLanguage();
  const [selectedYear, setSelectedYear] = useState<YearOption>("last");
  const { days, status } = useUnifiedContributions();

  // Hover card state
  const [hover, setHover] = useState<HoverInfo | null>(null);
  const calendarWrapperRef = useRef<HTMLDivElement>(null);

  // Dismiss tooltip on window scroll
  useEffect(() => {
    const handleScroll = () => setHover(null);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const currentYear = new Date().getFullYear();
  const yearOptions: { value: YearOption; label: string }[] = [
    { value: "last", label: t("githubYearLast") },
  ];

  for (let y = currentYear; y >= ACCOUNT_START_YEAR; y--) {
    yearOptions.push({ value: y, label: String(y) });
  }

  // Slice the unified series for the selected tab ("last" = trailing 365 days)
  const visibleDays = useMemo<Activity[]>(() => {
    if (!days) return [];
    if (selectedYear === "last") return days.slice(-365);
    return days.filter((d) => d.date.startsWith(`${selectedYear}-`));
  }, [days, selectedYear]);

  const featuredRepos: Repo[] = [
    {
      name: "Abyss-Walker",
      description: "2D Pixel Art RPG & Action Game created with Unity C# and custom Aseprite sprite animations.",
      language: "C#",
      langColor: "#178600",
      url: "https://github.com/GaroxXiz",
    },
    {
      name: "GarionX-AI",
      description: "Multi-agent AI chat platform featuring dynamic LLM routing and custom agent creation.",
      language: "TypeScript",
      langColor: "#3178c6",
      url: "https://github.com/GaroxXiz",
    },
    {
      name: "Everlasting-Love",
      description: "Interactive visual novel game with custom pixel character designs and Ren'Py Python scripting.",
      language: "Python",
      langColor: "#3572A5",
      url: "https://github.com/GaroxXiz",
    },
  ];

  return (
    <section id="github" className="py-16 sm:py-20 relative">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Title */}
        <div className="text-center mb-12 sm:mb-16">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-4">
            {t("githubTitle")} <span className="text-[#00d4ff]">{t("githubSpan")}</span>
          </h2>
          <p className="text-white/60 max-w-2xl mx-auto text-sm sm:text-base">
            {t("githubSubtitle")}
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          viewport={{ once: true, amount: 0.05 }}
          className="max-w-5xl mx-auto space-y-12 px-0 sm:px-4"
        >
          {/* GitHub Calendar Heatmap */}
          <div className="p-4 sm:p-8 rounded-2xl backdrop-blur-lg bg-white/5 border border-white/10 hover:border-[#00d4ff]/30 transition-all duration-300 shadow-xl flex flex-col items-center w-full overflow-hidden">
            <div className="w-full flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-white/10 text-[#00d4ff]">
                  <Github size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">@GaroxXiz</h3>
                  <p className="text-xs text-white/50">Contribution Activity</p>
                </div>
              </div>

              <a
                href="https://github.com/GaroxXiz"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white/80 hover:text-[#00d4ff] bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-all duration-300"
              >
                <span>View Profile</span>
                <ExternalLink size={14} />
              </a>
            </div>

            {/* Year Selection Tabs */}
            <div className="flex flex-wrap items-center justify-center gap-2 mb-6 w-full">
              <div className="flex items-center gap-1.5 text-xs text-white/50 mr-2">
                <CalendarIcon size={14} className="text-[#00d4ff]" />
                <span>Year:</span>
              </div>
              {yearOptions.map((opt) => {
                const isActive = selectedYear === opt.value;
                return (
                  <button
                    key={String(opt.value)}
                    onClick={() => setSelectedYear(opt.value)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-300 cursor-pointer ${
                      isActive
                        ? "bg-[#00d4ff] text-black shadow-md shadow-[#00d4ff]/30 font-bold scale-105"
                        : "bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border border-white/10"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Scrollable Calendar Wrapper */}
            {/* Relative container so the hover card can be positioned inside it */}
            <div className="w-full overflow-x-auto py-2" onScroll={() => setHover(null)}>
              <div
                ref={calendarWrapperRef}
                className="relative min-w-[650px] flex justify-center"
                onMouseLeave={() => setHover(null)}
              >
                {status === "unavailable" ? (
                  // Unified data not published yet / failed to load: keep the original GitHub-only graph
                  <GitHubCalendar
                    username="GaroxXiz"
                    year={selectedYear}
                    colorScheme="dark"
                    theme={customTheme}
                    blockSize={13}
                    blockMargin={4}
                    fontSize={14}
                  />
                ) : (
                  <ActivityCalendar
                    data={visibleDays}
                    loading={status === "loading"}
                    colorScheme="dark"
                    theme={customTheme}
                    blockSize={13}
                    blockMargin={4}
                    fontSize={14}
                    labels={{
                      totalCount:
                        selectedYear === "last"
                          ? t("githubTotalLast")
                          : t("githubTotalYear"),
                    }}
                    renderBlock={(block, activity) => {
                      const isHovered = hover?.activity.date === activity.date;

                      const handleEnter = (e: React.MouseEvent<SVGRectElement>) => {
                        const rect = (e.target as SVGRectElement).getBoundingClientRect();
                        setHover({
                          activity,
                          rect: {
                            left: rect.left,
                            top: rect.top,
                            width: rect.width,
                            height: rect.height,
                          },
                        });
                      };

                      return cloneElement(block as ReactElement<React.SVGAttributes<SVGRectElement>>, {
                        onMouseEnter: handleEnter,
                        onMouseLeave: () => {
                          setHover((curr) =>
                            curr?.activity.date === activity.date ? null : curr
                          );
                        },
                        style: {
                          cursor: "pointer",
                          transition: "all 0.15s ease",
                          stroke: isHovered ? "#00d4ff" : "transparent",
                          strokeWidth: isHovered ? 2 : 0,
                          filter: isHovered ? "drop-shadow(0 0 6px #00d4ff)" : undefined,
                        },
                      });
                    }}
                  />
                )}

                {/* Portal Tooltip — completely immune to container overflow/clipping */}
                {typeof document !== "undefined" &&
                  createPortal(
                    <AnimatePresence>
                      {hover && (
                        <FloatingTooltip hover={hover} language={language} />
                      )}
                    </AnimatePresence>,
                    document.body
                  )}
              </div>
            </div>


          </div>

          {/* Featured Repositories Grid */}
          <div>
            <div className="flex items-center gap-2 mb-6 text-white font-bold text-xl sm:text-2xl justify-center sm:justify-start">
              <BookOpen className="text-[#00d4ff]" size={24} />
              <h3>{t("githubReposTitle")}</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredRepos.map((repo, idx) => (
                <motion.a
                  key={idx}
                  href={repo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ y: -5, scale: 1.02 }}
                  transition={{ duration: 0.2 }}
                  className="p-6 rounded-xl bg-white/5 border border-white/10 hover:border-[#00d4ff]/40 hover:bg-white/10 transition-all duration-300 flex flex-col justify-between group shadow-lg"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2.5">
                        <Code2 size={18} className="text-[#00d4ff]" />
                        <h4 className="font-semibold text-lg text-white group-hover:text-[#00d4ff] transition-colors duration-300">
                          {repo.name}
                        </h4>
                      </div>
                      <ExternalLink size={16} className="text-white/40 group-hover:text-[#00d4ff] transition-colors duration-300" />
                    </div>
                    <p className="text-white/70 text-xs sm:text-sm leading-relaxed mb-6">
                      {repo.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-white/5 text-xs text-white/60 font-mono">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full inline-block"
                        style={{ backgroundColor: repo.langColor }}
                      />
                      <span>{repo.language}</span>
                    </div>

                    <div className="flex items-center gap-4 text-white/50">
                      <div className="flex items-center gap-1 hover:text-white transition-colors">
                        <Star size={14} />
                        <span>Repo</span>
                      </div>
                      <div className="flex items-center gap-1 hover:text-white transition-colors">
                        <GitFork size={14} />
                        <span>Public</span>
                      </div>
                    </div>
                  </div>
                </motion.a>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default GithubContributions;

