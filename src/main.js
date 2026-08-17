import "./style.css";
import { gsap } from "gsap";
import { initScene } from "./scene.js";

// ---- Footer year ----
document.getElementById("year").textContent = new Date().getFullYear();

// ---- Cinematic word-by-word heading reveal ----
function wrapWords(node) {
  Array.from(node.childNodes).forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      if (!child.textContent.trim()) return;
      const frag = document.createDocumentFragment();
      child.textContent.split(/(\s+)/).forEach((part) => {
        if (part.trim() === "") {
          frag.appendChild(document.createTextNode(part));
        } else {
          const outer = document.createElement("span");
          outer.className = "split-word";
          const inner = document.createElement("span");
          inner.textContent = part;
          outer.appendChild(inner);
          frag.appendChild(outer);
        }
      });
      node.replaceChild(frag, child);
    } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== "BR") {
      wrapWords(child);
    }
  });
}

document.querySelectorAll(".hero h1, .section-head h2").forEach((heading) => {
  wrapWords(heading);
  heading.querySelectorAll(".split-word").forEach((word, i) => {
    word.style.setProperty("--i", i);
  });
});

// ---- Seamless reviews marquee (duplicate the track once) ----
const reviewTrack = document.getElementById("reviewTrack");
if (reviewTrack) {
  reviewTrack.innerHTML += reviewTrack.innerHTML;
}

// ---- Cinematic preloader ----
const loader = document.getElementById("loader");
const loaderProgress = document.getElementById("loader-progress");

document.body.style.overflow = "hidden";
initScene();

const loaderTl = gsap.timeline({
  delay: 0.2,
  onComplete: () => {
    loader.classList.add("hidden");
    document.body.style.overflow = "";
    playHeroIntro();
  },
});
loaderTl.to(loaderProgress, { width: "100%", duration: 1.1, ease: "power2.inOut" });

// ---- Hero intro stagger ----
function playHeroIntro() {
  const hero = document.querySelector(".hero-content");
  if (!hero) return;
  gsap.fromTo(
    hero.querySelectorAll(".eyebrow, h1, .hero-sub, .hero-actions, .hero-stats"),
    { opacity: 0, y: 30 },
    { opacity: 1, y: 0, duration: 1, ease: "power3.out", stagger: 0.12 }
  );
  hero.querySelectorAll(".eyebrow, h1, .hero-sub, .hero-actions, .hero-stats").forEach((el) => {
    el.removeAttribute("data-reveal");
    el.classList.add("in-view");
  });
}

// ---- Nav scroll state ----
const nav = document.getElementById("nav");
window.addEventListener("scroll", () => {
  nav.classList.toggle("scrolled", window.scrollY > 40);
});

// ---- Mobile nav toggle ----
const navToggle = document.getElementById("navToggle");
const navLinks = document.querySelector(".nav-links");
navToggle.addEventListener("click", () => {
  navLinks.classList.toggle("open");
});
navLinks.querySelectorAll("a").forEach((a) =>
  a.addEventListener("click", () => navLinks.classList.remove("open"))
);

// ---- Scroll reveal ----
const revealEls = document.querySelectorAll("[data-reveal]");
const io = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        io.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15 }
);
revealEls.forEach((el) => io.observe(el));

// ---- Tilt effect on service cards ----
document.querySelectorAll("[data-tilt]").forEach((card) => {
  card.addEventListener("mousemove", (e) => {
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    gsap.to(card, {
      rotateX: y * -8,
      rotateY: x * 8,
      transformPerspective: 700,
      duration: 0.4,
      ease: "power2.out",
    });
  });
  card.addEventListener("mouseleave", () => {
    gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.6, ease: "power3.out" });
  });
});
