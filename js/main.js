/* Top Study HUD */
.study-hud {
  display: flex; justify-content: space-between; align-items: center;
  padding: 8px 16px; background: var(--paper-bg); border-bottom: 1px solid var(--paper-line);
  gap: 8px; flex-wrap: wrap;
}
body.focus-mode .study-hud { display: none; }
.hud-left, .hud-center, .hud-right, .tool-group { display: flex; align-items: center; gap: 6px; }
.study-hud button {
  padding: 5px 10px; border-radius: 8px; border: 1px solid var(--paper-line);
  background: var(--paper-bg); color: var(--ink-primary); cursor: pointer;
}
.study-hud button.active { background: #fef08a; color: #1f2937; font-weight: 600; }

/* 3D Desk Stage & Hardcover */
.desk-stage {
  display: flex; justify-content: center; align-items: center;
  min-height: calc(100vh - 54px); padding: 20px; background: var(--bg-desk);
}
.notebook-wrapper {
  position: relative; width: 100%; max-width: 1040px; height: 700px;
  perspective: 1800px;
}
.hardcover {
  position: absolute; inset: 0; border-radius: 8px 18px 18px 8px;
  background: linear-gradient(135deg, #3b4252, #2e3440); color: #eceff4;
  display: flex; flex-direction: column; justify-content: center; align-items: center;
  cursor: pointer; box-shadow: 0 20px 40px rgba(0,0,0,0.35);
}
.cover-label {
  background: #fdfbf7; color: #2b2927; padding: 28px 44px; border-radius: 6px;
  text-align: center; box-shadow: 0 4px 12px rgba(0,0,0,0.2);
}
.cover-label h1 { font-family: var(--ink-handwriting); font-size: 3rem; margin: 6px 0; }
.elastic-band {
  position: absolute; top: 0; bottom: 0; right: 38px; width: 18px;
  background: #e07a5f; box-shadow: -2px 0 6px rgba(0,0,0,0.3);
}
.tap-prompt { position: absolute; bottom: 28px; font-family: var(--ink-handwriting); font-size: 1.4rem; opacity: 0.85; }

/* Book Spread & Spiral */
.book-spread { display: flex; width: 100%; height: 100%; border-radius: 12px; overflow: hidden; }
.page { flex: 1; height: 100%; overflow: hidden; display: flex; flex-direction: column; }
.page-content { flex: 1; overflow-y: auto; font-family: var(--ink-body); color: var(--ink-primary); }
.doodle-layer, .sticky-layer { position: absolute; inset: 0; pointer-events: none; }
.spiral-binding {
  position: absolute; top: 16px; bottom: 16px; left: 50%; width: 16px; transform: translateX(-50%);
  background: repeating-linear-gradient(to bottom, #9ca3af 0 6px, transparent 6px 24px);
  z-index: 20; pointer-events: none;
}

/* Colored Divider Tabs */
.unit-tabs {
  position: absolute; right: -44px; top: 48px; display: flex; flex-direction: column; gap: 10px; z-index: 15;
}
.unit-tab {
  writing-mode: vertical-rl; padding: 12px 8px; border-radius: 0 10px 10px 0;
  border: none; cursor: pointer; font-family: var(--ink-handwriting); font-size: 1.1rem;
  font-weight: 700; color: #1f2937; box-shadow: 3px 3px 8px rgba(0,0,0,0.15);
}

/* Ribbon Bookmark */
.ribbon-bookmark {
  position: absolute; top: -6px; right: 80px; width: 22px; height: 48px;
  background: #e63946; border: none; clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%);
  cursor: pointer; z-index: 25; opacity: 0.45; transition: height 0.2s, opacity 0.2s;
}
.ribbon-bookmark.is-dropped { height: 74px; opacity: 1; }

/* Flip-to-Check Paper Flaps & Tap-to-Reveal */
.flip-flap { margin: 10px 0; border-radius: 8px; background: rgba(0,0,0,0.03); padding: 8px; }
.flap-cover {
  width: 100%; text-align: left; background: #d8f3dc; color: #1b4332; border: none;
  padding: 6px 12px; border-radius: 6px; font-family: var(--ink-handwriting); font-size: 1.25rem; cursor: pointer;
}
.flap-secret { display: none; padding-top: 8px; }
.flip-flap.revealed .flap-secret { display: block; }

.tap-reveal { margin: 10px 0; }
.reveal-btn {
  background: #e0c3fc; color: #240046; border: none; padding: 6px 12px;
  border-radius: 6px; font-family: var(--ink-handwriting); font-size: 1.2rem; cursor: pointer;
}
.reveal-body { margin-top: 6px; padding: 8px 12px; border-left: 3px solid #9d4edd; }
.hidden { display: none !important; }

/* Diagram Washi Tape */
.diagram-card {
  position: relative; background: #fff; padding: 14px; margin: 14px 0;
  border-radius: 6px; box-shadow: 0 3px 10px rgba(0,0,0,0.08);
}
.diagram-card svg { max-width: 100%; height: auto; display: block; }
.washi-tape {
  position: absolute; top: -8px; left: 50%; transform: translateX(-50%) rotate(-2deg);
  width: 76px; height: 18px; background: rgba(255, 216, 190, 0.85);
}

/* Sticky Notes */
.sticky-note {
  position: absolute; width: 150px; min-height: 110px; background: #fef08a; color: #1f2937;
  padding: 18px 8px 8px; box-shadow: 3px 5px 12px rgba(0,0,0,0.2); pointer-events: auto; cursor: grab;
}
.sticky-note textarea {
  width: 100%; height: 80px; border: none; background: transparent; resize: none;
  font-family: var(--ink-handwriting); font-size: 1.15rem; outline: none;
}
.sticky-del { position: absolute; top: 2px; right: 6px; border: none; background: none; cursor: pointer; font-weight: bold; }

/* Index Dotted Leaders & Page Corners */
.handwritten-title, .unit-banner { font-family: var(--ink-handwriting); font-size: 2rem; margin: 0 0 8px; }
.toc-jump {
  display: flex; align-items: baseline; width: 100%; background: none; border: none;
  font-family: var(--ink-handwriting); font-size: 1.4rem; color: var(--ink-primary); cursor: pointer;
}
.toc-dots { flex: 1; border-bottom: 2px dotted var(--ink-primary); margin: 0 8px; opacity: 0.4; }
.page-footer { display: flex; justify-content: space-between; align-items: center; padding-top: 6px; }
.corner-curl {
  width: 28px; height: 28px; border: none; cursor: pointer;
  background: linear-gradient(135deg, transparent 50%, rgba(0,0,0,0.12) 50%);
}

/* Search Modal */
.notebook-modal { border: none; border-radius: 12px; padding: 16px; width: min(500px, 90vw); }
.notebook-modal input { width: 100%; padding: 10px; font-size: 1rem; margin-bottom: 10px; }
#search-results { list-style: none; padding: 0; max-height: 260px; overflow-y: auto; }
#search-results button { width: 100%; text-align: left; padding: 8px; border: none; background: none; cursor: pointer; }
