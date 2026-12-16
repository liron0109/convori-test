/**
 * Archiv der vorherigen Karten-Hintergrundmuster (Design-Stand v1:
 * Seigaiha-Wellen, Botanik-Rauten, Vierpass-Mosaik, Topografie, Buchvorsatz-Sterne, Rauten-Webmuster).
 *
 * Wird aufbewahrt, falls wir später auf einzelne oder alle v1-Muster zurückgreifen möchten.
 */
(function (root) {
  'use strict';

  const App = (root.KonversationApp = root.KonversationApp || {});

  const BG_PATTERNS_ARCHIVE_V1 = {
    unbekannte: `
      <svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" aria-hidden="true">
        <defs>
          <pattern id="pat-v1-slate-waves" width="64" height="32" patternUnits="userSpaceOnUse">
            <path d="M0 32 A32 32 0 0 1 64 32 Z" fill="var(--pat-slate-1)" />
            <path d="M8 32 A24 24 0 0 1 56 32" fill="none" stroke="var(--pat-slate-line)" stroke-width="0.9" stroke-opacity="0.55" />
            <path d="M16 32 A16 16 0 0 1 48 32 Z" fill="var(--pat-slate-2)" fill-opacity="0.7" />
            <path d="M24 32 A8 8 0 0 1 40 32" fill="none" stroke="var(--pat-slate-line)" stroke-width="0.9" stroke-opacity="0.65" />
            <path d="M-32 16 A32 32 0 0 1 32 16 Z" fill="var(--pat-slate-2)" fill-opacity="0.62" />
            <path d="M-24 16 A24 24 0 0 1 24 16" fill="none" stroke="var(--pat-slate-line)" stroke-width="0.9" stroke-opacity="0.5" />
            <path d="M-16 16 A16 16 0 0 1 16 16 Z" fill="var(--pat-slate-1)" />
            <path d="M-8 16 A8 8 0 0 1 8 16" fill="none" stroke="var(--pat-slate-line)" stroke-width="0.9" stroke-opacity="0.6" />
            <path d="M32 16 A32 32 0 0 1 96 16 Z" fill="var(--pat-slate-2)" fill-opacity="0.62" />
            <path d="M40 16 A24 24 0 0 1 88 16" fill="none" stroke="var(--pat-slate-line)" stroke-width="0.9" stroke-opacity="0.5" />
            <path d="M48 16 A16 16 0 0 1 80 16 Z" fill="var(--pat-slate-1)" />
            <path d="M56 16 A8 8 0 0 1 72 16" fill="none" stroke="var(--pat-slate-line)" stroke-width="0.9" stroke-opacity="0.6" />
          </pattern>
          <linearGradient id="fade-v1-slate-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.32" />
            <stop offset="48%" stop-color="#ffffff" stop-opacity="0.72" />
            <stop offset="100%" stop-color="#ffffff" stop-opacity="1" />
          </linearGradient>
          <mask id="fade-v1-slate-mask">
            <rect width="100%" height="100%" fill="url(#fade-v1-slate-grad)" />
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="url(#pat-v1-slate-waves)" mask="url(#fade-v1-slate-mask)" />
      </svg>
    `,

    bekannte: `
      <svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" aria-hidden="true">
        <defs>
          <pattern id="pat-v1-petrol-leaves" width="56" height="56" patternUnits="userSpaceOnUse">
            <path d="M28 0 L56 28 L28 56 L0 28 Z" fill="none" stroke="var(--pat-petrol-line)" stroke-width="0.8" stroke-opacity="0.38" />
            <path d="M28 6 C35 12, 36 22, 28 28 C20 22, 21 12, 28 6 Z" fill="var(--pat-petrol-1)" />
            <path d="M28 50 C35 44, 36 34, 28 28 C20 34, 21 44, 28 50 Z" fill="var(--pat-petrol-2)" fill-opacity="0.8" />
            <path d="M6 28 C12 21, 22 20, 28 28 C22 36, 12 35, 6 28 Z" fill="var(--pat-petrol-2)" fill-opacity="0.75" />
            <path d="M50 28 C44 21, 34 20, 28 28 C34 36, 44 35, 50 28 Z" fill="var(--pat-petrol-1)" />
            <path d="M28 10 L28 46 M10 28 L46 28" stroke="var(--pat-petrol-line)" stroke-width="0.75" stroke-opacity="0.5" />
            <circle cx="0" cy="0" r="6" fill="var(--pat-petrol-2)" fill-opacity="0.7" />
            <circle cx="56" cy="0" r="6" fill="var(--pat-petrol-2)" fill-opacity="0.7" />
            <circle cx="0" cy="56" r="6" fill="var(--pat-petrol-2)" fill-opacity="0.7" />
            <circle cx="56" cy="56" r="6" fill="var(--pat-petrol-2)" fill-opacity="0.7" />
            <circle cx="28" cy="28" r="2.6" fill="var(--pat-petrol-line)" fill-opacity="0.65" />
          </pattern>
          <linearGradient id="fade-v1-petrol-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.32" />
            <stop offset="48%" stop-color="#ffffff" stop-opacity="0.74" />
            <stop offset="100%" stop-color="#ffffff" stop-opacity="1" />
          </linearGradient>
          <mask id="fade-v1-petrol-mask">
            <rect width="100%" height="100%" fill="url(#fade-v1-petrol-grad)" />
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="url(#pat-v1-petrol-leaves)" mask="url(#fade-v1-petrol-mask)" />
      </svg>
    `,

    beste_freunde: `
      <svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" aria-hidden="true">
        <defs>
          <pattern id="pat-v1-amber-mosaic" width="60" height="60" patternUnits="userSpaceOnUse">
            <path d="M30 4 Q41 19 56 30 Q41 41 30 56 Q19 41 4 30 Q19 19 30 4 Z" fill="var(--pat-amber-1)" stroke="var(--pat-amber-line)" stroke-width="0.85" stroke-opacity="0.48" />
            <path d="M30 14 C35 20, 40 25, 46 30 C40 35, 35 40, 30 46 C25 40, 20 35, 14 30 C20 25, 25 20, 30 14 Z" fill="var(--pat-amber-2)" fill-opacity="0.75" />
            <path d="M0 14 Q14 14 14 0 L0 0 Z" fill="var(--pat-amber-2)" fill-opacity="0.75" />
            <path d="M60 14 Q46 14 46 0 L60 0 Z" fill="var(--pat-amber-2)" fill-opacity="0.75" />
            <path d="M0 46 Q14 46 14 60 L0 60 Z" fill="var(--pat-amber-2)" fill-opacity="0.75" />
            <path d="M60 46 Q46 46 46 60 L60 60 Z" fill="var(--pat-amber-2)" fill-opacity="0.75" />
            <path d="M0 14 Q14 14 14 0 M60 14 Q46 14 46 0 M0 46 Q14 46 14 60 M60 46 Q46 46 46 60" fill="none" stroke="var(--pat-amber-line)" stroke-width="0.85" stroke-opacity="0.45" />
            <circle cx="30" cy="30" r="3.4" fill="var(--pat-amber-line)" fill-opacity="0.58" />
            <circle cx="30" cy="21" r="1.4" fill="var(--pat-amber-line)" fill-opacity="0.5" />
            <circle cx="30" cy="39" r="1.4" fill="var(--pat-amber-line)" fill-opacity="0.5" />
            <circle cx="21" cy="30" r="1.4" fill="var(--pat-amber-line)" fill-opacity="0.5" />
            <circle cx="39" cy="30" r="1.4" fill="var(--pat-amber-line)" fill-opacity="0.5" />
          </pattern>
          <linearGradient id="fade-v1-amber-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.34" />
            <stop offset="48%" stop-color="#ffffff" stop-opacity="0.76" />
            <stop offset="100%" stop-color="#ffffff" stop-opacity="1" />
          </linearGradient>
          <mask id="fade-v1-amber-mask">
            <rect width="100%" height="100%" fill="url(#fade-v1-amber-grad)" />
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="url(#pat-v1-amber-mosaic)" mask="url(#fade-v1-amber-mask)" />
      </svg>
    `,

    radar: `
      <svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" aria-hidden="true">
        <defs>
          <pattern id="pat-v1-radar-topo" width="120" height="60" patternUnits="userSpaceOnUse">
            <path d="M0 18 C30 2, 60 34, 90 18 C105 10, 114 14, 120 18 L120 34 C114 30, 105 26, 90 34 C60 50, 30 18, 0 34 Z" fill="var(--pat-radar-1)" />
            <path d="M0 44 C30 28, 60 60, 90 44 C105 36, 114 40, 120 44 L120 56 C114 52, 105 48, 90 56 C60 72, 30 40, 0 56 Z" fill="var(--pat-radar-2)" fill-opacity="0.65" />
            <path d="M0 18 C30 2, 60 34, 90 18 C105 10, 114 14, 120 18" fill="none" stroke="var(--pat-radar-line)" stroke-width="0.9" stroke-opacity="0.5" />
            <path d="M0 34 C30 18, 60 50, 90 34 C105 26, 114 30, 120 34" fill="none" stroke="var(--pat-radar-line)" stroke-width="0.8" stroke-opacity="0.38" />
          </pattern>
          <linearGradient id="fade-v1-radar-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.25" />
            <stop offset="55%" stop-color="#ffffff" stop-opacity="0.68" />
            <stop offset="100%" stop-color="#ffffff" stop-opacity="1" />
          </linearGradient>
          <mask id="fade-v1-radar-mask">
            <rect width="100%" height="100%" fill="url(#fade-v1-radar-grad)" />
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="url(#pat-v1-radar-topo)" mask="url(#fade-v1-radar-mask)" />
      </svg>
    `,

    history: `
      <svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" aria-hidden="true">
        <defs>
          <pattern id="pat-v1-history-endpaper" width="56" height="56" patternUnits="userSpaceOnUse">
            <polygon points="28,3 35,21 53,28 35,35 28,53 21,35 3,28 21,21" fill="var(--pat-history-1)" stroke="var(--pat-history-line)" stroke-width="0.8" stroke-opacity="0.45" />
            <polygon points="28,15 32,24 41,28 32,32 28,41 24,32 15,28 24,24" fill="var(--pat-history-2)" fill-opacity="0.8" />
            <polygon points="0,0 10,0 0,10" fill="var(--pat-history-2)" fill-opacity="0.7" />
            <polygon points="56,0 46,0 56,10" fill="var(--pat-history-2)" fill-opacity="0.7" />
            <polygon points="0,56 10,56 0,46" fill="var(--pat-history-2)" fill-opacity="0.7" />
            <polygon points="56,56 46,56 56,46" fill="var(--pat-history-2)" fill-opacity="0.7" />
            <circle cx="28" cy="28" r="2.2" fill="var(--pat-history-line)" fill-opacity="0.6" />
          </pattern>
          <linearGradient id="fade-v1-history-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.25" />
            <stop offset="55%" stop-color="#ffffff" stop-opacity="0.68" />
            <stop offset="100%" stop-color="#ffffff" stop-opacity="1" />
          </linearGradient>
          <mask id="fade-v1-history-mask">
            <rect width="100%" height="100%" fill="url(#fade-v1-history-grad)" />
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="url(#pat-v1-history-endpaper)" mask="url(#fade-v1-history-mask)" />
      </svg>
    `,

    challenge: `
      <svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" aria-hidden="true">
        <defs>
          <pattern id="pat-v1-challenge-weave" width="52" height="52" patternUnits="userSpaceOnUse">
            <polygon points="26,2 50,26 26,50 2,26" fill="var(--pat-challenge-1)" stroke="var(--pat-challenge-line)" stroke-width="0.9" />
            <polygon points="26,12 40,26 26,40 12,26" fill="var(--pat-challenge-2)" />
            <path d="M0 26 L12 26 M40 26 L52 26 M26 0 L26 12 M26 40 L26 52" stroke="var(--pat-challenge-line)" stroke-width="0.8" />
            <circle cx="26" cy="26" r="2" fill="var(--pat-challenge-line)" />
          </pattern>
          <radialGradient id="fade-v1-challenge-grad" cx="92%" cy="14%" r="85%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="1" />
            <stop offset="55%" stop-color="#ffffff" stop-opacity="0.55" />
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0.14" />
          </radialGradient>
          <mask id="fade-v1-challenge-mask">
            <rect width="100%" height="100%" fill="url(#fade-v1-challenge-grad)" />
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="url(#pat-v1-challenge-weave)" mask="url(#fade-v1-challenge-mask)" />
      </svg>
    `,
  };

  App.PatternsArchiveV1 = BG_PATTERNS_ARCHIVE_V1;
})(typeof globalThis !== 'undefined' ? globalThis : window);
