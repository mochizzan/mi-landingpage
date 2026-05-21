import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  ReactNode,
} from "react";

type Theme = "dark" | "light";

interface ThemeContextType {
  theme: Theme;
  toggleTheme: (e?: React.MouseEvent) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "dark",
  toggleTheme: () => {},
});

// ── View Transition API — circular clip-path reveal ─────────────
function applyViewTransition(
  newTheme: Theme,
  setTheme: (t: Theme) => void,
  x: number,
  y: number
) {
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  const transition = (document as any).startViewTransition(() => {
    document.documentElement.setAttribute("data-theme", newTheme);
    localStorage.setItem("mi-theme", newTheme);

    setTheme(newTheme);
  });

  transition.ready.then(() => {
    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${endRadius}px at ${x}px ${y}px)`,
        ],
      },
      {
        duration: 550,
        easing: "cubic-bezier(0.4, 0, 0.2, 1)",
        pseudoElement: "::view-transition-new(root)",
      }
    );
  }).catch(() => {});
}

// ── Fallback: CSS transition class on <html> ──────────────────
function applyFallbackTransition(
  newTheme: Theme,
  setTheme: (t: Theme) => void
) {
  document.documentElement.classList.add("theme-transitioning");
  void document.documentElement.offsetWidth;
  document.documentElement.setAttribute("data-theme", newTheme);
  localStorage.setItem("mi-theme", newTheme);
  setTheme(newTheme);

  setTimeout(() => {
    document.documentElement.classList.remove("theme-transitioning");
  }, 550);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("mi-theme") as Theme;
      if (saved === "light" || saved === "dark") return saved;
    }
    return "dark";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const toggleTheme = useCallback(
    (e?: React.MouseEvent) => {
      const newTheme: Theme = theme === "dark" ? "light" : "dark";
      const x = e?.clientX ?? window.innerWidth / 2;
      const y = e?.clientY ?? window.innerHeight / 2;

      if ("startViewTransition" in document) {
        applyViewTransition(newTheme, setTheme, x, y);
        return;
      }

      applyFallbackTransition(newTheme, setTheme);
    },
    [theme]
  );

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
