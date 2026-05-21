import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Register plugins once, as early as possible before any component imports that use GSAP/ScrollTrigger
gsap.registerPlugin(ScrollTrigger);

// Export for convenience (named exports so other modules can import if needed)
export { gsap, ScrollTrigger };
