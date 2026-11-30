import { useState, useCallback, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LanguageProvider } from "./context/LanguageContext";
import { ThemeProvider } from "./context/ThemeContext";
import Header from "./components/Navbar";
import Hero from "./components/Hero";
import About from "./components/About";
import Projects from "./components/Projects";
import Skills from "./components/Skills";
import GithubContributions from "./components/GithubContributions";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import CustomCursor from "./components/CustomCursor";
import ParticleBackground from "./components/ParticleBackground";
import LoadingScreen from "./components/LoadingScreen";

function App() {
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const handleModelLoaded = useCallback(() => {
    setIsModelLoaded(true);
  }, []);

  const handleLoadingFinished = useCallback(() => {
    setIsLoaded(true);
  }, []);

  // Lock body scroll while loading animation is running
  useEffect(() => {
    if (!isLoaded) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isLoaded]);

  return (
    <LanguageProvider>
      <ThemeProvider>
        <div className="min-h-screen bg-gradient-to-br from-[#0a0a0a] via-[#121225] to-[#0a0a0a] text-white relative">
          {/* Loading Animation Overlay */}
          <AnimatePresence mode="wait">
            {!isLoaded && (
              <LoadingScreen
                isModelLoaded={isModelLoaded}
                onFinished={handleLoadingFinished}
              />
            )}
          </AnimatePresence>

          {/* Main Website Content */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: isLoaded ? 1 : 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className={`relative w-full ${!isLoaded ? "pointer-events-none select-none" : ""}`}
          >
            <ParticleBackground />
            <CustomCursor />
            <Header />
            <main className="relative z-10">
              <Hero onModelLoaded={handleModelLoaded} isReady={isLoaded} />
              <About />
              <Skills />
              <GithubContributions />
              <Projects />
              <Contact />
            </main>
            <Footer />
          </motion.div>
        </div>
      </ThemeProvider>
    </LanguageProvider>
  );
}

export default App;
