"use client";

import { useEffect } from "react";

/**
 * Global click-to-zoom for `[data-diagram-zoom-trigger]` chart wrappers and
 * hero diagram `<img src="/img/diagrams/*.svg">` tags.
 *
 * Delegated click and keyboard handler opens a full-screen modal with zoom
 * (-/+/reset), mouse-wheel zoom, drag/touch pan, and Escape/X to close.
 *
 * Mount once in the root layout. Returns null; the component only registers
 * DOM listeners and styles.
 */
export default function DiagramZoom() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    let modal: HTMLDivElement | null = null;
    let lastOpener: HTMLElement | null = null;
    let closeBtnRef: HTMLButtonElement | null = null;
    let currentZoom = 100;
    let panX = 0;
    let panY = 0;
    let isPanning = false;
    let panStartX = 0;
    let panStartY = 0;
    let activeContainer: HTMLDivElement | null = null;

    const MIN_ZOOM = 50;
    const MAX_ZOOM = 400;
    const DEFAULT_ZOOM = 100;
    const ZOOM_STEP = 10;
    const PAN_KEY_STEP = 40;

    const applyTransform = () => {
      const wrap = document.getElementById("agentos-zoom-wrap");
      if (wrap) {
        const scale = currentZoom / 100;
        wrap.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
      }
    };

    const setZoom = (value: number) => {
      currentZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, value));
      const label = document.getElementById("agentos-zoom-label");
      if (label) label.textContent = currentZoom + "%";
      applyTransform();
    };

    const hideModal = () => {
      if (modal) {
        modal.style.display = "none";
        document.body.style.overflow = "";
        isPanning = false;
        if (lastOpener && typeof lastOpener.focus === "function") {
          lastOpener.focus();
        }
        lastOpener = null;
      }
    };

    const onWindowMouseMove = (e: MouseEvent) => {
      if (!isPanning) return;
      panX = e.clientX - panStartX;
      panY = e.clientY - panStartY;
      applyTransform();
    };
    const onWindowMouseUp = () => {
      if (isPanning) {
        isPanning = false;
        if (activeContainer) activeContainer.style.cursor = "grab";
      }
    };
    window.addEventListener("mousemove", onWindowMouseMove);
    window.addEventListener("mouseup", onWindowMouseUp);

    const getModal = (): HTMLDivElement => {
      if (modal) return modal;

      modal = document.createElement("div");
      modal.id = "agentos-zoom-modal";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-label", "Diagram zoom viewer");
      Object.assign(modal.style, {
        position: "fixed",
        inset: "0",
        zIndex: "99999",
        background: "rgba(0, 0, 0, 0.92)",
        backdropFilter: "blur(8px)",
        display: "none",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      } as Partial<CSSStyleDeclaration>);

      const toolbar = document.createElement("div");
      Object.assign(toolbar.style, {
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
        padding: "0.5rem 1rem",
        background: "rgba(255,255,255,0.08)",
        borderRadius: "8px",
        marginBottom: "0.75rem",
        userSelect: "none",
      } as Partial<CSSStyleDeclaration>);

      const btnStyle: Partial<CSSStyleDeclaration> = {
        background: "rgba(255,255,255,0.1)",
        border: "1px solid rgba(255,255,255,0.2)",
        borderRadius: "6px",
        padding: "0.4rem 0.75rem",
        cursor: "pointer",
        color: "#fff",
        fontSize: "0.9rem",
        fontWeight: "600",
        transition: "background 0.15s",
      };
      const hover = (b: HTMLButtonElement) => {
        b.addEventListener("mouseenter", () => (b.style.background = "rgba(255,255,255,0.2)"));
        b.addEventListener("mouseleave", () => (b.style.background = "rgba(255,255,255,0.1)"));
      };

      const zoomOut = document.createElement("button");
      zoomOut.type = "button";
      zoomOut.textContent = "−";
      zoomOut.title = "Zoom out";
      zoomOut.setAttribute("aria-label", "Zoom out");
      Object.assign(zoomOut.style, btnStyle);
      zoomOut.addEventListener("click", () => setZoom(currentZoom - ZOOM_STEP));
      hover(zoomOut);

      const zoomLabel = document.createElement("span");
      zoomLabel.id = "agentos-zoom-label";
      Object.assign(zoomLabel.style, {
        color: "#fff",
        fontSize: "0.9rem",
        minWidth: "3.75rem",
        textAlign: "center",
        fontFamily: "monospace",
      } as Partial<CSSStyleDeclaration>);
      zoomLabel.textContent = "100%";

      const zoomIn = document.createElement("button");
      zoomIn.type = "button";
      zoomIn.textContent = "+";
      zoomIn.title = "Zoom in";
      zoomIn.setAttribute("aria-label", "Zoom in");
      Object.assign(zoomIn.style, btnStyle);
      zoomIn.addEventListener("click", () => setZoom(currentZoom + ZOOM_STEP));
      hover(zoomIn);

      const resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.textContent = "Reset";
      resetBtn.title = "Reset to 100%";
      Object.assign(resetBtn.style, { ...btnStyle, marginLeft: "0.25rem" });
      resetBtn.addEventListener("click", () => {
        setZoom(DEFAULT_ZOOM);
        panX = 0;
        panY = 0;
        applyTransform();
      });
      hover(resetBtn);

      const sep = document.createElement("span");
      Object.assign(sep.style, {
        width: "1px",
        height: "1.2rem",
        background: "rgba(255,255,255,0.2)",
        margin: "0 0.25rem",
      } as Partial<CSSStyleDeclaration>);

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.textContent = "✕ Close";
      closeBtn.title = "Close (Escape)";
      Object.assign(closeBtn.style, { ...btnStyle, marginLeft: "0.5rem" });
      closeBtn.addEventListener("click", () => hideModal());
      hover(closeBtn);
      closeBtnRef = closeBtn;

      toolbar.append(zoomOut, zoomLabel, zoomIn, resetBtn, sep, closeBtn);

      const container = document.createElement("div");
      container.id = "agentos-zoom-container";
      activeContainer = container;
      Object.assign(container.style, {
        overflow: "hidden",
        borderRadius: "12px",
        maxWidth: "95vw",
        maxHeight: "calc(90vh - 4rem)",
        width: "100%",
        cursor: "grab",
        position: "relative",
        touchAction: "none",
      } as Partial<CSSStyleDeclaration>);

      const wrap = document.createElement("div");
      wrap.id = "agentos-zoom-wrap";
      Object.assign(wrap.style, {
        transformOrigin: "0 0",
        transition: "transform 0.1s ease-out",
        padding: "2rem",
      } as Partial<CSSStyleDeclaration>);
      container.appendChild(wrap);

      container.addEventListener("mousedown", (e) => {
        if (e.button !== 0) return;
        isPanning = true;
        panStartX = e.clientX - panX;
        panStartY = e.clientY - panY;
        container.style.cursor = "grabbing";
        e.preventDefault();
      });
      container.addEventListener(
        "touchstart",
        (e) => {
          if (e.touches.length !== 1) return;
          isPanning = true;
          panStartX = e.touches[0].clientX - panX;
          panStartY = e.touches[0].clientY - panY;
        },
        { passive: true },
      );
      container.addEventListener(
        "touchmove",
        (e) => {
          if (!isPanning || e.touches.length !== 1) return;
          panX = e.touches[0].clientX - panStartX;
          panY = e.touches[0].clientY - panStartY;
          applyTransform();
          e.preventDefault();
        },
        { passive: false },
      );
      container.addEventListener("touchend", () => {
        isPanning = false;
      });
      container.addEventListener("touchcancel", () => {
        isPanning = false;
      });
      container.addEventListener(
        "wheel",
        (e) => {
          e.preventDefault();
          const delta = e.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP;
          setZoom(currentZoom + delta);
        },
        { passive: false },
      );

      modal.append(toolbar, container);
      document.body.appendChild(modal);

      modal.addEventListener("click", (e) => {
        if (e.target === modal) hideModal();
      });

      return modal;
    };

    const normalizeClonedImg = (clone: HTMLImageElement, preserveThemeClasses: boolean) => {
      if (!preserveThemeClasses) {
        clone.classList.remove("hidden", "dark:hidden", "dark:block");
        clone.style.display = "block";
      } else {
        clone.style.removeProperty("display");
      }
      clone.style.width = "100%";
      clone.style.height = "auto";
      clone.removeAttribute("width");
      clone.removeAttribute("height");
      clone.removeAttribute("tabindex");
      clone.removeAttribute("role");
      clone.removeAttribute("loading");
      clone.style.borderRadius = "0";
      clone.style.margin = "0";
      clone.style.pointerEvents = "none";
    };

    const showModal = (source: HTMLElement, opener?: HTMLElement | null) => {
      const m = getModal();
      const wrap = document.getElementById("agentos-zoom-wrap");
      if (!wrap) return;

      const imgs =
        source.tagName === "IMG"
          ? [source as HTMLImageElement]
          : Array.from(source.querySelectorAll<HTMLImageElement>("img"));
      if (imgs.length === 0) return;

      lastOpener = opener ?? (document.activeElement as HTMLElement | null) ?? source;
      currentZoom = DEFAULT_ZOOM;
      panX = 0;
      panY = 0;

      while (wrap.firstChild) wrap.removeChild(wrap.firstChild);

      const hasThemePair =
        imgs.length >= 2 &&
        imgs.some((el) => el.dataset.themeVariant === "light" || el.classList.contains("dark:hidden")) &&
        imgs.some((el) => el.dataset.themeVariant === "dark" || el.classList.contains("dark:block"));

      if (hasThemePair) {
        for (const img of imgs) {
          const clone = img.cloneNode(true) as HTMLImageElement;
          normalizeClonedImg(clone, true);
          wrap.appendChild(clone);
        }
      } else {
        const visible = imgs.find((el) => el.offsetParent !== null) ?? imgs[0];
        const clone = visible.cloneNode(true) as HTMLImageElement;
        normalizeClonedImg(clone, false);
        wrap.appendChild(clone);
      }

      const label = document.getElementById("agentos-zoom-label");
      if (label) label.textContent = DEFAULT_ZOOM + "%";

      applyTransform();
      m.style.display = "flex";
      document.body.style.overflow = "hidden";
      closeBtnRef?.focus();
    };

    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest("a")) return;
      const triggerBtn = target.closest("[data-diagram-zoom-trigger]") as HTMLElement | null;
      if (triggerBtn && triggerBtn.querySelector("img")) {
        e.preventDefault();
        e.stopPropagation();
        showModal(triggerBtn, triggerBtn);
        return;
      }
      const directImg = target.closest('img[src*="/img/diagrams/"]') as HTMLImageElement | null;
      if (!directImg) return;
      e.preventDefault();
      e.stopPropagation();
      showModal(directImg, directImg);
    };

    const onKey = (e: KeyboardEvent) => {
      if (!modal || modal.style.display === "none") {
        if (e.key === "Enter" || e.key === " ") {
          const active = document.activeElement as HTMLElement | null;
          if (!active) return;
          if (active.matches("[data-diagram-zoom-trigger]") && active.querySelector("img")) {
            e.preventDefault();
            showModal(active, active);
            return;
          }
          if (active.matches('img[src*="/img/diagrams/"]')) {
            e.preventDefault();
            showModal(active, active);
          }
        }
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        hideModal();
        return;
      }
      if (e.key === "Tab") {
        const focusable = Array.from(modal.querySelectorAll<HTMLElement>("button:not([disabled])"));
        if (focusable.length > 0) {
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
        return;
      }
      if (e.key === "+" || e.key === "=") setZoom(currentZoom + ZOOM_STEP);
      if (e.key === "-" || e.key === "_") setZoom(currentZoom - ZOOM_STEP);
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        panX += PAN_KEY_STEP;
        applyTransform();
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        panX -= PAN_KEY_STEP;
        applyTransform();
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        panY += PAN_KEY_STEP;
        applyTransform();
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        panY -= PAN_KEY_STEP;
        applyTransform();
      }
      if (e.key === "0") {
        setZoom(DEFAULT_ZOOM);
        panX = 0;
        panY = 0;
        applyTransform();
      }
    };

    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);

    const styleEl = document.createElement("style");
    styleEl.id = "agentos-diagram-zoom-style";
    styleEl.textContent = `
      [data-diagram-zoom-trigger] {
        cursor: zoom-in;
      }
      img[src*="/img/diagrams/"] {
        cursor: zoom-in;
        transition: opacity 0.15s ease, box-shadow 0.15s ease;
        border-radius: 8px;
      }
      img[src*="/img/diagrams/"]:hover {
        opacity: 0.88;
        box-shadow: 0 0 0 2px var(--accent-primary, #6366f1);
      }

      /* Modal canvas background and paired light/dark SVG variants follow html.dark */
      #agentos-zoom-container {
        background: #ffffff;
        border: 1px solid #cbd5e1;
      }
      html.dark #agentos-zoom-container {
        background: #0f172a;
        border: 1px solid #334155;
      }
      #agentos-zoom-wrap img[data-theme-variant="light"],
      #agentos-zoom-wrap img.dark\\:hidden {
        display: block;
      }
      #agentos-zoom-wrap img[data-theme-variant="dark"],
      #agentos-zoom-wrap img.hidden.dark\\:block {
        display: none;
      }
      html.dark #agentos-zoom-wrap img[data-theme-variant="light"],
      html.dark #agentos-zoom-wrap img.dark\\:hidden {
        display: none;
      }
      html.dark #agentos-zoom-wrap img[data-theme-variant="dark"],
      html.dark #agentos-zoom-wrap img.hidden.dark\\:block {
        display: block;
      }
    `;
    document.head.appendChild(styleEl);

    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("mousemove", onWindowMouseMove);
      window.removeEventListener("mouseup", onWindowMouseUp);
      styleEl.remove();
      if (modal) {
        modal.remove();
        modal = null;
      }
    };
  }, []);

  return null;
}
