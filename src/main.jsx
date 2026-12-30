import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createRoot } from 'react-dom/client';

// ============================================================
// DETEKSI LINGKUNGAN (AMAN ES2015 — BEBAS IMPORT.META)
// - Canvas Preview : tidak memiliki <link rel="manifest">
// - Vite Dev       : memiliki <link rel="manifest">, NODE_ENV != production
// - Vite Prod/APK  : memiliki <link rel="manifest">, NODE_ENV == production
// ============================================================
const HAS_MANIFEST = (() => {
  try {
    return (
      typeof document !== 'undefined' &&
      Boolean(document.querySelector('link[rel="manifest"]'))
    );
  } catch (e) {
    return false;
  }
})();

function detectProductionBuild() {
  try {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return false;
    }
    if (typeof window.__BEME_PROD__ === 'boolean') {
      return window.__BEME_PROD__;
    }
    let isNodeProd = false;
    try {
      isNodeProd = process.env.NODE_ENV === 'production';
    } catch (e) {
      isNodeProd = false;
    }
    return Boolean(isNodeProd && HAS_MANIFEST);
  } catch (e) {
    return false;
  }
}

const IS_PROD_BUILD = detectProductionBuild();
if (typeof window !== 'undefined' && typeof window.__BEME_PROD__ !== 'boolean') {
  window.__BEME_PROD__ = IS_PROD_BUILD;
}

// ============================================================
// INJEKSI GAYA DASAR & RESET CETAK (PENGGANTI IMPORT INDEX.CSS)
// ============================================================
const BEME_BASE_CSS = `
html, body, #root {
  height: 100%;
  margin: 0;
  padding: 0;
  overscroll-behavior-y: none;
  -webkit-tap-highlight-color: transparent;
}
body {
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}
@media print {
  html, body, #root {
    height: auto !important;
    min-height: 0 !important;
    overflow: visible !important;
    background: #ffffff !important;
  }
}

/* === Be'me Camera Full-Bleed Overlay (Portrait & Landscape) === */
.beme-cam-root {
  position: relative;
  flex: 1;
  min-height: 0;
  background: #000;
  color: #fff;
  overflow: hidden;
}
.beme-cam-stage {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #000;
}
.beme-cam-frame-full {
  width: 100% !important;
  height: 100% !important;
  max-width: none !important;
  max-height: none !important;
  border-radius: 0 !important;
  border: none !important;
}
.beme-cam-top-bar {
  position: absolute;
  top: max(8px, env(safe-area-inset-top, 0px));
  left: 12px;
  right: 12px;
  z-index: 25;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.beme-cam-quick-bar {
  position: absolute;
  top: calc(max(8px, env(safe-area-inset-top, 0px)) + 40px);
  left: 12px;
  right: 12px;
  z-index: 25;
}
.beme-cam-bottom-dock {
  position: absolute;
  left: 0;
  right: 0;
  bottom: calc(4.5rem + env(safe-area-inset-bottom, 0px));
  z-index: 25;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
@media (orientation: landscape) and (max-height: 550px)  {
  .beme-cam-top-bar {
    left: 68px;
    right: auto;
    justify-content: flex-start;
  }
  .beme-cam-quick-bar {
    top: 12px;
    bottom: 12px;
    left: 10px;
    right: auto;
    width: 48px;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .beme-cam-quick-icons {
    flex-direction: column !important;
    height: 82%;
    justify-content: space-between !important;
    align-items: center;
  }
  .beme-cam-bottom-dock {
    top: 0;
    bottom: 0;
    left: auto;
    right: 10px;
    width: auto;
    flex-direction: row;
    align-items: center;
    gap: 10px;
    padding-right: env(safe-area-inset-right, 0px);
  }
  .beme-cam-zoom-group {
    flex-direction: column !important;
    width: auto !important;
    padding: 0 !important;
    gap: 12px;
  }
  .beme-cam-zoom-pill {
    flex-direction: column-reverse !important;
  }
  .beme-cam-mode-strip {
    flex-direction: column-reverse !important;
    padding: 0 !important;
    gap: 6px !important;
  }
  .beme-cam-shutter-row {
    flex-direction: column-reverse !important;
    height: 82%;
    padding: 4px 0 !important;
    justify-content: space-between !important;
  }
}
`;


function ensureBaseStyles() {
  try {
    if (typeof document === 'undefined') return;
    if (document.getElementById('beme-base-styles')) return;
    const styleEl = document.createElement('style');
    styleEl.id = 'beme-base-styles';
    styleEl.textContent = BEME_BASE_CSS;
    document.head.appendChild(styleEl);
  } catch (e) {
    // Abaikan jika head tidak dapat dimodifikasi di lingkungan sandbox
  }
}

// ============================================================
// ERROR BOUNDARY UTAMA APLIKASI BE'ME
// ============================================================
class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage:
        (error && error.message) || 'Terjadi kesalahan pada tampilan aplikasi.',
    };
  }

  componentDidCatch(error) {
    console.error("[Be'me ErrorBoundary]", error);
  }

  handleReload = () => {
    try {
      window.location.reload();
    } catch (e) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] bg-slate-950 text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-sm w-full bg-slate-900 border border-slate-700 rounded-2xl p-6 text-center space-y-3 shadow-2xl">
            <h1 className="text-base font-extrabold">
              Terjadi Gangguan pada Be'me
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              {this.state.errorMessage}
            </p>
            <p className="text-[11px] text-emerald-400 font-semibold">
              Data foto proyek Anda tetap aman di penyimpanan lokal IndexedDB.
            </p>
            <button
              onClick={this.handleReload}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2.5 px-4 rounded-xl transition"
            >
              Muat Ulang Aplikasi
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ============================================================
// KONSTANTA & KONFIGURASI UTAMA BE'ME
// ============================================================
const STORAGE_KEY = 'beme_proyek_v2';
const LEGACY_STORAGE_KEYS = ['sitegrid_proyek_v2', 'snaptabel_proyek_v2'];

const DB_NAME = 'beme_offline_db';
const DB_VERSION = 1;
const IDB_STORES = {
  PROJECTS: 'projects',
  PHOTOS: 'photos',
  MEDIA: 'media',
  META: 'meta',
};
const BACKUP_SCHEMA = 'beme-backup-v1';

const PAPER_DIMENSIONS = {
  A4: { w: 210, h: 297, label: 'A4 (210 × 297 mm)' },
  F4: { w: 215, h: 330, label: 'F4 / Folio (215 × 330 mm)' },
};

const LAYOUT_PRESETS = {
  '2x2': { label: '2 × 2 Grid', cols: 2, perPage: 4, mode: 'grid', desc: '4 foto/hal (Standar)' },
  '2x3': { label: '2 × 3 Ringkas', cols: 2, perPage: 6, mode: 'grid', desc: '6 foto/hal (Hemat kertas)' },
  '1x2': { label: '1 × 2 Besar', cols: 1, perPage: 2, mode: 'grid', desc: '2 foto/hal (Detail jelas)' },
  lhp: { label: 'Baris LHP', cols: 1, perPage: 4, mode: 'table', desc: 'Tabel horizontal + uraian' },
};

const STATUS_STYLES = {
  OK: {
    bg: 'bg-emerald-100 dark:bg-emerald-950/70',
    text: 'text-emerald-700 dark:text-emerald-300',
    border: 'border-emerald-300 dark:border-emerald-700',
    solid: 'bg-emerald-600 text-white border-emerald-500',
    print: '#059669',
    printBg: '#ECFDF5',
  },
  Progres: {
    bg: 'bg-amber-100 dark:bg-amber-950/70',
    text: 'text-amber-800 dark:text-amber-300',
    border: 'border-amber-300 dark:border-amber-700',
    solid: 'bg-amber-500 text-slate-950 border-amber-400',
    print: '#B45309',
    printBg: '#FFFBEB',
  },
  NOK: {
    bg: 'bg-rose-100 dark:bg-rose-950/70',
    text: 'text-rose-700 dark:text-rose-300',
    border: 'border-rose-300 dark:border-rose-700',
    solid: 'bg-rose-600 text-white border-rose-500',
    print: '#BE123C',
    printBg: '#FFF1F2',
  },
};

const PHOTO_QUALITY_PRESETS = {
  hemat: { label: 'Hemat', maxW: 1024, quality: 0.78, hint: '1024px • ~120 KB' },
  standar: { label: 'Standar', maxW: 1280, quality: 0.85, hint: '1280px • ~250 KB' },
  tajam: { label: 'Tajam', maxW: 1920, quality: 0.91, hint: '1920px • ~500 KB' },
};

const ASPECT_RATIOS = {
  '4:3': { ratio: 4 / 3, css: '4 / 3', label: '4:3', hint: 'Pas PDF', simW: 800, simH: 600 },
  '16:9': { ratio: 16 / 9, css: '16 / 9', label: '16:9', hint: 'Lebar', simW: 800, simH: 450 },
  '1:1': { ratio: 1, css: '1 / 1', label: '1:1', hint: 'Persegi', simW: 700, simH: 700 },
  '3:4': { ratio: 3 / 4, css: '3 / 4', label: '3:4', hint: 'Portrait', simW: 600, simH: 800 },
  Full: { ratio: 9 / 16, css: null, label: 'Full', hint: 'Layar Penuh', simW: 720, simH: 1280 },
};

// ============================================================
// KOMPONEN DEFAULT EXPORT (PEMBUNGKUS ERROR BOUNDARY)
// ============================================================
export default function App() {
  useEffect(() => {
    ensureBaseStyles();
  }, []);

  return (
    <AppErrorBoundary>
      <BeMeApp />
    </AppErrorBoundary>
  );
}

// ============================================================
// KOMPONEN UTAMA APLIKASI: BE'ME
// ============================================================
function BeMeApp() {
  const initialSnapshotRef = useRef(null);
  if (initialSnapshotRef.current === null) {
    initialSnapshotRef.current = loadLegacyLocalStorageSnapshot();
  }

  // ---- State UI Global ----
  const [projects, setProjects] = useState(() => initialSnapshotRef.current.projects);
  const [activeProjectId, setActiveProjectId] = useState(() => projects[0]?.id || '');
  const [activeTab, setActiveTab] = useState('proyek');
  const [navOpen, setNavOpen] = useState(false);
  const [viewMode, setViewMode] = useState('phone');
  const [darkMode, setDarkMode] = useState(() => {
    if (IS_PROD_BUILD && typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });
  const [airplaneMode, setAirplaneMode] = useState(() =>
    IS_PROD_BUILD && typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [clockText, setClockText] = useState('20:30');
  const [toast, setToast] = useState(null);

  // ---- State Pencarian & Filter ----
  const [projectSearch, setProjectSearch] = useState('');
  const [gallerySearch, setGallerySearch] = useState('');
  const [galleryStatusFilter, setGalleryStatusFilter] = useState('Semua');
  const [showInfoBoardEditor, setShowInfoBoardEditor] = useState(true);

  // ---- State Modal ----
  const [projectModal, setProjectModal] = useState({ open: false, mode: 'create', draft: null });
  const [fullscreenPhoto, setFullscreenPhoto] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);

  // ---- State Tab Kamera ----
  const [camRatio, setCamRatio] = useState('4:3');
  const [camRatioOpen, setCamRatioOpen] = useState(false);
  const [camZoom, setCamZoom] = useState(1);
  const [camGrid, setCamGrid] = useState(true);
  const [camLevelOn, setCamLevelOn] = useState(true);
  const [camTiltDeg, setCamTiltDeg] = useState(0);
  const [camFlash, setCamFlash] = useState(false);
  const [camCaption, setCamCaption] = useState('');
  const [camArea, setCamArea] = useState('Area Kerja');
  const [camStatus, setCamStatus] = useState('OK');
  const [shutterFlash, setShutterFlash] = useState(false);

  // ---- State Kamera Live, Flip & Mirror ----
  const [camMode, setCamMode] = useState(() => (IS_PROD_BUILD ? 'live' : 'simulasi'));
  const [facingMode, setFacingMode] = useState('environment');
  const [isMirrored, setIsMirrored] = useState(false);
  const [isFlipping, setIsFlipping] = useState(false);
  const [camLiveError, setCamLiveError] = useState('');
  const [camStreamActive, setCamStreamActive] = useState(false);
  const [simSceneIdx, setSimSceneIdx] = useState(0);

  // ---- State Menu Pengaturan Kamera & HUD Ringkas ----
  const [camMenuOpen, setCamMenuOpen] = useState(false);
  const [camNoteOpen, setCamNoteOpen] = useState(false);
  const [camTimer, setCamTimer] = useState(0);
  const [camCountdown, setCamCountdown] = useState(0);
  const [camQuality, setCamQuality] = useState('standar');
  const [camAutoMirrorFront, setCamAutoMirrorFront] = useState(true);
  const [camAutoSelectPdf, setCamAutoSelectPdf] = useState(true);
  const [focusPoint, setFocusPoint] = useState(null);

  // ---- State Tab PDF ----
  const [pdfPaper, setPdfPaper] = useState('A4');
  const [pdfOrientation, setPdfOrientation] = useState('portrait');
  const [pdfOrientationOpen, setPdfOrientationOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [pdfLayout, setPdfLayout] = useState('2x2');
  const [pdfTitle, setPdfTitle] = useState('LAPORAN DOKUMENTASI FOTO PROYEK');
  const [pdfShowHeaderBoard, setPdfShowHeaderBoard] = useState(true);
  const [pdfShowStatus, setPdfShowStatus] = useState(true);
  const [pdfWatermarkOn, setPdfWatermarkOn] = useState(false);
  const [pdfWatermarkText, setPdfWatermarkText] = useState('DRAFT');
  const [pdfShowSign, setPdfShowSign] = useState(true);
  const [pdfSignLeftRole, setPdfSignLeftRole] = useState('Dibuat / Inspektor');
  const [pdfSignLeftName, setPdfSignLeftName] = useState('Rama Pratama');
  const [pdfSignRightRole, setPdfSignRightRole] = useState('Diperiksa / Pengawas');
  const [pdfSignRightName, setPdfSignRightName] = useState('Hendra Wijaya');

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const toastTimerRef = useRef(null);
  const countdownRef = useRef(null);
  const focusTimerRef = useRef(null);

  // ---- Refs Backend Offline (IndexedDB + Cache ObjectURL) ----
  const dbRef = useRef(null);
  const dbModeRef = useRef('initializing');
  const dbInitPromiseRef = useRef(null);
  const idbReadyRef = useRef(false);
  const dirtyBeforeHydrateRef = useRef(false);
  const blobCacheRef = useRef(new Map());
  const prefTimerRef = useRef(null);
  const activeProjectRef = useRef(null);
  const cameraReqIdRef = useRef(0);
  const executeCaptureRef = useRef(null);
  const latestDataRef = useRef({
    projects: initialSnapshotRef.current.projects,
    activeProjectId: '',
  });

  function registerCachedPhotoUrl(photoId, blob, mimeType = 'image/jpeg') {
    if (!photoId || !blob) return '';
    try {
      const existing = blobCacheRef.current.get(photoId);
      if (existing && existing.objectUrl) {
        try {
          URL.revokeObjectURL(existing.objectUrl);
        } catch (e) {}
      }
      const objectUrl = URL.createObjectURL(blob);
      blobCacheRef.current.set(photoId, {
        objectUrl,
        sizeBytes: blob.size || 0,
        mimeType: blob.type || mimeType,
      });
      return objectUrl;
    } catch (e) {
      return '';
    }
  }

  function scheduleRevokePhotoIds(photoIds, delayMs = 400) {
    if (!Array.isArray(photoIds) || photoIds.length === 0) return;
    const toRevoke = [];
    photoIds.forEach((id) => {
      const entry = blobCacheRef.current.get(id);
      if (entry && entry.objectUrl) {
        toRevoke.push(entry.objectUrl);
        blobCacheRef.current.delete(id);
      }
    });
    if (toRevoke.length === 0) return;
    setTimeout(() => {
      toRevoke.forEach((url) => {
        try {
          URL.revokeObjectURL(url);
        } catch (e) {}
      });
    }, delayMs);
  }

  useEffect(() => {
    const syncClock = () => {
      const now = new Date();
      setClockText(
        `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      );
    };
    syncClock();
    const timer = setInterval(syncClock, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!IS_PROD_BUILD || typeof window === 'undefined') return;
    const handleOnline = () => setAirplaneMode(false);
    const handleOffline = () => setAirplaneMode(true);
    setAirplaneMode(!navigator.onLine);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    let mq = null;
    const handleThemeChange = (ev) => setDarkMode(ev.matches);
    if (window.matchMedia) {
      mq = window.matchMedia('(prefers-color-scheme: dark)');
      setDarkMode(mq.matches);
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', handleThemeChange);
      } else if (typeof mq.addListener === 'function') {
        mq.addListener(handleThemeChange);
      }
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (mq) {
        if (typeof mq.removeEventListener === 'function') {
          mq.removeEventListener('change', handleThemeChange);
        } else if (typeof mq.removeListener === 'function') {
          mq.removeListener(handleThemeChange);
        }
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let resolveDbInit = null;
    dbInitPromiseRef.current = new Promise((resolve) => {
      resolveDbInit = resolve;
    });

    async function initOfflineBackend() {
      try {
        const db = await openBeMeDatabase();
        if (cancelled) {
          try {
            db.close();
          } catch (e) {}
          return;
        }
        dbRef.current = db;
        dbModeRef.current = 'indexeddb';
        idbReadyRef.current = true;
        BeMeDB.requestPersistentStorage().catch(() => {});

        const existingCount = await BeMeDB.countProjects(db);
        if (cancelled) return;

        if (existingCount > 0) {
          const loaded = await BeMeDB.loadAllProjects(db, (photoId, blob, mimeType) =>
            registerCachedPhotoUrl(photoId, blob, mimeType)
          );
          if (cancelled) return;

          if (!dirtyBeforeHydrateRef.current && loaded.projects.length > 0) {
            setProjects(loaded.projects);
            const savedActiveId = loaded.meta.active_project_id;
            if (savedActiveId && loaded.projects.some((p) => p.id === savedActiveId)) {
              setActiveProjectId(savedActiveId);
            } else {
              setActiveProjectId(loaded.projects[0].id);
            }
            const camPref = loaded.meta.camera_settings;
            if (camPref && typeof camPref === 'object') {
              if (camPref.camRatio && ASPECT_RATIOS[camPref.camRatio]) setCamRatio(camPref.camRatio);
              if (camPref.camQuality && PHOTO_QUALITY_PRESETS[camPref.camQuality]) {
                setCamQuality(camPref.camQuality);
              }
              if (typeof camPref.camGrid === 'boolean') setCamGrid(camPref.camGrid);
              if (typeof camPref.camLevelOn === 'boolean') setCamLevelOn(camPref.camLevelOn);
              if (typeof camPref.camAutoMirrorFront === 'boolean') {
                setCamAutoMirrorFront(camPref.camAutoMirrorFront);
              }
              if (typeof camPref.camAutoSelectPdf === 'boolean') {
                setCamAutoSelectPdf(camPref.camAutoSelectPdf);
              }
            }
            const pdfPref = loaded.meta.pdf_settings;
            if (pdfPref && typeof pdfPref === 'object') {
              if (pdfPref.pdfPaper && PAPER_DIMENSIONS[pdfPref.pdfPaper]) {
                setPdfPaper(pdfPref.pdfPaper);
              }
              if (pdfPref.pdfOrientation === 'portrait' || pdfPref.pdfOrientation === 'landscape') {
                setPdfOrientation(pdfPref.pdfOrientation);
              }
              if (pdfPref.pdfLayout && LAYOUT_PRESETS[pdfPref.pdfLayout]) {
                setPdfLayout(pdfPref.pdfLayout);
              }
              if (typeof pdfPref.pdfTitle === 'string') setPdfTitle(pdfPref.pdfTitle);
              if (typeof pdfPref.pdfShowHeaderBoard === 'boolean') {
                setPdfShowHeaderBoard(pdfPref.pdfShowHeaderBoard);
              }
              if (typeof pdfPref.pdfShowStatus === 'boolean') {
                setPdfShowStatus(pdfPref.pdfShowStatus);
              }
              if (typeof pdfPref.pdfShowSign === 'boolean') setPdfShowSign(pdfPref.pdfShowSign);
              if (typeof pdfPref.pdfSignLeftRole === 'string') {
                setPdfSignLeftRole(pdfPref.pdfSignLeftRole);
              }
              if (typeof pdfPref.pdfSignLeftName === 'string') {
                setPdfSignLeftName(pdfPref.pdfSignLeftName);
              }
              if (typeof pdfPref.pdfSignRightRole === 'string') {
                setPdfSignRightRole(pdfPref.pdfSignRightRole);
              }
              if (typeof pdfPref.pdfSignRightName === 'string') {
                setPdfSignRightName(pdfPref.pdfSignRightName);
              }
            }
          }
        } else {
          const sourceProjects =
            latestDataRef.current.projects || initialSnapshotRef.current.projects;
          const hadLegacy = initialSnapshotRef.current.fromLegacy;
          const migrated = await BeMeDB.replaceAllProjects(db, sourceProjects, {
            clearFirst: false,
            markMigrated: true,
            createUrl: (photoId, blob, mimeType) =>
              registerCachedPhotoUrl(photoId, blob, mimeType),
          });
          if (cancelled) return;

          if (!dirtyBeforeHydrateRef.current && migrated.projects.length > 0) {
            setProjects(migrated.projects);
          }

          if (hadLegacy) {
            const verifyCount = await BeMeDB.countProjects(db);
            if (verifyCount === sourceProjects.length) {
              try {
                localStorage.removeItem(STORAGE_KEY);
                LEGACY_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
              } catch (e) {}
              showToast(`Backend lokal aktif: ${migrated.totalPhotos} foto dimigrasikan ke IndexedDB`);
            }
          }
        }
      } catch (err) {
        if (cancelled) return;
        dbModeRef.current = 'localStorage-fallback';
        idbReadyRef.current = false;
        showToast('IndexedDB tidak tersedia — memakai penyimpanan cadangan lokal');
      } finally {
        if (resolveDbInit) resolveDbInit();
      }
    }

    initOfflineBackend();

    return () => {
      cancelled = true;
      const cache = blobCacheRef.current;
      cache.forEach((entry) => {
        try {
          if (entry && entry.objectUrl) URL.revokeObjectURL(entry.objectUrl);
        } catch (e) {}
      });
      cache.clear();
      if (dbRef.current) {
        try {
          dbRef.current.close();
        } catch (e) {}
        dbRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    latestDataRef.current = { projects, activeProjectId };
    if (dbModeRef.current !== 'localStorage-fallback') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch (e) {
      if (e && e.name === 'QuotaExceededError') {
        showToast('Memori lokal penuh — hapus beberapa foto lama');
      }
    }
  }, [projects, activeProjectId]);

  useEffect(() => {
    if (!idbReadyRef.current || !dbRef.current || dbModeRef.current !== 'indexeddb') return;
    if (prefTimerRef.current) clearTimeout(prefTimerRef.current);
    prefTimerRef.current = setTimeout(() => {
      const db = dbRef.current;
      if (!db) return;
      BeMeDB.putMeta(db, 'active_project_id', activeProjectId).catch(() => {});
      BeMeDB.putMeta(db, 'camera_settings', {
        camRatio,
        camQuality,
        camGrid,
        camLevelOn,
        camAutoMirrorFront,
        camAutoSelectPdf,
      }).catch(() => {});
      BeMeDB.putMeta(db, 'pdf_settings', {
        pdfPaper,
        pdfOrientation,
        pdfLayout,
        pdfTitle,
        pdfShowHeaderBoard,
        pdfShowStatus,
        pdfShowSign,
        pdfSignLeftRole,
        pdfSignLeftName,
        pdfSignRightRole,
        pdfSignRightName,
      }).catch(() => {});
    }, 220);
  }, [
    activeProjectId,
    camRatio,
    camQuality,
    camGrid,
    camLevelOn,
    camAutoMirrorFront,
    camAutoSelectPdf,
    pdfPaper,
    pdfOrientation,
    pdfLayout,
    pdfTitle,
    pdfShowHeaderBoard,
    pdfShowStatus,
    pdfShowSign,
    pdfSignLeftRole,
    pdfSignLeftName,
    pdfSignRightRole,
    pdfSignRightName,
  ]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.BeMeBackend = {
      getEngine: () => dbModeRef.current,
      getStats: () => BeMeDB.getStorageStats(dbRef.current, latestDataRef.current.projects),
      requestPersist: () => BeMeDB.requestPersistentStorage(),
      clearOrphanBlobs: () => BeMeDB.clearOrphanBlobs(dbRef.current),
      exportBackup: () =>
        BeMeDB.exportBackup(dbRef.current, latestDataRef.current.projects, {
          active_project_id: latestDataRef.current.activeProjectId,
        }),
      downloadBackupFile: async () => {
        const payload = await BeMeDB.exportBackup(
          dbRef.current,
          latestDataRef.current.projects,
          { active_project_id: latestDataRef.current.activeProjectId }
        );
        const json = JSON.stringify(payload);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const stamp = new Date().toISOString().slice(0, 10);
        const a = document.createElement('a');
        a.href = url;
        a.download = `beme-backup-${stamp}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => {
          try {
            URL.revokeObjectURL(url);
          } catch (e) {}
        }, 1500);
        showToast(`Backup JSON diunduh (${formatBytes(blob.size)})`);
        return payload.stats;
      },
      importBackup: async (payloadOrJson) => {
        const parsed =
          typeof payloadOrJson === 'string' ? JSON.parse(payloadOrJson) : payloadOrJson;
        BeMeDB.validateBackupPayload(parsed);
        dirtyBeforeHydrateRef.current = true;
        const oldPhotoIds = Array.from(blobCacheRef.current.keys());
        const newCacheEntries = [];
        const createUrl = (photoId, blob, mimeType) => {
          const objectUrl = URL.createObjectURL(blob);
          newCacheEntries.push({
            photoId,
            objectUrl,
            sizeBytes: blob.size || 0,
            mimeType: blob.type || mimeType,
          });
          return objectUrl;
        };
        if (dbRef.current && dbModeRef.current === 'indexeddb') {
          let res;
          try {
            res = await BeMeDB.replaceAllProjects(dbRef.current, parsed.projects, {
              clearFirst: true,
              markMigrated: true,
              createUrl,
            });
          } catch (err) {
            newCacheEntries.forEach((entry) => {
              try {
                if (entry && entry.objectUrl) URL.revokeObjectURL(entry.objectUrl);
              } catch (e) {}
            });
            throw err;
          }
          const oldUrls = Array.from(blobCacheRef.current.values()).map((v) => v.objectUrl);
          blobCacheRef.current = new Map(newCacheEntries.map((e) => [e.photoId, e]));
          latestDataRef.current = {
            projects: res.projects,
            activeProjectId: res.projects[0]?.id || '',
          };
          setProjects(res.projects);
          setActiveProjectId(res.projects[0]?.id || '');
          setTimeout(() => {
            oldUrls.forEach((u) => {
              try {
                URL.revokeObjectURL(u);
              } catch (e) {}
            });
          }, 500);
          showToast(`Backup dipulihkan: ${res.projects.length} proyek, ${res.totalPhotos} foto`);
          return res;
        }
        latestDataRef.current = {
          projects: parsed.projects,
          activeProjectId: parsed.projects[0]?.id || '',
        };
        setProjects(parsed.projects);
        setActiveProjectId(parsed.projects[0]?.id || '');
        scheduleRevokePhotoIds(oldPhotoIds, 500);
        showToast(`Backup dimuat (mode cadangan): ${parsed.projects.length} proyek`);
        return { projects: parsed.projects };
      },
    };
    return () => {
      try {
        delete window.BeMeBackend;
      } catch (e) {}
    };
  }, []);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || projects[0] || null,
    [projects, activeProjectId]
  );
  activeProjectRef.current = activeProject;

  function showToast(msg) {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2400);
  }

  function handleExportWord() {
    if (selectedPdfPhotos.length === 0) {
      showToast('Pilih minimal 1 foto di tab Galeri dulu');
      return;
    }
    const root = document.querySelector('.pdf-print-root');
    if (!root) {
      showToast('Pratinjau PDF belum siap');
      return;
    }
    const docHtml =
      '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' +
      pdfTitle +
      '</title></head><body>' +
      root.innerHTML +
      '</body></html>';
    const blob = new Blob([docHtml], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `beme-word-${new Date().toISOString().slice(0, 10)}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => {
      try {
        URL.revokeObjectURL(url);
      } catch (e) {}
    }, 1500);
    showToast('Cetak Word diunduh');
  }

  function updateActiveProject(patch) {
    const current = activeProjectRef.current;
    if (!current) return;
    dirtyBeforeHydrateRef.current = true;
    const targetId = current.id;
    setProjects((prev) =>
      prev.map((p) => (p.id === targetId ? { ...p, ...patch } : p))
    );
    if (dbRef.current && dbModeRef.current === 'indexeddb') {
      const { photos, ...metaPatch } = patch;
      if (Object.keys(metaPatch).length > 0) {
        BeMeDB.patchProjectMeta(dbRef.current, targetId, metaPatch).catch(() => {});
      }
      if (Array.isArray(photos)) {
        BeMeDB.updateProjectPhotoIds(
          dbRef.current,
          targetId,
          photos.map((ph) => ph.id)
        ).catch(() => {});
      }
    }
  }

  function stopCameraStream() {
    cameraReqIdRef.current += 1;
    if (streamRef.current) {
      try {
        streamRef.current.getTracks().forEach((track) => track.stop());
      } catch (e) {}
      streamRef.current = null;
    }
    if (videoRef.current) {
      try {
        videoRef.current.srcObject = null;
      } catch (e) {}
    }
    setCamStreamActive(false);
  }

  async function startCameraStream(targetFacing = 'environment') {
    stopCameraStream();
    const reqId = cameraReqIdRef.current;
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCamLiveError('Kamera Live tidak didukung di browser/sandbox ini — beralih ke mode SIM.');
      setCamMode('simulasi');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: targetFacing },
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });

      if (reqId !== cameraReqIdRef.current || !videoRef.current) {
        try {
          stream.getTracks().forEach((track) => track.stop());
        } catch (e) {}
        return;
      }

      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      if (typeof videoRef.current.play === 'function') {
        await videoRef.current.play().catch(() => {});
      }
      if (reqId !== cameraReqIdRef.current) return;
      setCamLiveError('');
      setCamStreamActive(true);
    } catch (err) {
      if (reqId !== cameraReqIdRef.current) return;
      setCamStreamActive(false);
      const isDenied =
        err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError');
      setCamLiveError(
        isDenied
          ? 'Izin kamera ditolak — beralih ke mode SIM.'
          : 'Kamera Live tidak tersedia — beralih ke mode SIM.'
      );
      setCamMode('simulasi');
    }
  }

  useEffect(() => {
    if (activeTab === 'kamera' && camMode === 'live') {
      startCameraStream(facingMode);
    } else {
      stopCameraStream();
    }
    return () => {
      stopCameraStream();
    };
  }, [activeTab, camMode, facingMode]);

  useEffect(() => {
    if (activeTab !== 'kamera' || !camLevelOn) return;
    if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) return;
    const handleMotion = (ev) => {
      try {
        const g = ev.accelerationIncludingGravity;
        if (!g || typeof g.x !== 'number' || typeof g.y !== 'number') return;
        const planarMag = Math.hypot(g.x, g.y);
        if (planarMag < 2.5) return;

        const scrAngle =
          ((window.screen &&
            window.screen.orientation &&
            typeof window.screen.orientation.angle === 'number'
            ? window.screen.orientation.angle
            : typeof window.orientation === 'number'
            ? window.orientation
            : 0) %
            360 +
            360) %
          360;

        let rx = g.x;
        let ry = g.y;
        if (scrAngle === 90) {
          rx = -g.y;
          ry = g.x;
        } else if (scrAngle === 180) {
          rx = -g.x;
          ry = -g.y;
        } else if (scrAngle === 270) {
          rx = g.y;
          ry = -g.x;
        }

        const angleDeg = (Math.atan2(rx, ry) * 180) / Math.PI;
        if (Number.isNaN(angleDeg)) return;
        const clamped = Math.max(-25, Math.min(25, Math.round(angleDeg)));
        setCamTiltDeg(clamped);
      } catch (err) {}
    };
    try {
      window.addEventListener('devicemotion', handleMotion, true);
    } catch (err) {}
    return () => {
      try {
        window.removeEventListener('devicemotion', handleMotion, true);
      } catch (err) {}
    };
  }, [activeTab, camLevelOn]);

  useEffect(() => {
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (prefTimerRef.current) clearTimeout(prefTimerRef.current);
    };
  }, []);

  function cancelCameraCountdown() {
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
    setCamCountdown(0);
  }

  function handleFlipCamera() {
    setIsFlipping(true);
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextFacing);
    if (camAutoMirrorFront) {
      setIsMirrored(nextFacing === 'user');
    }
    showToast(
      nextFacing === 'user'
        ? `Kamera Depan aktif${camAutoMirrorFront ? ' (Mirror otomatis ON)' : ''}`
        : 'Kamera Belakang aktif'
    );
    setTimeout(() => setIsFlipping(false), 320);
  }

  async function handleToggleFlash() {
    const next = !camFlash;
    setCamFlash(next);
    if (camMode === 'live' && streamRef.current) {
      try {
        const track = streamRef.current.getVideoTracks()[0];
        if (track && typeof track.getCapabilities === 'function') {
          const caps = track.getCapabilities();
          if (caps && caps.torch) {
            await track.applyConstraints({ advanced: [{ torch: next }] });
          }
        }
      } catch (e) {}
    }
    showToast(next ? 'Flash / Cahaya bantu ON' : 'Flash OFF');
  }

  function handleViewfinderTap(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(8, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100));
    setFocusPoint({ x, y });
    if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    focusTimerRef.current = setTimeout(() => setFocusPoint(null), 900);
  }

  function openCreateProjectModal() {
    const today = new Date().toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    setProjectModal({
      open: true,
      mode: 'create',
      draft: {
        name: '',
        client: '',
        location: '',
        date: today,
        description: '',
        docNo: `LHP/${new Date().getFullYear()}/${String(projects.length + 1).padStart(3, '0')}`,
        stampStyle: 'bottom-left',
      },
    });
  }

  function openEditProjectModal(prj) {
    setProjectModal({
      open: true,
      mode: 'edit',
      draft: {
        id: prj.id,
        name: prj.name,
        client: prj.client || '',
        location: prj.location || '',
        date: prj.date || '',
        description: prj.description || '',
        docNo: prj.docNo || '',
        stampStyle: prj.stampStyle || 'bottom-left',
      },
    });
  }

  function saveProjectModal() {
    const d = projectModal.draft;
    if (!d || !d.name.trim()) {
      showToast('Nama proyek wajib diisi');
      return;
    }
    dirtyBeforeHydrateRef.current = true;
    if (projectModal.mode === 'create') {
      const currentList = latestDataRef.current.projects || projects;
      const newPrj = {
        id: `prj-${Date.now()}`,
        name: d.name.trim(),
        client: d.client.trim() || 'Internal',
        location: d.location.trim() || 'Lokasi Lapangan',
        date: d.date.trim() || 'Hari ini',
        description: d.description.trim() || 'Dokumentasi visual pekerjaan.',
        docNo: d.docNo.trim() || 'LHP-001',
        stampStyle: d.stampStyle || 'bottom-left',
        photos: [],
      };
      const next = [newPrj, ...currentList];
      latestDataRef.current = { projects: next, activeProjectId: newPrj.id };
      setProjects(next);
      setActiveProjectId(newPrj.id);
      if (dbRef.current && dbModeRef.current === 'indexeddb') {
        BeMeDB.putProjectRecord(dbRef.current, newPrj, []).catch(() => {});
        BeMeDB.putMeta(dbRef.current, 'project_order', next.map((p) => p.id)).catch(() => {});
      }
      setProjectModal({ open: false, mode: 'create', draft: null });
      showToast(`Proyek "${newPrj.name}" dibuat`);
    } else {
      const metaPatch = {
        name: d.name.trim(),
        client: d.client.trim(),
        location: d.location.trim(),
        date: d.date.trim(),
        description: d.description.trim(),
        docNo: d.docNo.trim(),
        stampStyle: d.stampStyle,
      };
      setProjects((prev) =>
        prev.map((p) => (p.id === d.id ? { ...p, ...metaPatch } : p))
      );
      if (dbRef.current && dbModeRef.current === 'indexeddb') {
        BeMeDB.patchProjectMeta(dbRef.current, d.id, metaPatch).catch(() => {});
      }
      setProjectModal({ open: false, mode: 'edit', draft: null });
      showToast('Data proyek diperbarui');
    }
  }

  function requestDeleteProject(prj) {
    setConfirmDialog({
      title: 'Hapus Proyek?',
      message: `Proyek "${prj.name}" beserta ${prj.photos.length} foto di dalamnya akan dihapus dari penyimpanan lokal.`,
      confirmLabel: 'Hapus Proyek',
      onConfirm: () => {
        dirtyBeforeHydrateRef.current = true;
        const deletedPhotoIds = (prj.photos || []).map((ph) => ph.id);
        const currentList = latestDataRef.current.projects || projects;
        const currentActiveId = latestDataRef.current.activeProjectId || activeProjectId;
        const next = currentList.filter((p) => p.id !== prj.id);
        const isDeletingActive = currentActiveId === prj.id;
        const nextActiveId = isDeletingActive ? next[0]?.id || '' : currentActiveId;

        latestDataRef.current = { projects: next, activeProjectId: nextActiveId };
        setProjects(next);
        if (isDeletingActive) {
          setActiveProjectId(nextActiveId);
        }
        if (dbRef.current && dbModeRef.current === 'indexeddb') {
          BeMeDB.deleteProject(dbRef.current, prj.id).catch(() => {});
          BeMeDB.putMeta(dbRef.current, 'project_order', next.map((p) => p.id)).catch(() => {});
        }
        scheduleRevokePhotoIds(deletedPhotoIds, 400);
        if (fullscreenPhoto && deletedPhotoIds.includes(fullscreenPhoto.id)) {
          setFullscreenPhoto(null);
        }
        setConfirmDialog(null);
        showToast('Proyek dihapus');
      },
    });
  }

  function requestResetAll() {
    setConfirmDialog({
      title: 'Reset Data Contoh?',
      message: 'Semua perubahan lokal akan dikembalikan ke 3 proyek contoh awal.',
      confirmLabel: 'Reset Data',
      onConfirm: async () => {
        dirtyBeforeHydrateRef.current = true;
        const seeded = buildSeedProjects();
        try {
          localStorage.removeItem(STORAGE_KEY);
          LEGACY_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
        } catch (e) {}

        if (dbRef.current && dbModeRef.current === 'indexeddb') {
          try {
            const oldUrls = Array.from(blobCacheRef.current.values()).map((v) => v.objectUrl);
            const newEntries = [];
            const res = await BeMeDB.replaceAllProjects(dbRef.current, seeded, {
              clearFirst: true,
              markMigrated: true,
              createUrl: (photoId, blob, mimeType) => {
                const objectUrl = URL.createObjectURL(blob);
                newEntries.push({
                  photoId,
                  objectUrl,
                  sizeBytes: blob.size || 0,
                  mimeType: blob.type || mimeType,
                });
                return objectUrl;
              },
            });
            blobCacheRef.current = new Map(newEntries.map((e) => [e.photoId, e]));
            latestDataRef.current = {
              projects: res.projects,
              activeProjectId: res.projects[0]?.id || '',
            };
            setProjects(res.projects);
            setActiveProjectId(res.projects[0]?.id || '');
            setFullscreenPhoto(null);
            setProjectSearch('');
            setGallerySearch('');
            setGalleryStatusFilter('Semua');
            setTimeout(() => {
              oldUrls.forEach((u) => {
                try {
                  URL.revokeObjectURL(u);
                } catch (e) {}
              });
            }, 500);
            setConfirmDialog(null);
            showToast('Data contoh berhasil dikembalikan ke IndexedDB');
            return;
          } catch (e) {
            showToast('Gagal mereset IndexedDB — memuat ulang seed di memori');
          }
        }

        latestDataRef.current = {
          projects: seeded,
          activeProjectId: seeded[0].id,
        };
        setProjects(seeded);
        setActiveProjectId(seeded[0].id);
        setFullscreenPhoto(null);
        setProjectSearch('');
        setGallerySearch('');
        setGalleryStatusFilter('Semua');
        setConfirmDialog(null);
        showToast('Data contoh berhasil dikembalikan');
      },
    });
  }

  async function executeCapture() {
    if (dbModeRef.current === 'initializing' && dbInitPromiseRef.current) {
      await dbInitPromiseRef.current.catch(() => {});
    }
    const targetProject = activeProjectRef.current;
    if (!targetProject) {
      showToast('Buat atau pilih proyek dulu');
      return;
    }
    dirtyBeforeHydrateRef.current = true;
    setShutterFlash(true);
    setTimeout(() => setShutterFlash(false), 180);

    const now = new Date();
    const ts = `${now.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })}, ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const camLabel = facingMode === 'user' ? 'Depan' : 'Belakang';
    const qCfg = PHOTO_QUALITY_PRESETS[camQuality] || PHOTO_QUALITY_PRESETS.standar;
    const caption =
      camCaption.trim() ||
      (facingMode === 'user'
        ? `Selfie Inspektor #${targetProject.photos.length + 1}`
        : `Dokumentasi #${targetProject.photos.length + 1}`);

    let capturedBlob = null;
    let fallbackDataUrl = '';

    try {
      if (
        camMode === 'live' &&
        camStreamActive &&
        videoRef.current &&
        videoRef.current.videoWidth > 0
      ) {
        const video = videoRef.current;
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        const targetRatio = (ASPECT_RATIOS[camRatio] || ASPECT_RATIOS['4:3']).ratio;
        const srcRatio = vw / vh;
        let cropW = vw;
        let cropH = vh;
        if (srcRatio > targetRatio) {
          cropW = vh * targetRatio;
        } else if (srcRatio < targetRatio) {
          cropH = vw / targetRatio;
        }
        const safeZoom = Math.max(1, Number(camZoom) || 1);
        const sw = Math.max(1, Math.round(cropW / safeZoom));
        const sh = Math.max(1, Math.round(cropH / safeZoom));
        const sx = Math.round((vw - sw) / 2);
        const sy = Math.round((vh - sh) / 2);
        const outW = Math.min(sw, qCfg.maxW);
        const outH = Math.max(1, Math.round((outW / sw) * sh));

        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');

        if (isMirrored) {
          ctx.save();
          ctx.translate(outW, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(video, sx, sy, sw, sh, 0, 0, outW, outH);
          ctx.restore();
        } else {
          ctx.drawImage(video, sx, sy, sw, sh, 0, 0, outW, outH);
        }

        if (targetProject.stampStyle && targetProject.stampStyle !== 'off') {
          burnInfoBoardOnCanvas(ctx, outW, outH, {
            projectName: targetProject.name,
            location: targetProject.location,
            date: ts,
            description: targetProject.description,
            style: targetProject.stampStyle,
          });
        }

        if (dbRef.current && dbModeRef.current === 'indexeddb') {
          capturedBlob = await canvasToBlobSafe(canvas, 'image/jpeg', qCfg.quality);
        } else {
          fallbackDataUrl = canvas.toDataURL('image/jpeg', qCfg.quality);
        }
      } else {
        const backScenes = [
          'panel',
          'compressor',
          'cable',
          'meter',
          'hook',
          'cctv',
          'building',
          'crane',
        ];
        const scene =
          facingMode === 'user' ? 'selfie' : backScenes[simSceneIdx % backScenes.length];
        setSimSceneIdx((i) => i + 1);

        const info = {
          projectName: targetProject.name,
          location: targetProject.location,
          date: ts,
          description: targetProject.description,
          style: targetProject.stampStyle,
        };
        const opts = {
          mirrored: isMirrored,
          aspectRatio: camRatio,
          zoom: camZoom,
          quality: qCfg.quality,
        };

        if (dbRef.current && dbModeRef.current === 'indexeddb') {
          capturedBlob = await createTechnicalSceneBlob(scene, caption, info, opts);
        } else {
          fallbackDataUrl = createTechnicalSceneDataUrl(scene, caption, info, opts);
        }
      }
    } catch (err) {
      showToast('Gagal mengambil gambar dari kamera');
      return;
    }

    const photoId = `p-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const useIdb = Boolean(capturedBlob && dbRef.current && dbModeRef.current === 'indexeddb');
    const displayUrl = useIdb
      ? registerCachedPhotoUrl(photoId, capturedBlob, capturedBlob.type || 'image/jpeg')
      : fallbackDataUrl;

    const photoMeta = {
      id: photoId,
      projectId: targetProject.id,
      caption,
      area: camArea.trim() || 'Area Kerja',
      status: camStatus,
      timestamp: ts,
      selected: camAutoSelectPdf,
      stamped: targetProject.stampStyle !== 'off',
      cameraFacing: camLabel,
      mirrored: isMirrored,
      sizeBytes: useIdb ? capturedBlob.size : fallbackDataUrl.length,
      mimeType: useIdb ? capturedBlob.type || 'image/jpeg' : 'image/jpeg',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const newPhoto = { ...photoMeta, url: displayUrl };

    setProjects((prev) =>
      prev.map((p) =>
        p.id === targetProject.id ? { ...p, photos: [newPhoto, ...p.photos] } : p
      )
    );

    if (useIdb) {
      BeMeDB.putPhotosBatch(dbRef.current, targetProject.id, [
        { photoMeta, blob: capturedBlob },
      ]).catch(() => showToast('Peringatan: gagal menulis foto ke IndexedDB'));
    }

    setCamCaption('');
    showToast(
      `Tersimpan (${camLabel} • ${camRatio}${camZoom > 1 ? ` • ${camZoom}x` : ''} • ${
        qCfg.label
      }${useIdb ? ` • ${formatBytes(capturedBlob.size)}` : ''}${isMirrored ? ' • Mirror' : ''})`
    );
  }
  executeCaptureRef.current = executeCapture;

  function handleCaptureShutter() {
    if (!activeProject) {
      showToast('Buat atau pilih proyek dulu');
      return;
    }
    if (camCountdown > 0) {
      cancelCameraCountdown();
      showToast('Timer jepret dibatalkan');
      return;
    }
    if (camTimer > 0) {
      setCamCountdown(camTimer);
      let left = camTimer;
      countdownRef.current = setInterval(() => {
        left -= 1;
        if (left <= 0) {
          cancelCameraCountdown();
          if (executeCaptureRef.current) executeCaptureRef.current();
        } else {
          setCamCountdown(left);
        }
      }, 1000);
      return;
    }
    executeCapture();
  }

  async function handleRealCameraUpload(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    if (dbModeRef.current === 'initializing' && dbInitPromiseRef.current) {
      await dbInitPromiseRef.current.catch(() => {});
    }
    const targetProject = activeProjectRef.current;
    if (!targetProject) return;
    dirtyBeforeHydrateRef.current = true;

    const now = new Date();
    const ts = `${now.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })}, ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const camLabel = facingMode === 'user' ? 'Depan' : 'Belakang';
    const qCfg = PHOTO_QUALITY_PRESETS[camQuality] || PHOTO_QUALITY_PRESETS.standar;
    const useIdb = Boolean(dbRef.current && dbModeRef.current === 'indexeddb');

    const added = [];
    const batchForDb = [];
    for (let i = 0; i < files.length; i++) {
      try {
        const info = {
          projectName: targetProject.name,
          location: targetProject.location,
          date: ts,
          description: targetProject.description,
          style: targetProject.stampStyle,
        };
        const photoId = `p-${Date.now()}-${i}-${Math.floor(Math.random() * 1000)}`;
        let displayUrl = '';
        let sizeBytes = 0;
        let mimeType = 'image/jpeg';

        if (useIdb) {
          const result = await processRealImageFileToBlob(files[i], info, {
            mirrored: isMirrored,
            maxW: qCfg.maxW,
            quality: qCfg.quality,
          });
          sizeBytes = result.sizeBytes;
          mimeType = result.mimeType;
          displayUrl = registerCachedPhotoUrl(photoId, result.blob, mimeType);
          const photoMeta = {
            id: photoId,
            projectId: targetProject.id,
            caption: camCaption.trim() || files[i].name.replace(/\.[^.]+$/, ''),
            area: camArea.trim() || 'Lapangan',
            status: camStatus,
            timestamp: ts,
            selected: camAutoSelectPdf,
            stamped: targetProject.stampStyle !== 'off',
            cameraFacing: camLabel,
            mirrored: isMirrored,
            sizeBytes,
            mimeType,
            createdAt: Date.now() + i,
            updatedAt: Date.now() + i,
          };
          batchForDb.push({ photoMeta, blob: result.blob });
          added.push({ ...photoMeta, url: displayUrl });
        } else {
          const compressedUrl = await processRealImageFile(files[i], info, {
            mirrored: isMirrored,
            maxW: qCfg.maxW,
            quality: qCfg.quality,
          });
          added.push({
            id: photoId,
            projectId: targetProject.id,
            caption: camCaption.trim() || files[i].name.replace(/\.[^.]+$/, ''),
            area: camArea.trim() || 'Lapangan',
            status: camStatus,
            timestamp: ts,
            selected: camAutoSelectPdf,
            stamped: targetProject.stampStyle !== 'off',
            cameraFacing: camLabel,
            mirrored: isMirrored,
            sizeBytes: compressedUrl.length,
            mimeType,
            url: compressedUrl,
          });
        }
      } catch (err) {
        showToast('Gagal memproses salah satu gambar.');
      }
    }

    if (added.length) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === targetProject.id ? { ...p, photos: [...added, ...p.photos] } : p
        )
      );
      if (useIdb && batchForDb.length > 0) {
        BeMeDB.putPhotosBatch(dbRef.current, targetProject.id, batchForDb).catch(() =>
          showToast('Peringatan: sebagian foto gagal ditulis ke IndexedDB')
        );
      }
      setCamCaption('');
      showToast(`${added.length} foto asli tersimpan (${qCfg.label})`);
    }
    e.target.value = '';
  }

  function togglePhotoSelected(photoId) {
    const current = activeProjectRef.current;
    if (!current) return;
    dirtyBeforeHydrateRef.current = true;
    const found = current.photos.find((ph) => ph.id === photoId);
    const nextSelected = found ? !found.selected : true;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === current.id
          ? {
              ...p,
              photos: p.photos.map((ph) =>
                ph.id === photoId ? { ...ph, selected: nextSelected } : ph
              ),
            }
          : p
      )
    );
    if (fullscreenPhoto && fullscreenPhoto.id === photoId) {
      setFullscreenPhoto((prev) => (prev ? { ...prev, selected: nextSelected } : prev));
    }
    if (dbRef.current && dbModeRef.current === 'indexeddb') {
      BeMeDB.patchPhotoMeta(dbRef.current, photoId, { selected: nextSelected }).catch(() => {});
    }
  }

  function setAllPhotosSelected(val) {
    const current = activeProjectRef.current;
    if (!current) return;
    dirtyBeforeHydrateRef.current = true;
    const ids = current.photos.map((ph) => ph.id);
    setProjects((prev) =>
      prev.map((p) =>
        p.id === current.id
          ? { ...p, photos: p.photos.map((ph) => ({ ...ph, selected: val })) }
          : p
      )
    );
    if (dbRef.current && dbModeRef.current === 'indexeddb' && ids.length > 0) {
      BeMeDB.patchManyPhotosMeta(dbRef.current, ids, { selected: val }).catch(() => {});
    }
    showToast(val ? 'Semua foto dipilih untuk PDF' : 'Pilihan foto dikosongkan');
  }

  function updatePhotoField(photoId, patch) {
    const current = activeProjectRef.current;
    if (!current) return;
    dirtyBeforeHydrateRef.current = true;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === current.id
          ? {
              ...p,
              photos: p.photos.map((ph) => (ph.id === photoId ? { ...ph, ...patch } : ph)),
            }
          : p
      )
    );
    if (fullscreenPhoto && fullscreenPhoto.id === photoId) {
      setFullscreenPhoto((prev) => ({ ...prev, ...patch }));
    }
    if (dbRef.current && dbModeRef.current === 'indexeddb') {
      BeMeDB.patchPhotoMeta(dbRef.current, photoId, patch).catch(() => {});
    }
  }

  function movePhoto(photoId, direction) {
    const current = activeProjectRef.current;
    if (!current) return;
    const list = [...current.photos];
    const idx = list.findIndex((ph) => ph.id === photoId);
    if (idx < 0) return;
    const target = direction === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= list.length) return;
    dirtyBeforeHydrateRef.current = true;
    const temp = list[idx];
    list[idx] = list[target];
    list[target] = temp;
    const nextPhotoIds = list.map((ph) => ph.id);
    setProjects((prev) =>
      prev.map((p) => (p.id === current.id ? { ...p, photos: list } : p))
    );
    if (dbRef.current && dbModeRef.current === 'indexeddb') {
      BeMeDB.updateProjectPhotoIds(dbRef.current, current.id, nextPhotoIds).catch(() => {});
    }
  }

  function requestDeletePhoto(ph) {
    setConfirmDialog({
      title: 'Hapus Foto?',
      message: `Hapus "${ph.caption}" dari proyek ini?`,
      confirmLabel: 'Hapus',
      onConfirm: () => {
        const current = activeProjectRef.current;
        if (!current) {
          setConfirmDialog(null);
          return;
        }
        dirtyBeforeHydrateRef.current = true;
        setProjects((prev) =>
          prev.map((p) =>
            p.id === current.id
              ? { ...p, photos: p.photos.filter((item) => item.id !== ph.id) }
              : p
          )
        );
        if (dbRef.current && dbModeRef.current === 'indexeddb') {
          BeMeDB.deletePhoto(dbRef.current, current.id, ph.id).catch(() => {});
        }
        scheduleRevokePhotoIds([ph.id], 400);
        if (fullscreenPhoto && fullscreenPhoto.id === ph.id) setFullscreenPhoto(null);
        setConfirmDialog(null);
        showToast('Foto dihapus');
      },
    });
  }

  const filteredProjects = useMemo(() => {
    const q = projectSearch.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.location || '').toLowerCase().includes(q) ||
        (p.client || '').toLowerCase().includes(q)
    );
  }, [projects, projectSearch]);

  const filteredGalleryPhotos = useMemo(() => {
    if (!activeProject) return [];
    const q = gallerySearch.trim().toLowerCase();
    return activeProject.photos.filter((ph) => {
      const okStatus = galleryStatusFilter === 'Semua' || ph.status === galleryStatusFilter;
      const okQuery =
        !q ||
        ph.caption.toLowerCase().includes(q) ||
        (ph.area || '').toLowerCase().includes(q);
      return okStatus && okQuery;
    });
  }, [activeProject, gallerySearch, galleryStatusFilter]);

  const selectedPdfPhotos = useMemo(() => {
    if (!activeProject) return [];
    return activeProject.photos.filter((ph) => ph.selected);
  }, [activeProject]);

  const pdfPages = useMemo(() => {
    const perPage = LAYOUT_PRESETS[pdfLayout].perPage;
    if (selectedPdfPhotos.length === 0) return [];
    const chunks = [];
    for (let i = 0; i < selectedPdfPhotos.length; i += perPage) {
      chunks.push(selectedPdfPhotos.slice(i, i + perPage));
    }
    return chunks;
  }, [selectedPdfPhotos, pdfLayout]);

  const totalStats = useMemo(() => {
    let totalPhotos = 0;
    let totalSelected = 0;
    projects.forEach((p) => {
      totalPhotos += p.photos.length;
      totalSelected += p.photos.filter((ph) => ph.selected).length;
    });
    return { totalProjects: projects.length, totalPhotos, totalSelected };
  }, [projects]);

  const paperDim = PAPER_DIMENSIONS[pdfPaper];
  const pageWidthMm = pdfOrientation === 'portrait' ? paperDim.w : paperDim.h;
  const pageHeightMm = pdfOrientation === 'portrait' ? paperDim.h : paperDim.w;

  return (
    <div className={darkMode ? 'dark' : ''}>
      <style>{`
        @page {
          size: ${pageWidthMm}mm ${pageHeightMm}mm;
          margin: 0;
        }
        @media print {
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print { display: none !important; }
          .beme-print-reset,
          .print-wrapper {
            padding: 0 !important;
            margin: 0 !important;
            height: auto !important;
            min-height: 0 !important;
            max-height: none !important;
            overflow: visible !important;
            background: #ffffff !important;
            display: block !important;
          }
          .pdf-sheet {
            width: ${pageWidthMm}mm !important;
            min-height: ${pageHeightMm - 1}mm !important;
            max-width: none !important;
            padding: 10mm !important;
            box-sizing: border-box !important;
            margin: 0 !important;
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
            overflow: visible !important;
            page-break-after: always;
            break-after: page;
          }
          .pdf-sheet:last-child { page-break-after: auto; break-after: auto; }
          .pdf-card-keep { break-inside: avoid; page-break-inside: avoid; }
          .pdf-sheet--portrait.pdf-layout-2x2 .pdf-photo-img { max-height: 76mm !important; object-fit: contain !important; background: #f8fafc; }
          .pdf-sheet--portrait.pdf-layout-2x3 .pdf-photo-img { max-height: 46mm !important; object-fit: contain !important; background: #f8fafc; }
          .pdf-sheet--portrait.pdf-layout-1x2 .pdf-photo-img { max-height: 76mm !important; object-fit: contain !important; background: #f8fafc; }
          .pdf-sheet--portrait.pdf-layout-lhp .pdf-photo-img { max-height: 38mm !important; object-fit: contain !important; background: #f8fafc; }
          .pdf-sheet--landscape.pdf-layout-2x2 .pdf-photo-img { max-height: 38mm !important; object-fit: contain !important; background: #f8fafc; }
          .pdf-sheet--landscape.pdf-layout-2x3 .pdf-photo-img { max-height: 22mm !important; object-fit: contain !important; background: #f8fafc; }
          .pdf-sheet--landscape.pdf-layout-1x2 .pdf-photo-img { max-height: 38mm !important; object-fit: contain !important; background: #f8fafc; }
          .pdf-sheet--landscape.pdf-layout-lhp .pdf-photo-img { max-height: 20mm !important; object-fit: contain !important; background: #f8fafc; }
        }
      `}</style>

      <div
        className={`${
          IS_PROD_BUILD
            ? 'h-[100dvh] min-h-[100dvh] overflow-hidden beme-print-reset'
            : 'min-h-screen'
        } bg-slate-200 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors flex flex-col`}
      >
        {!IS_PROD_BUILD && (
          <header className="no-print sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-300 dark:border-slate-800 px-3 sm:px-5 py-2.5">
            <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center shadow-md shrink-0">
                  <Icon name="grid" className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-sm sm:text-base font-extrabold tracking-tight leading-tight">
                    Be'me
                  </h1>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Dokumentasi Foto Lapangan &amp; PDF Tabel • Offline-First
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700">
                  <button
                    onClick={() => setViewMode('phone')}
                    className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-md transition ${
                      viewMode === 'phone'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Icon name="smartphone" className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Bingkai HP</span>
                  </button>
                  <button
                    onClick={() => setViewMode('wide')}
                    className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-md transition ${
                      viewMode === 'wide'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Icon name="monitor" className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Layar Lebar</span>
                  </button>
                </div>

                <button
                  onClick={() => {
                    const next = !airplaneMode;
                    setAirplaneMode(next);
                    showToast(
                      next
                        ? 'Mode Pesawat aktif — aplikasi tetap jalan offline'
                        : 'Koneksi simulasi kembali normal'
                    );
                  }}
                  className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-lg border transition ${
                    airplaneMode
                      ? 'bg-emerald-100 dark:bg-emerald-950 border-emerald-400 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
                      : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Icon name="plane" className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Pesawat</span>
                </button>

                <button
                  onClick={() => setDarkMode((d) => !d)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-lg border bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
                >
                  <Icon name={darkMode ? 'sun' : 'moon'} className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{darkMode ? 'Terang' : 'Gelap'}</span>
                </button>

                <button
                  onClick={requestResetAll}
                  className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-lg border bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition"
                >
                  <Icon name="rotate" className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
              </div>
            </div>
          </header>
        )}

        <main
          className={`flex-1 min-h-0 flex ${
            IS_PROD_BUILD
              ? 'flex-col p-0 overflow-hidden beme-print-reset'
              : `justify-center items-start ${
                  viewMode === 'phone' ? 'sm:py-5 sm:px-4' : 'p-0 sm:p-5'
                }`
          } print-wrapper`}
        >
          <div
            className={`relative flex flex-col w-full transition-all duration-200 ${
              IS_PROD_BUILD
                ? 'flex-1 min-h-0 beme-print-reset'
                : viewMode === 'phone'
                ? 'sm:w-[412px] sm:h-[820px] sm:rounded-[40px] sm:p-2.5 sm:bg-slate-900 sm:shadow-2xl sm:border sm:border-slate-700 min-h-[calc(100vh-58px)] sm:min-h-0'
                : 'max-w-5xl sm:rounded-2xl sm:border sm:border-slate-300 dark:sm:border-slate-800 sm:shadow-xl min-h-[calc(100vh-58px)] sm:min-h-[760px]'
            } print-wrapper`}
          >
            <div
              className={`relative flex-1 min-h-0 flex flex-col overflow-hidden ${
                IS_PROD_BUILD
                  ? `${
                      activeTab === 'kamera' ? 'bg-black' : 'bg-slate-100 dark:bg-slate-900'
                    } beme-print-reset`
                  : `bg-slate-100 dark:bg-slate-900 ${
                      viewMode === 'phone' ? 'sm:rounded-[30px]' : 'sm:rounded-2xl'
                    }`
              } print-wrapper`}
              style={IS_PROD_BUILD ? { paddingTop: 'env(safe-area-inset-top, 0px)' } : undefined}
            >
              {!IS_PROD_BUILD && viewMode === 'phone' && (
                <div className="no-print h-7 bg-white dark:bg-slate-900 px-4 flex items-center justify-between text-[10.5px] font-bold text-slate-700 dark:text-slate-200 shrink-0 select-none border-b border-slate-100 dark:border-slate-800/80">
                  <span>{clockText}</span>
                  <div className="hidden sm:block w-16 h-3.5 rounded-full bg-slate-900 dark:bg-slate-950" />
                  <div className="flex items-center gap-1.5">
                    <Icon name={airplaneMode ? 'plane' : 'wifi'} className="w-3 h-3" />
                    <span>88%</span>
                  </div>
                </div>
              )}

              {airplaneMode && (
                <div className="no-print bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 text-[10.5px] font-bold px-3 py-1 flex items-center justify-center gap-1.5 border-b border-emerald-200 dark:border-emerald-800 shrink-0">
                  <Icon name="check" className="w-3 h-3" />
                  <span>Mode Pesawat aktif — seluruh fitur berjalan offline lokal</span>
                </div>
              )}

              <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden beme-print-reset">
                {/* ---------- TAB 1: PROYEK ---------- */}
                {activeTab === 'proyek' && (
                  <div
                    className="no-print flex-1 flex flex-col overflow-y-auto pb-20"
                    style={
                      IS_PROD_BUILD
                        ? { paddingBottom: 'calc(5rem + env(safe-area-inset-bottom, 0px))' }
                        : undefined
                    }
                  >
                    <div className="bg-white dark:bg-slate-900 px-4 pt-3.5 pb-3 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-10">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div>
                          <h2 className="text-base font-extrabold tracking-tight">Daftar Proyek</h2>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Pilih proyek untuk membuka galeri, kamera, atau cetak PDF
                          </p>
                        </div>
                        <button
                          onClick={openCreateProjectModal}
                          className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-2 rounded-xl shadow-sm active:scale-95 transition shrink-0"
                        >
                          <Icon name="plus" className="w-3.5 h-3.5" />
                          <span>Baru</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2 mb-3">
                        <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-2 text-center">
                          <div className="text-base font-extrabold text-blue-600 dark:text-blue-400 leading-none">
                            {totalStats.totalProjects}
                          </div>
                          <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-1">
                            Proyek
                          </div>
                        </div>
                        <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-2 text-center">
                          <div className="text-base font-extrabold text-slate-800 dark:text-slate-100 leading-none">
                            {totalStats.totalPhotos}
                          </div>
                          <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-1">
                            Total Foto
                          </div>
                        </div>
                        <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-2 text-center">
                          <div className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 leading-none">
                            {totalStats.totalSelected}
                          </div>
                          <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-1">
                            Siap PDF
                          </div>
                        </div>
                      </div>

                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                          <Icon name="search" className="w-3.5 h-3.5" />
                        </span>
                        <input
                          type="text"
                          value={projectSearch}
                          onChange={(e) => setProjectSearch(e.target.value)}
                          placeholder="Cari nama proyek, lokasi, atau klien…"
                          className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="p-3.5 space-y-3">
                      {filteredProjects.length === 0 ? (
                        <div className="bg-white dark:bg-slate-800/60 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 text-center">
                          <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
                            Belum ada proyek yang cocok
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                            Klik tombol "+ Baru" untuk membuat koleksi dokumentasi proyek.
                          </p>
                        </div>
                      ) : (
                        filteredProjects.map((prj) => {
                          const isActive = activeProject && activeProject.id === prj.id;
                          const cover = prj.photos[0] ? prj.photos[0].url : '';
                          const selCount = prj.photos.filter((ph) => ph.selected).length;
                          const okCount = prj.photos.filter((ph) => ph.status === 'OK').length;
                          const progCount = prj.photos.filter((ph) => ph.status === 'Progres').length;
                          const nokCount = prj.photos.filter((ph) => ph.status === 'NOK').length;

                          return (
                            <div
                              key={prj.id}
                              onClick={() => setActiveProjectId(prj.id)}
                              className={`bg-white dark:bg-slate-800 rounded-2xl border overflow-hidden shadow-sm transition cursor-pointer ${
                                isActive
                                  ? 'border-blue-500 ring-2 ring-blue-500/20'
                                  : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                              }`}
                            >
                              <div className="flex gap-3 p-3">
                                <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-700 shrink-0 relative">
                                  {cover ? (
                                    <img
                                      src={cover}
                                      alt={prj.name}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                                      <Icon name="camera" className="w-6 h-6" />
                                    </div>
                                  )}
                                  <span className="absolute bottom-1 right-1 bg-slate-950/80 text-white text-[9.5px] font-bold px-1.5 py-0.5 rounded">
                                    {prj.photos.length} foto
                                  </span>
                                </div>

                                <div className="flex-1 min-w-0">
                                  <div className="flex items-start justify-between gap-2">
                                    <h3 className="text-sm font-extrabold truncate">{prj.name}</h3>
                                    {isActive && (
                                      <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 shrink-0">
                                        Aktif
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                    <Icon name="map-pin" className="w-3 h-3 shrink-0" />
                                    <span className="truncate">{prj.location}</span>
                                  </div>
                                  <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                    <Icon name="calendar" className="w-3 h-3 shrink-0" />
                                    <span>
                                      {prj.date} • {prj.client}
                                    </span>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                    <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300">
                                      OK: {okCount}
                                    </span>
                                    {progCount > 0 && (
                                      <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300">
                                        Progres: {progCount}
                                      </span>
                                    )}
                                    {nokCount > 0 && (
                                      <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300">
                                        NOK: {nokCount}
                                      </span>
                                    )}
                                    <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                                      PDF: {selCount}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div
                                className="flex items-center justify-between gap-1 px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-100 dark:border-slate-700/70"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div className="flex items-center gap-1.5">
                                  <button
                                    onClick={() => {
                                      setActiveProjectId(prj.id);
                                      setActiveTab('galeri');
                                    }}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-400"
                                  >
                                    <Icon name="grid" className="w-3 h-3" /> Galeri
                                  </button>
                                  <button
                                    onClick={() => {
                                      setActiveProjectId(prj.id);
                                      setActiveTab('kamera');
                                    }}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-blue-600 text-white"
                                  >
                                    <Icon name="camera" className="w-3 h-3" /> Kamera
                                  </button>
                                  <button
                                    onClick={() => {
                                      setActiveProjectId(prj.id);
                                      setActiveTab('pdf');
                                    }}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white"
                                  >
                                    <Icon name="file-text" className="w-3 h-3" /> PDF
                                  </button>
                                </div>
                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => openEditProjectModal(prj)}
                                    className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-slate-200/60 dark:hover:bg-slate-700"
                                  >
                                    <Icon name="edit" className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => requestDeleteProject(prj)}
                                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                                  >
                                    <Icon name="trash" className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {/* ---------- TAB 2: GALERI & INFO BOARD ---------- */}
                {activeTab === 'galeri' && activeProject && (
                  <div
                    className="no-print flex-1 flex flex-col overflow-y-auto pb-20"
                    style={
                      IS_PROD_BUILD
                        ? { paddingBottom: 'calc(5rem + env(safe-area-inset-bottom, 0px))' }
                        : undefined
                    }
                  >
                    <div className="bg-white dark:bg-slate-900 px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-10 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <select
                          value={activeProject.id}
                          onChange={(e) => setActiveProjectId(e.target.value)}
                          className="flex-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-extrabold px-2.5 py-2 rounded-xl truncate"
                        >
                          {projects.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.photos.length})
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() => setShowInfoBoardEditor((s) => !s)}
                          className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-2 rounded-xl border shrink-0 ${
                            showInfoBoardEditor
                              ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                              : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <Icon name="clipboard" className="w-3.5 h-3.5" />
                          Info
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <div className="relative flex-1">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400">
                            <Icon name="search" className="w-3.5 h-3.5" />
                          </span>
                          <input
                            type="text"
                            value={gallerySearch}
                            onChange={(e) => setGallerySearch(e.target.value)}
                            placeholder="Cari keterangan atau area…"
                            className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-8 pr-7 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          {gallerySearch && (
                            <button
                              onClick={() => setGallerySearch('')}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                            >
                              <Icon name="x" className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <button
                          onClick={() => setActiveTab('kamera')}
                          className="inline-flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold px-2.5 py-2 rounded-xl shrink-0 active:scale-95 transition"
                        >
                          <Icon name="camera" className="w-3.5 h-3.5" />
                          <span>Foto</span>
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1 flex-wrap">
                          {['Semua', 'OK', 'Progres', 'NOK'].map((st) => {
                            const active = galleryStatusFilter === st;
                            const count =
                              st === 'Semua'
                                ? activeProject.photos.length
                                : activeProject.photos.filter((ph) => ph.status === st).length;
                            return (
                              <button
                                key={st}
                                onClick={() => setGalleryStatusFilter(st)}
                                className={`text-[10.5px] font-bold px-2.5 py-1 rounded-full border transition ${
                                  active
                                    ? 'bg-blue-600 text-white border-blue-500'
                                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                {st} ({count})
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setAllPhotosSelected(true)}
                            className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                          >
                            <Icon name="check-square" className="w-3 h-3" />
                            <span>Semua</span>
                          </button>
                          <button
                            onClick={() => setAllPhotosSelected(false)}
                            className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                          >
                            <Icon name="square" className="w-3 h-3" />
                            <span>Kosong</span>
                          </button>
                        </div>
                        <button
                          onClick={() => setActiveTab('pdf')}
                          className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          <Icon name="file-text" className="w-3 h-3" />
                          <span>{selectedPdfPhotos.length} Siap PDF</span>
                        </button>
                      </div>
                    </div>

                    <div className="p-3.5 space-y-3">
                      {showInfoBoardEditor && (
                        <div className="bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/70 rounded-2xl p-3 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-amber-900 dark:text-amber-200">
                              <Icon name="clipboard" className="w-3.5 h-3.5" />
                              <span className="text-xs font-extrabold">
                                Papan Info Proyek (Info Board)
                              </span>
                            </div>
                            <button
                              onClick={() => setShowInfoBoardEditor(false)}
                              className="text-[10.5px] font-bold text-amber-800 dark:text-amber-300 hover:underline"
                            >
                              Tutup
                            </button>
                          </div>

                          <div className="grid grid-cols-1 gap-2 text-xs">
                            <input
                              type="text"
                              value={activeProject.name}
                              onChange={(e) => updateActiveProject({ name: e.target.value })}
                              placeholder="Nama proyek"
                              className="w-full bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/80 rounded-xl px-2.5 py-1.5 font-bold focus:outline-none focus:ring-2 focus:ring-amber-400"
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={activeProject.location}
                                onChange={(e) => updateActiveProject({ location: e.target.value })}
                                placeholder="Lokasi lapangan"
                                className="w-full bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/80 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-400"
                              />
                              <input
                                type="text"
                                value={activeProject.date}
                                onChange={(e) => updateActiveProject({ date: e.target.value })}
                                placeholder="Tanggal"
                                className="w-full bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/80 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-400"
                              />
                            </div>
                            <input
                              type="text"
                              value={activeProject.description}
                              onChange={(e) =>
                                updateActiveProject({ description: e.target.value })
                              }
                              placeholder="Deskripsi singkat lingkup pekerjaan"
                              className="w-full bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/80 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-400"
                            />
                          </div>

                          <div className="pt-1">
                            <span className="text-[10.5px] font-bold text-amber-900 dark:text-amber-200 block mb-1">
                              Gaya Stempel pada Foto Baru
                            </span>
                            <div className="grid grid-cols-3 gap-1.5">
                              {[
                                { k: 'bottom-left', l: 'Bawah Kiri' },
                                { k: 'full-bar', l: 'Bar Penuh' },
                                { k: 'off', l: 'Nonaktif' },
                              ].map((opt) => (
                                <button
                                  key={opt.k}
                                  onClick={() => updateActiveProject({ stampStyle: opt.k })}
                                  className={`py-1.5 rounded-xl border text-[11px] font-bold transition ${
                                    activeProject.stampStyle === opt.k
                                      ? 'bg-amber-500 border-amber-400 text-slate-950'
                                      : 'bg-white dark:bg-slate-900 border-amber-200 dark:border-amber-800/80 text-slate-700 dark:text-slate-300'
                                  }`}
                                >
                                  {opt.l}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {filteredGalleryPhotos.length === 0 ? (
                        <div className="bg-white dark:bg-slate-800/60 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 text-center">
                          <div className="w-12 h-12 mx-auto mb-2 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                            <Icon name="image" className="w-6 h-6" />
                          </div>
                          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                            {activeProject.photos.length === 0
                              ? 'Belum ada foto di proyek ini'
                              : 'Tidak ada foto yang cocok dengan filter'}
                          </p>
                          <div className="mt-3 flex items-center justify-center gap-2">
                            <button
                              onClick={() => setActiveTab('kamera')}
                              className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl"
                            >
                              <Icon name="camera" className="w-3.5 h-3.5" />
                              Buka Kamera
                            </button>
                            {activeProject.photos.length > 0 && (
                              <button
                                onClick={() => {
                                  setGallerySearch('');
                                  setGalleryStatusFilter('Semua');
                                }}
                                className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-bold px-3 py-2 rounded-xl"
                              >
                                <Icon name="x" className="w-3.5 h-3.5" />
                                Reset Filter
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {filteredGalleryPhotos.map((ph) => {
                            const realIdx = activeProject.photos.findIndex(
                              (item) => item.id === ph.id
                            );
                            const isFirst = realIdx <= 0;
                            const isLast = realIdx >= activeProject.photos.length - 1;
                            const stStyle = STATUS_STYLES[ph.status] || STATUS_STYLES.OK;

                            return (
                              <div
                                key={ph.id}
                                className={`bg-white dark:bg-slate-800 rounded-2xl border overflow-hidden shadow-sm transition ${
                                  ph.selected
                                    ? 'border-blue-500 ring-1 ring-blue-500/20'
                                    : 'border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                <div className="relative aspect-[4/3] bg-slate-900 overflow-hidden">
                                  <img
                                    src={ph.url}
                                    alt={ph.caption}
                                    onClick={() => setFullscreenPhoto(ph)}
                                    className="w-full h-full object-cover cursor-pointer"
                                  />

                                  <button
                                    onClick={() => togglePhotoSelected(ph.id)}
                                    className={`absolute top-2 left-2 w-7 h-7 rounded-lg flex items-center justify-center border shadow transition active:scale-90 ${
                                      ph.selected
                                        ? 'bg-blue-600 border-blue-400 text-white'
                                        : 'bg-slate-950/65 border-white/40 text-white/80 hover:bg-slate-950/85'
                                    }`}
                                  >
                                    {ph.selected && (
                                      <Icon name="check" className="w-4 h-4" strokeWidth={2.8} />
                                    )}
                                  </button>

                                  <div className="absolute top-2 right-2 flex items-center gap-1 pointer-events-none">
                                    <span className="bg-slate-950/75 text-white text-[9.5px] font-extrabold px-1.5 py-0.5 rounded">
                                      #{realIdx + 1}
                                    </span>
                                    <span
                                      className={`text-[9.5px] font-extrabold px-1.5 py-0.5 rounded border ${stStyle.bg} ${stStyle.text} ${stStyle.border}`}
                                    >
                                      {ph.status}
                                    </span>
                                  </div>

                                  {ph.cameraFacing && (
                                    <span className="absolute bottom-2 left-2 bg-slate-950/75 text-slate-100 text-[9px] font-bold px-1.5 py-0.5 rounded pointer-events-none">
                                      Kamera {ph.cameraFacing}
                                      {ph.mirrored ? ' • Mirror' : ''}
                                    </span>
                                  )}

                                  <button
                                    onClick={() => setFullscreenPhoto(ph)}
                                    className="absolute bottom-2 right-2 w-7 h-7 rounded-lg bg-slate-950/70 hover:bg-slate-950/90 text-white flex items-center justify-center border border-white/20"
                                  >
                                    <Icon name="maximize" className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                <div className="p-2.5 space-y-2">
                                  <input
                                    type="text"
                                    value={ph.caption}
                                    onChange={(e) =>
                                      updatePhotoField(ph.id, { caption: e.target.value })
                                    }
                                    placeholder="Keterangan foto"
                                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  />
                                  <div className="flex items-center justify-between gap-2 text-[10.5px]">
                                    <input
                                      type="text"
                                      value={ph.area || ''}
                                      onChange={(e) =>
                                        updatePhotoField(ph.id, { area: e.target.value })
                                      }
                                      placeholder="Area"
                                      className="flex-1 min-w-0 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 font-medium text-slate-600 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                    />
                                    <span className="text-[9.5px] text-slate-400 shrink-0 whitespace-nowrap">
                                      {ph.timestamp}
                                    </span>
                                  </div>

                                  <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-700/80">
                                    <div className="flex items-center gap-1">
                                      {['OK', 'Progres', 'NOK'].map((st) => (
                                        <button
                                          key={st}
                                          onClick={() =>
                                            updatePhotoField(ph.id, { status: st })
                                          }
                                          className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full border transition ${
                                            ph.status === st
                                              ? STATUS_STYLES[st].solid
                                              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                                          }`}
                                        >
                                          {st}
                                        </button>
                                      ))}
                                    </div>
                                    <div className="flex items-center gap-0.5">
                                      <button
                                        onClick={() => movePhoto(ph.id, 'up')}
                                        disabled={isFirst}
                                        className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30"
                                      >
                                        <Icon name="arrow-up" className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => movePhoto(ph.id, 'down')}
                                        disabled={isLast}
                                        className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30"
                                      >
                                        <Icon name="arrow-down" className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => requestDeletePhoto(ph)}
                                        className="p-1 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/60"
                                      >
                                        <Icon name="trash" className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ---------- TAB 3: KAMERA ---------- */}
                {activeTab === 'kamera' &&
                  activeProject &&
                  (() => {
                    const activeQuality =
                      PHOTO_QUALITY_PRESETS[camQuality] || PHOTO_QUALITY_PRESETS.standar;
                    const activeRatio = ASPECT_RATIOS[camRatio] || ASPECT_RATIOS['4:3'];
                    const latestPhoto = activeProject.photos[0] || null;
                    const isLevel = Math.abs(camTiltDeg) <= 1.5;
                    const hasCustomCamSettings =
                      camTimer > 0 ||
                      isMirrored ||
                      camQuality !== 'standar' ||
                      !camGrid ||
                      !camLevelOn ||
                      camZoom !== 1;

                    const cycleStampStyle = () => {
                      const order = ['bottom-left', 'full-bar', 'off'];
                      const labels = {
                        'bottom-left': 'Info Board: Bawah Kiri',
                        'full-bar': 'Info Board: Bar Penuh',
                        off: 'Info Board: Nonaktif',
                      };
                      const next =
                        order[(order.indexOf(activeProject.stampStyle) + 1) % order.length];
                      updateActiveProject({ stampStyle: next });
                      showToast(labels[next]);
                    };

                    return (
                      <div className="no-print beme-cam-root">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          capture={facingMode}
                          onChange={handleRealCameraUpload}
                          className="hidden"
                        />
                        <input
                          ref={galleryInputRef}
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleRealCameraUpload}
                          className="hidden"
                        />

                        <div className="beme-cam-top-bar">
                          <select
                            value={activeProject.id}
                            onChange={(e) => setActiveProjectId(e.target.value)}
                            className="bg-white/10 hover:bg-white/15 border border-white/15 text-white text-[11px] font-bold px-2.5 py-1 rounded-full max-w-[210px] truncate focus:outline-none focus:ring-1 focus:ring-sky-400"
                          >
                            {projects.map((p) => (
                              <option
                                key={p.id}
                                value={p.id}
                                className="bg-slate-900 text-white"
                              >
                                {p.name}
                              </option>
                            ))}
                          </select>

                          <button
                            onClick={() => {
                              setCamMenuOpen(false);
                              setCamNoteOpen((o) => !o);
                            }}
                            className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full border max-w-[44%] truncate transition ${
                              camNoteOpen
                                ? 'bg-sky-300/20 border-sky-300 text-sky-200'
                                : 'bg-white/10 border-white/15 text-slate-200 hover:bg-white/15'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                camStatus === 'OK'
                                  ? 'bg-emerald-400'
                                  : camStatus === 'Progres'
                                  ? 'bg-amber-400'
                                  : 'bg-rose-400'
                              }`}
                            />
                            <span className="truncate">
                              {camCaption.trim() ? camCaption : camStatus}
                            </span>
                          </button>
                        </div>

                        <div className="beme-cam-quick-bar">
                          {camRatioOpen ? (
                            <div className="flex flex-col items-center gap-1 py-0.5">
                              <div className="beme-cam-quick-icons w-full flex items-center justify-between gap-1 px-1">
                                {Object.keys(ASPECT_RATIOS).map((rKey) => {
                                  const active = camRatio === rKey;
                                  return (
                                    <button
                                      key={rKey}
                                      onClick={() => setCamRatio(rKey)}
                                      className={`text-xs font-extrabold px-2.5 py-1.5 rounded-full transition active:scale-95 ${
                                        active
                                          ? 'text-sky-300 bg-sky-400/15'
                                          : 'text-slate-300 hover:text-white'
                                      }`}
                                    >
                                      {rKey}
                                    </button>
                                  );
                                })}
                                <button
                                  onClick={() => setCamRatioOpen(false)}
                                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 transition active:scale-90"
                                >
                                  <Icon name="x" className="w-4 h-4" />
                                </button>
                              </div>
                              <div className="text-[10.5px] font-semibold tracking-wide text-slate-300">
                                Rasio aspek •{' '}
                                <span className="text-sky-300">{activeRatio.hint}</span>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center">
                              <div className="beme-cam-quick-icons w-full flex items-center justify-between px-1">
                                <button
                                  onClick={handleToggleFlash}
                                  className={`w-9 h-9 rounded-full flex items-center justify-center border transition active:scale-90 ${
                                    camFlash
                                      ? 'bg-amber-400 border-amber-300 text-slate-950'
                                      : 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                                  }`}
                                >
                                  <Icon name={camFlash ? 'zap' : 'zap-off'} className="w-4 h-4" />
                                </button>

                                <button
                                  onClick={() => {
                                    const next = !isMirrored;
                                    setIsMirrored(next);
                                    showToast(
                                      next ? 'Mirror Horizontal ON' : 'Mirror Horizontal OFF'
                                    );
                                  }}
                                  className={`w-9 h-9 rounded-full flex items-center justify-center border transition active:scale-90 ${
                                    isMirrored
                                      ? 'bg-sky-300 border-sky-200 text-slate-950'
                                      : 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                                  }`}
                                >
                                  <Icon name="mirror" className="w-4 h-4" />
                                </button>

                                <button
                                  onClick={() => {
                                    const next = camTimer === 0 ? 3 : camTimer === 3 ? 10 : 0;
                                    setCamTimer(next);
                                    showToast(
                                      next > 0 ? `Timer jepret: ${next} detik` : 'Timer nonaktif'
                                    );
                                  }}
                                  className={`relative w-9 h-9 rounded-full flex items-center justify-center border transition active:scale-90 ${
                                    camTimer > 0
                                      ? 'bg-amber-400 border-amber-300 text-slate-950'
                                      : 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                                  }`}
                                >
                                  <Icon name="timer" className="w-4 h-4" />
                                  {camTimer > 0 && (
                                    <span className="absolute -bottom-1 -right-1 text-[8px] font-black px-1 rounded-full bg-slate-950 text-amber-300 border border-amber-400">
                                      {camTimer}
                                    </span>
                                  )}
                                </button>

                                <button
                                  onClick={() => {
                                    setCamMenuOpen(false);
                                    setCamRatioOpen(true);
                                  }}
                                  className="relative w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition active:scale-90"
                                >
                                  <Icon name="frame" className="w-4 h-4" />
                                </button>

                                <button
                                  onClick={() => {
                                    setCamNoteOpen(false);
                                    setCamMenuOpen((o) => !o);
                                  }}
                                  className={`relative w-9 h-9 rounded-full flex items-center justify-center border transition active:scale-90 ${
                                    camMenuOpen
                                      ? 'bg-sky-300 border-sky-200 text-slate-950'
                                      : 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                                  }`}
                                >
                                  <Icon name="settings" className="w-4 h-4" />
                                  {hasCustomCamSettings && !camMenuOpen && (
                                    <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-sky-300" />
                                  )}
                                </button>
                              </div>

                              <button
                                onClick={() => {
                                  setCamMenuOpen(false);
                                  setCamNoteOpen((o) => !o);
                                }}
                                className="mt-0.5 px-4 py-0.5 text-white/55 hover:text-white transition"
                              >
                                <span
                                  className={`inline-flex transition-transform duration-200 ${
                                    camNoteOpen ? 'rotate-180' : 'rotate-0'
                                  }`}
                                >
                                  <Icon name="chevron-down" className="w-3.5 h-3.5" />
                                </span>
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="beme-cam-stage">
                          <div
                            onClick={handleViewfinderTap}
                            className={`relative max-w-full max-h-full rounded-xl overflow-hidden bg-slate-900 border border-white/10 cursor-crosshair transition-all duration-300 ${
                              camRatio === 'Full' ? 'beme-cam-frame-full' : ''
                            } ${
                              isFlipping ? 'opacity-60 scale-[0.98]' : 'opacity-100 scale-100'
                            }`}
                            style={{
                              aspectRatio: activeRatio.css,
                              width:
                                activeRatio.ratio < 1
                                  ? 'auto'
                                  : activeRatio.ratio === 1
                                  ? 'min(100%, 360px)'
                                  : '100%',
                              height: activeRatio.ratio < 1 ? '100%' : 'auto',
                              maxWidth: activeRatio.ratio === 1 ? '360px' : '640px',
                            }}
                          >
                            <div
                              className="absolute inset-0 transition-transform duration-200"
                              style={{
                                transform: `scale(${camZoom}) scaleX(${isMirrored ? -1 : 1})`,
                              }}
                            >
                              {camMode === 'live' ? (
                                <video
                                  ref={videoRef}
                                  autoPlay
                                  playsInline
                                  muted
                                  className="w-full h-full object-cover"
                                />
                              ) : facingMode === 'user' ? (
                                <div className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-amber-950 flex items-center justify-center relative">
                                  <div className="absolute right-8 top-8 w-24 h-36 bg-slate-700/70 border border-slate-500 rounded-md" />
                                  <div className="flex flex-col items-center -ml-6 mt-6">
                                    <div className="w-20 h-10 bg-yellow-400 rounded-t-full border-b-4 border-yellow-600 shadow" />
                                    <div className="w-16 h-16 bg-amber-200/90 rounded-b-full -mt-1 flex items-center justify-center gap-3">
                                      <span className="w-2 h-2 rounded-full bg-slate-900" />
                                      <span className="w-2 h-2 rounded-full bg-slate-900" />
                                    </div>
                                    <div className="w-32 h-24 bg-orange-600 rounded-t-3xl mt-1 relative flex justify-center">
                                      <div className="w-3 h-full bg-yellow-300 mx-4" />
                                      <div className="w-3 h-full bg-yellow-300 mx-4" />
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <div className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-blue-950 flex items-center justify-center">
                                  <div className="w-44 h-44 border-2 border-slate-600 rounded-xl bg-slate-800/60 p-3 flex flex-col justify-between">
                                    <div className="flex justify-center gap-3">
                                      <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                                    </div>
                                    <div className="space-y-2">
                                      <div className="h-5 bg-slate-700 rounded flex gap-1 p-1">
                                        <span className="flex-1 bg-slate-200 rounded-sm" />
                                        <span className="flex-1 bg-slate-200 rounded-sm" />
                                        <span className="flex-1 bg-slate-200 rounded-sm" />
                                      </div>
                                      <div className="h-5 bg-slate-700 rounded flex gap-1 p-1">
                                        <span className="flex-1 bg-slate-200 rounded-sm" />
                                        <span className="flex-1 bg-slate-200 rounded-sm" />
                                        <span className="flex-1 bg-slate-200 rounded-sm" />
                                      </div>
                                    </div>
                                    <div className="text-[9px] text-center text-slate-400 font-bold">
                                      PANEL SDP
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>

                            {camFlash && (
                              <div className="absolute inset-0 pointer-events-none bg-amber-200/10 z-10" />
                            )}

                            <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1 z-10 pointer-events-none">
                              <span
                                className={`inline-flex items-center gap-1 text-[9px] font-black tracking-wider px-1.5 py-0.5 rounded-full ${
                                  facingMode === 'user'
                                    ? 'bg-amber-400/90 text-slate-950'
                                    : 'bg-black/50 backdrop-blur text-white border border-white/15'
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    camMode === 'live'
                                      ? 'bg-emerald-400 animate-pulse'
                                      : 'bg-sky-300'
                                  }`}
                                />
                                {facingMode === 'user' ? 'DEPAN' : camRatio}
                              </span>
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-black/50 backdrop-blur border border-white/15 text-slate-200">
                                {activeQuality.maxW}p
                              </span>
                            </div>

                            {camGrid && (
                              <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 z-10">
                                <div className="border-r border-b border-white/25" />
                                <div className="border-r border-b border-white/25" />
                                <div className="border-b border-white/25" />
                                <div className="border-r border-b border-white/25" />
                                <div className="border-r border-b border-white/25" />
                                <div className="border-b border-white/25" />
                                <div className="border-r border-white/25" />
                                <div className="border-r border-white/25" />
                                <div />
                              </div>
                            )}

                            {camLevelOn && (
                              <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10">
                                <div className="absolute left-0 w-[30%] h-px bg-white/65" />
                                <div className="absolute right-0 w-[30%] h-px bg-white/65" />
                                <div
                                  className="flex items-center justify-center w-[34%] transition-transform duration-150"
                                  style={{ transform: `rotate(${camTiltDeg}deg)` }}
                                >
                                  <div
                                    className={`flex-1 h-[1.5px] transition-colors ${
                                      isLevel ? 'bg-emerald-300' : 'bg-white'
                                    }`}
                                  />
                                  <div
                                    className={`w-3 h-3 rounded-full border-[1.5px] flex items-center justify-center mx-0.5 ${
                                      isLevel ? 'border-emerald-300' : 'border-white'
                                    }`}
                                  >
                                    <div
                                      className={`w-1 h-1 rounded-full ${
                                        isLevel ? 'bg-emerald-300' : 'bg-white'
                                      }`}
                                    />
                                  </div>
                                  <div
                                    className={`flex-1 h-[1.5px] transition-colors ${
                                      isLevel ? 'bg-emerald-300' : 'bg-white'
                                    }`}
                                  />
                                </div>
                                {!isLevel && (
                                  <span className="absolute top-[55%] text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-black/55 text-white tabular-nums">
                                    {Math.abs(camTiltDeg)}°
                                  </span>
                                )}
                              </div>
                            )}

                            {focusPoint && (
                              <div
                                className="absolute w-14 h-14 -translate-x-1/2 -translate-y-1/2 border-2 border-amber-400 rounded-xl pointer-events-none z-20 flex items-center justify-center shadow-[0_0_0_1px_rgba(0,0,0,0.4)] transition-all"
                                style={{ left: `${focusPoint.x}%`, top: `${focusPoint.y}%` }}
                              >
                                <div className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                              </div>
                            )}

                            {camCountdown > 0 && (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/35 z-30 pointer-events-none">
                                <div className="w-24 h-24 rounded-full bg-black/60 border-2 border-amber-400 flex items-center justify-center text-5xl font-black text-amber-300 shadow-2xl">
                                  {camCountdown}
                                </div>
                              </div>
                            )}

                            {shutterFlash && <div className="absolute inset-0 bg-white z-30" />}

                            <div className="relative z-20 h-full pointer-events-none">
                              <InfoBoardOverlay
                                project={activeProject}
                                style={activeProject.stampStyle}
                              />
                            </div>
                          </div>

                          {camNoteOpen && (
                            <div className="absolute inset-x-3 top-2 z-30 bg-slate-900/95 backdrop-blur-md border border-white/15 rounded-2xl p-3 shadow-2xl space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-[10.5px] font-extrabold uppercase tracking-wide text-sky-300">
                                  Catatan &amp; Status Foto
                                </span>
                                <button
                                  onClick={() => setCamNoteOpen(false)}
                                  className="text-[10.5px] font-bold text-slate-200 hover:text-white px-2.5 py-0.5 rounded-full bg-white/10"
                                >
                                  Selesai
                                </button>
                              </div>
                              <div className="grid grid-cols-3 gap-1.5">
                                <input
                                  type="text"
                                  value={camCaption}
                                  onChange={(e) => setCamCaption(e.target.value)}
                                  placeholder="Keterangan foto…"
                                  className="col-span-2 bg-black/50 border border-white/15 text-white text-xs px-2.5 py-2 rounded-xl focus:outline-none focus:ring-1 focus:ring-sky-400"
                                />
                                <input
                                  type="text"
                                  value={camArea}
                                  onChange={(e) => setCamArea(e.target.value)}
                                  placeholder="Area"
                                  className="bg-black/50 border border-white/15 text-white text-xs px-2.5 py-2 rounded-xl focus:outline-none focus:ring-1 focus:ring-sky-400"
                                />
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] font-bold text-slate-400 mr-1">
                                  Status:
                                </span>
                                {['OK', 'Progres', 'NOK'].map((st) => (
                                  <button
                                    key={st}
                                    onClick={() => setCamStatus(st)}
                                    className={`text-[11px] font-bold px-3 py-1 rounded-full border transition ${
                                      camStatus === st
                                        ? st === 'OK'
                                          ? 'bg-emerald-600 border-emerald-400 text-white'
                                          : st === 'Progres'
                                          ? 'bg-amber-500 border-amber-300 text-slate-950'
                                          : 'bg-rose-600 border-rose-400 text-white'
                                        : 'bg-white/5 border-white/15 text-slate-300'
                                    }`}
                                  >
                                    {st}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="beme-cam-bottom-dock">
                          <div className="beme-cam-zoom-group px-4 pt-2 pb-1 flex items-center justify-between shrink-0 z-10">
                            <div className="w-9 h-9 flex items-center justify-center">
                              <span className="text-[9.5px] font-bold text-slate-400 tabular-nums">
                                {camLevelOn ? (isLevel ? '0°' : `${Math.abs(camTiltDeg)}°`) : ''}
                              </span>
                            </div>

                            <div className="beme-cam-zoom-pill inline-flex items-center bg-white/10 border border-white/15 rounded-full p-0.5 gap-0.5">
                            {[1, 1.5, 2].map((z) => {
                              const active = camZoom === z;
                              return (
                                <button
                                  key={z}
                                  onClick={() => setCamZoom(z)}
                                  className={`h-7 min-w-[34px] px-2 rounded-full text-[11px] font-extrabold transition active:scale-95 ${
                                    active
                                      ? 'bg-black/80 text-white border border-white/75'
                                      : 'text-slate-300 hover:text-white border border-transparent'
                                  }`}
                                >
                                  {z}x
                                </button>
                              );
                            })}
                          </div>

                          <button
                            onClick={cycleStampStyle}
                            className={`w-9 h-9 rounded-full flex items-center justify-center border transition active:scale-90 ${
                              activeProject.stampStyle !== 'off'
                                ? 'bg-white/15 border-white/30 text-white'
                                : 'bg-white/5 border-white/15 text-slate-400'
                            }`}
                          >
                            <Icon name="layers" className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="beme-cam-mode-strip px-3 pt-1.5 pb-1 flex items-center justify-center gap-2 shrink-0 text-[11.5px] font-bold">
                          <button
                            onClick={() =>
                              galleryInputRef.current && galleryInputRef.current.click()
                            }
                            className="px-2.5 py-1 rounded-full text-slate-400 hover:text-white transition whitespace-nowrap"
                          >
                            Impor
                          </button>
                          <button
                            onClick={() => setCamMode('simulasi')}
                            className={`px-3.5 py-1 rounded-full transition whitespace-nowrap ${
                              camMode === 'simulasi'
                                ? 'bg-blue-200 text-slate-950 font-black shadow-sm'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            SIM
                          </button>
                          <button
                            onClick={() => setCamMode('live')}
                            className={`px-3.5 py-1 rounded-full transition whitespace-nowrap ${
                              camMode === 'live'
                                ? 'bg-blue-200 text-slate-950 font-black shadow-sm'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            Live
                          </button>
                          <button
                            onClick={() => fileInputRef.current && fileInputRef.current.click()}
                            className="px-2.5 py-1 rounded-full text-slate-300 hover:text-white transition whitespace-nowrap"
                          >
                            HDR HP
                          </button>
                        </div>

                        <div className="beme-cam-shutter-row px-8 pt-2 pb-3 flex items-center justify-between shrink-0">
                          <button
                            onClick={() => setActiveTab('galeri')}
                            className="relative w-12 h-12 rounded-full overflow-hidden bg-slate-800 border-2 border-white/25 hover:border-white/70 flex items-center justify-center transition active:scale-90 shrink-0"
                          >
                            {latestPhoto ? (
                              <img
                                src={latestPhoto.url}
                                alt={latestPhoto.caption}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Icon name="image" className="w-5 h-5 text-slate-300" />
                            )}
                            {activeProject.photos.length > 0 && (
                              <span className="absolute -bottom-0.5 right-0 bg-blue-600 text-white text-[8.5px] font-black px-1 rounded-full border border-black">
                                {activeProject.photos.length}
                              </span>
                            )}
                          </button>

                          <button
                            onClick={handleCaptureShutter}
                            className={`w-[70px] h-[70px] rounded-full border-[3.5px] p-1 flex items-center justify-center transition active:scale-90 shrink-0 shadow-lg ${
                              camCountdown > 0 ? 'border-amber-400' : 'border-white'
                            }`}
                          >
                            {camCountdown > 0 ? (
                              <div className="w-7 h-7 rounded-md bg-amber-400" />
                            ) : (
                              <div className="w-full h-full rounded-full bg-white ring-1 ring-inset ring-slate-300/70 hover:bg-slate-100" />
                            )}
                          </button>

                          <button
                            onClick={handleFlipCamera}
                            className="w-12 h-12 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white flex items-center justify-center transition active:scale-90 shrink-0"
                          >
                            <span
                              className={`inline-flex transition-transform duration-300 ${
                                isFlipping ? 'rotate-180' : 'rotate-0'
                              }`}
                            >
                              <Icon name="flip-camera" className="w-5 h-5" />
                            </span>
                          </button>
                        </div>

                        </div>

                        {camMenuOpen && (
                          <div
                            className="absolute inset-0 z-40 bg-black/60 backdrop-blur-[2px] flex flex-col justify-end"
                            onClick={() => setCamMenuOpen(false)}
                          >
                            <div
                              className="bg-slate-900/95 border-t border-white/15 rounded-t-3xl max-h-[84%] flex flex-col overflow-hidden shadow-2xl"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="pt-2 pb-1 flex justify-center">
                                <span className="w-10 h-1 rounded-full bg-white/25" />
                              </div>
                              <div className="px-4 py-2 border-b border-white/10 flex items-center justify-between">
                                <div>
                                  <h3 className="text-sm font-extrabold text-white">
                                    Pengaturan Kamera
                                  </h3>
                                  <p className="text-[10.5px] text-slate-400">
                                    {camRatio} ({activeRatio.hint}) • {activeQuality.hint}
                                  </p>
                                </div>
                                <button
                                  onClick={() => setCamMenuOpen(false)}
                                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
                                >
                                  <Icon name="x" className="w-4 h-4" />
                                </button>
                              </div>

                              <div className="overflow-y-auto px-4 py-3 space-y-4">
                                <div className="grid grid-cols-4 gap-2">
                                  <button
                                    onClick={() => {
                                      setCamMenuOpen(false);
                                      setCamRatioOpen(true);
                                    }}
                                    className="flex flex-col items-center gap-1 p-2.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition active:scale-95"
                                  >
                                    <span className="text-xs font-black text-sky-300">
                                      {camRatio}
                                    </span>
                                    <span className="text-[10px] text-slate-300 font-semibold">
                                      Rasio
                                    </span>
                                  </button>

                                  <button
                                    onClick={() => setCamGrid((g) => !g)}
                                    className={`flex flex-col items-center gap-1 p-2.5 rounded-2xl border transition active:scale-95 ${
                                      camGrid
                                        ? 'bg-sky-400/20 border-sky-400/60 text-sky-200'
                                        : 'bg-white/5 border-white/10 text-slate-300'
                                    }`}
                                  >
                                    <Icon name="grid" className="w-4 h-4" />
                                    <span className="text-[10px] font-semibold">Grid 3×3</span>
                                  </button>

                                  <button
                                    onClick={() => setCamLevelOn((v) => !v)}
                                    className={`flex flex-col items-center gap-1 p-2.5 rounded-2xl border transition active:scale-95 ${
                                      camLevelOn
                                        ? 'bg-emerald-400/20 border-emerald-400/60 text-emerald-200'
                                        : 'bg-white/5 border-white/10 text-slate-300'
                                    }`}
                                  >
                                    <Icon name="sliders" className="w-4 h-4" />
                                    <span className="text-[10px] font-semibold">Leveler</span>
                                  </button>

                                  <button
                                    onClick={() => {
                                      const next = !isMirrored;
                                      setIsMirrored(next);
                                      showToast(
                                        next ? 'Mirror Horizontal ON' : 'Mirror Horizontal OFF'
                                      );
                                    }}
                                    className={`flex flex-col items-center gap-1 p-2.5 rounded-2xl border transition active:scale-95 ${
                                      isMirrored
                                        ? 'bg-sky-400/20 border-sky-400/60 text-sky-200'
                                        : 'bg-white/5 border-white/10 text-slate-300'
                                    }`}
                                  >
                                    <Icon name="mirror" className="w-4 h-4" />
                                    <span className="text-[10px] font-semibold">Mirror</span>
                                  </button>
                                </div>

                                {camLevelOn && (
                                  <div className="bg-white/5 border border-white/10 rounded-2xl px-3 py-2.5 space-y-1.5">
                                    <div className="flex items-center justify-between text-[10.5px]">
                                      <span className="font-bold text-slate-200">
                                        Simulasi Kemiringan Leveler
                                      </span>
                                      <div className="flex items-center gap-2">
                                        <span
                                          className={`font-black tabular-nums ${
                                            isLevel ? 'text-emerald-300' : 'text-amber-300'
                                          }`}
                                        >
                                          {camTiltDeg}° {isLevel ? '(Lurus)' : ''}
                                        </span>
                                        <button
                                          onClick={() => setCamTiltDeg(0)}
                                          className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-white"
                                        >
                                          0°
                                        </button>
                                      </div>
                                    </div>
                                    <input
                                      type="range"
                                      min="-20"
                                      max="20"
                                      value={camTiltDeg}
                                      onChange={(e) => setCamTiltDeg(Number(e.target.value))}
                                      className="w-full accent-emerald-400 cursor-pointer"
                                    />
                                  </div>
                                )}

                                <div>
                                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                                    Stempel Papan Info (Info Board)
                                  </div>
                                  <div className="grid grid-cols-3 gap-1.5">
                                    {[
                                      { k: 'bottom-left', l: 'Bawah Kiri' },
                                      { k: 'full-bar', l: 'Bar Penuh' },
                                      { k: 'off', l: 'Nonaktif' },
                                    ].map((opt) => (
                                      <button
                                        key={opt.k}
                                        onClick={() =>
                                          updateActiveProject({ stampStyle: opt.k })
                                        }
                                        className={`py-2 rounded-xl border text-[11px] font-bold transition ${
                                          activeProject.stampStyle === opt.k
                                            ? 'bg-blue-600 border-blue-400 text-white'
                                            : 'bg-white/5 border-white/10 text-slate-300'
                                        }`}
                                      >
                                        {opt.l}
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                <div>
                                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                                    Kualitas &amp; Resolusi Foto
                                  </div>
                                  <div className="grid grid-cols-3 gap-1.5">
                                    {Object.entries(PHOTO_QUALITY_PRESETS).map(([k, cfg]) => (
                                      <button
                                        key={k}
                                        onClick={() => {
                                          setCamQuality(k);
                                          showToast(
                                            `Kualitas diatur: ${cfg.label} (${cfg.maxW}px)`
                                          );
                                        }}
                                        className={`p-2 rounded-xl border text-center transition ${
                                          camQuality === k
                                            ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                                            : 'bg-white/5 border-white/10 text-slate-300'
                                        }`}
                                      >
                                        <div className="text-[11px] font-extrabold">
                                          {cfg.label}
                                        </div>
                                        <div className="text-[9px] opacity-80 mt-0.5">
                                          {cfg.maxW}px
                                        </div>
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                <div className="bg-white/5 border border-white/10 rounded-2xl divide-y divide-white/10">
                                  <button
                                    onClick={() => setCamAutoMirrorFront((v) => !v)}
                                    className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left"
                                  >
                                    <div>
                                      <div className="text-xs font-bold text-white">
                                        Auto-Mirror Kamera Depan
                                      </div>
                                      <div className="text-[10px] text-slate-400">
                                        Teks Info Board tetap normal terbaca
                                      </div>
                                    </div>
                                    <span
                                      className={`w-10 h-5 rounded-full p-0.5 transition flex items-center shrink-0 ${
                                        camAutoMirrorFront
                                          ? 'bg-sky-400 justify-end'
                                          : 'bg-slate-600 justify-start'
                                      }`}
                                    >
                                      <span className="w-4 h-4 rounded-full bg-white shadow" />
                                    </span>
                                  </button>

                                  <button
                                    onClick={() => setCamAutoSelectPdf((v) => !v)}
                                    className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left"
                                  >
                                    <div>
                                      <div className="text-xs font-bold text-white">
                                        Otomatis Masuk Tabel PDF
                                      </div>
                                      <div className="text-[10px] text-slate-400">
                                        Foto baru langsung tercentang ke laporan
                                      </div>
                                    </div>
                                    <span
                                      className={`w-10 h-5 rounded-full p-0.5 transition flex items-center shrink-0 ${
                                        camAutoSelectPdf
                                          ? 'bg-emerald-500 justify-end'
                                          : 'bg-slate-600 justify-start'
                                      }`}
                                    >
                                      <span className="w-4 h-4 rounded-full bg-white shadow" />
                                    </span>
                                  </button>
                                </div>

                                <div className="grid grid-cols-2 gap-2 pb-1">
                                  <button
                                    onClick={() => {
                                      setCamMenuOpen(false);
                                      if (fileInputRef.current) fileInputRef.current.click();
                                    }}
                                    className="inline-flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold py-2.5 px-2.5 rounded-xl"
                                  >
                                    <Icon name="camera" className="w-3.5 h-3.5" />
                                    Kamera HP (HDR)
                                  </button>
                                  <button
                                    onClick={() => {
                                      setCamMenuOpen(false);
                                      if (galleryInputRef.current) galleryInputRef.current.click();
                                    }}
                                    className="inline-flex items-center justify-center gap-1.5 bg-white/10 hover:bg-white/15 border border-white/15 text-white text-[11px] font-bold py-2.5 px-2.5 rounded-xl"
                                  >
                                    <Icon name="image" className="w-3.5 h-3.5" />
                                    Impor Galeri
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                {/* ---------- TAB 4: PDF TABEL FOTO ---------- */}
                {activeTab === 'pdf' && activeProject && (
                  <div
                    className="flex-1 flex flex-col overflow-y-auto pb-20 print-wrapper"
                    style={
                      IS_PROD_BUILD
                        ? { paddingBottom: 'calc(5rem + env(safe-area-inset-bottom, 0px))' }
                        : undefined
                    }
                  >
                    <div className="no-print bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h2 className="text-sm font-extrabold">Generator PDF Tabel Foto</h2>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {selectedPdfPhotos.length} foto • {pdfPages.length || 0} halaman (
                            {pdfPaper} {pdfOrientation === 'portrait' ? 'Portrait' : 'Landscape'})
                          </p>
                        </div>
                        <div className="relative shrink-0">
                          <button
                            onClick={() => setExportMenuOpen((v) => !v)}
                            className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow active:scale-95 transition"
                          >
                            <Icon name="printer" className="w-4 h-4" />
                            <span>Cetak / PDF</span>
                            <Icon
                              name="chevron-down"
                              className={`w-3.5 h-3.5 transition-transform ${
                                exportMenuOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                          {exportMenuOpen && (
                            <div className="absolute right-0 top-full mt-1 w-52 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden z-30">
                              <button
                                onClick={() => {
                                  setExportMenuOpen(false);
                                  if (selectedPdfPhotos.length === 0) {
                                    showToast('Pilih minimal 1 foto di tab Galeri dulu');
                                    return;
                                  }
                                  showToast('Membuka dialog cetak / Simpan sebagai PDF…');
                                  setTimeout(() => window.print(), 150);
                                }}
                                className="flex items-center gap-2 w-full px-4 py-2.5 text-left text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <Icon name="printer" className="w-4 h-4" />
                                Cetak / PDF
                              </button>
                              <button
                                onClick={() => {
                                  setExportMenuOpen(false);
                                  handleExportWord();
                                }}
                                className="flex items-center gap-2 w-full px-4 py-2.5 text-left text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <Icon name="file-text" className="w-4 h-4" />
                                Cetak Word
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/70 p-2 rounded-xl border border-slate-200 dark:border-slate-700">
                          <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
                            Kertas
                          </span>
                          <div className="flex gap-1">
                            {['A4', 'F4'].map((paper) => (
                              <button
                                key={paper}
                                onClick={() => setPdfPaper(paper)}
                                className={`text-[10.5px] font-bold px-2.5 py-1 rounded-lg ${
                                  pdfPaper === paper
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                {paper}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/70 p-2 rounded-xl border border-slate-200 dark:border-slate-700">
                          <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
                            Arah
                          </span>
                          <div className="relative">
                            <button
                              onClick={() => setPdfOrientationOpen((v) => !v)}
                              className="flex items-center gap-1.5 text-[10.5px] font-bold px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                            >
                              {pdfOrientation === 'portrait' ? 'Portrait' : 'Landscape'}
                              <Icon
                                name="chevron-down"
                                className={`w-3 h-3 text-slate-400 transition-transform ${
                                  pdfOrientationOpen ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                            {pdfOrientationOpen && (
                              <div className="absolute right-0 top-full mt-1 w-32 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden z-30">
                                {[
                                  { k: 'portrait', l: 'Portrait' },
                                  { k: 'landscape', l: 'Landscape' },
                                ].map((o) => (
                                  <button
                                    key={o.k}
                                    onClick={() => {
                                      setPdfOrientation(o.k);
                                      setPdfOrientationOpen(false);
                                    }}
                                    className={`flex items-center justify-between w-full px-3 py-2 text-left text-[10.5px] font-bold transition ${
                                      pdfOrientation === o.k
                                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                    }`}
                                  >
                                    {o.l}
                                    {pdfOrientation === o.k && (
                                      <Icon name="check" className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div>
                        <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400 block mb-1.5">
                          Tata Letak Tabel Foto
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                          {Object.entries(LAYOUT_PRESETS).map(([key, cfg]) => (
                            <button
                              key={key}
                              onClick={() => setPdfLayout(key)}
                              className={`text-left p-2 rounded-xl border transition ${
                                pdfLayout === key
                                  ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-800 dark:text-blue-200'
                                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              <div className="text-[11px] font-extrabold">{cfg.label}</div>
                              <div className="text-[9.5px] opacity-75">{cfg.desc}</div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <input
                          type="text"
                          value={pdfTitle}
                          onChange={(e) => setPdfTitle(e.target.value)}
                          placeholder="Judul Kop Laporan"
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-[11.5px] font-bold focus:outline-none focus:ring-1 focus:ring-blue-400"
                        />
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            onClick={() => setPdfShowHeaderBoard((v) => !v)}
                            className={`text-[10px] font-bold px-2 py-1 rounded-lg border ${
                              pdfShowHeaderBoard
                                ? 'bg-blue-600 text-white border-blue-500'
                                : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            Info Board
                          </button>
                          <button
                            onClick={() => setPdfShowStatus((v) => !v)}
                            className={`text-[10px] font-bold px-2 py-1 rounded-lg border ${
                              pdfShowStatus
                                ? 'bg-blue-600 text-white border-blue-500'
                                : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            Badge Status
                          </button>
                          <button
                            onClick={() => setPdfShowSign((v) => !v)}
                            className={`text-[10px] font-bold px-2 py-1 rounded-lg border ${
                              pdfShowSign
                                ? 'bg-blue-600 text-white border-blue-500'
                                : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            Tanda Tangan
                          </button>
                          <button
                            onClick={() => setPdfWatermarkOn((v) => !v)}
                            className={`text-[10px] font-bold px-2 py-1 rounded-lg border ${
                              pdfWatermarkOn
                                ? 'bg-amber-500 text-slate-950 border-amber-400'
                                : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            Watermark
                          </button>
                        </div>
                      </div>

                      {pdfWatermarkOn && (
                        <div className="flex items-center gap-2">
                          <span className="text-[10.5px] font-bold text-slate-500">Teks WM:</span>
                          <input
                            type="text"
                            value={pdfWatermarkText}
                            onChange={(e) => setPdfWatermarkText(e.target.value)}
                            className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-[11px] font-bold uppercase"
                          />
                        </div>
                      )}

                      {pdfShowSign && (
                        <div className="grid grid-cols-2 gap-2 text-[10.5px]">
                          <div className="space-y-1 bg-slate-50 dark:bg-slate-800/60 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                            <input
                              type="text"
                              value={pdfSignLeftRole}
                              onChange={(e) => setPdfSignLeftRole(e.target.value)}
                              className="w-full bg-transparent border-b border-slate-300 dark:border-slate-600 font-semibold focus:outline-none"
                            />
                            <input
                              type="text"
                              value={pdfSignLeftName}
                              onChange={(e) => setPdfSignLeftName(e.target.value)}
                              className="w-full bg-transparent font-bold focus:outline-none"
                            />
                          </div>
                          <div className="space-y-1 bg-slate-50 dark:bg-slate-800/60 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                            <input
                              type="text"
                              value={pdfSignRightRole}
                              onChange={(e) => setPdfSignRightRole(e.target.value)}
                              className="w-full bg-transparent border-b border-slate-300 dark:border-slate-600 font-semibold focus:outline-none"
                            />
                            <input
                              type="text"
                              value={pdfSignRightName}
                              onChange={(e) => setPdfSignRightName(e.target.value)}
                              className="w-full bg-transparent font-bold focus:outline-none"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="pdf-print-root flex-1 bg-slate-300 dark:bg-slate-950 p-3 sm:p-5 flex flex-col items-center gap-5 print-wrapper">
                      {pdfPages.length === 0 ? (
                        <div className="no-print bg-white dark:bg-slate-800 rounded-2xl p-8 text-center max-w-sm border border-dashed border-slate-400">
                          <p className="text-sm font-bold">Belum ada foto terpilih</p>
                          <p className="text-xs text-slate-500 mt-1">
                            Centang foto di tab Galeri terlebih dahulu untuk menyusun tabel PDF.
                          </p>
                          <button
                            onClick={() => setActiveTab('galeri')}
                            className="mt-3 bg-blue-600 text-white text-xs font-bold px-4 py-2 rounded-xl"
                          >
                            Buka Galeri
                          </button>
                        </div>
                      ) : (
                        pdfPages.map((pagePhotos, pageIdx) => {
                          const isFirst = pageIdx === 0;
                          const isLast = pageIdx === pdfPages.length - 1;
                          const preset = LAYOUT_PRESETS[pdfLayout];
                          const globalStart = pageIdx * preset.perPage;

                          return (
                            <div
                              key={pageIdx}
                              className={`pdf-sheet pdf-sheet--${pdfOrientation} pdf-layout-${pdfLayout} relative w-full bg-white text-slate-900 shadow-xl rounded-sm overflow-hidden flex flex-col justify-between p-4 sm:p-6 border border-slate-300`}
                              style={{
                                maxWidth: pdfOrientation === 'portrait' ? '580px' : '780px',
                                minHeight: pdfOrientation === 'portrait' ? '760px' : '540px',
                              }}
                            >
                              {pdfWatermarkOn && (
                                <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden z-0">
                                  <div
                                    className="text-4xl sm:text-5xl font-black tracking-[0.22em] text-slate-900/10 uppercase select-none whitespace-nowrap"
                                    style={{ transform: 'rotate(-32deg)' }}
                                  >
                                    {pdfWatermarkText || 'DRAFT'}
                                  </div>
                                </div>
                              )}

                              <div className="relative z-10 flex-1 flex flex-col">
                                <div className="border-b-2 border-slate-900 pb-2 mb-3 flex items-start justify-between gap-2">
                                  {pdfOrientation === 'landscape' ? (
                                    <div className="w-full text-center">
                                      <div className="text-[11px] sm:text-xs font-black tracking-wide uppercase">
                                        {pdfTitle || 'LAPORAN DOKUMENTASI FOTO PROYEK'}
                                      </div>
                                      <div className="text-[9.5px] text-slate-600 font-semibold">
                                        {activeProject.name} • No: {activeProject.docNo || '-'}
                                      </div>
                                    </div>
                                  ) : (
                                    <div>
                                      <div className="text-[11px] sm:text-xs font-black tracking-wide uppercase">
                                        {pdfTitle || 'LAPORAN DOKUMENTASI FOTO PROYEK'}
                                      </div>
                                      <div className="text-[9.5px] text-slate-600 font-semibold">
                                        {activeProject.name} • No: {activeProject.docNo || '-'}
                                      </div>
                                    </div>
                                  )}
                                  <div className="text-right text-[9px] text-slate-600 shrink-0">
                                    <div className="font-bold text-slate-800">{pdfPaper}</div>
                                    <div>
                                      Hal {pageIdx + 1} / {pdfPages.length}
                                    </div>
                                  </div>
                                </div>

                                {isFirst && pdfShowHeaderBoard && (
                                  <table className="w-full border-collapse text-[9.5px] mb-3 border border-slate-400">
                                    <tbody>
                                      <tr>
                                        <td className="border border-slate-400 bg-slate-100 font-bold px-2 py-1 w-24">
                                          Nama Proyek
                                        </td>
                                        <td className="border border-slate-400 px-2 py-1 font-semibold">
                                          {activeProject.name}
                                        </td>
                                        <td className="border border-slate-400 bg-slate-100 font-bold px-2 py-1 w-20">
                                          Tanggal
                                        </td>
                                        <td className="border border-slate-400 px-2 py-1">
                                          {activeProject.date}
                                        </td>
                                      </tr>
                                      <tr>
                                        <td className="border border-slate-400 bg-slate-100 font-bold px-2 py-1">
                                          Lokasi
                                        </td>
                                        <td className="border border-slate-400 px-2 py-1">
                                          {activeProject.location}
                                        </td>
                                        <td className="border border-slate-400 bg-slate-100 font-bold px-2 py-1">
                                          Klien
                                        </td>
                                        <td className="border border-slate-400 px-2 py-1">
                                          {activeProject.client}
                                        </td>
                                      </tr>
                                      <tr>
                                        <td className="border border-slate-400 bg-slate-100 font-bold px-2 py-1">
                                          Deskripsi
                                        </td>
                                        <td className="border border-slate-400 px-2 py-1" colSpan={3}>
                                          {activeProject.description}
                                        </td>
                                      </tr>
                                    </tbody>
                                  </table>
                                )}

                                {preset.mode === 'table' ? (
                                  <table className="w-full border-collapse border border-slate-400 text-[9.5px]">
                                    <thead>
                                      <tr className="bg-slate-100 text-slate-800">
                                        <th className="border border-slate-400 px-1.5 py-1 w-7">
                                          No
                                        </th>
                                        <th className="border border-slate-400 px-1.5 py-1 w-44">
                                          Dokumentasi Foto
                                        </th>
                                        <th className="border border-slate-400 px-2 py-1 text-left">
                                          Uraian &amp; Area
                                        </th>
                                        <th className="border border-slate-400 px-1.5 py-1 w-16">
                                          Status
                                        </th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {pagePhotos.map((ph, i) => {
                                        const st = STATUS_STYLES[ph.status] || STATUS_STYLES.OK;
                                        return (
                                          <tr key={ph.id} className="pdf-card-keep">
                                            <td className="border border-slate-400 px-1.5 py-1 text-center font-bold">
                                              {globalStart + i + 1}
                                            </td>
                                            <td className="border border-slate-400 p-1">
                                              <img
                                                src={ph.url}
                                                alt={ph.caption}
                                                className="pdf-photo-img w-full aspect-[4/3] object-cover rounded-[2px]"
                                              />
                                            </td>
                                            <td className="border border-slate-400 px-2 py-1.5 align-top">
                                              <div className="font-bold text-slate-900">
                                                {ph.caption}
                                              </div>
                                              <div className="text-[8.5px] text-slate-600 mt-0.5">
                                                Area: {ph.area}
                                              </div>
                                              <div className="text-[8.5px] text-slate-500">
                                                Waktu: {ph.timestamp}
                                              </div>
                                            </td>
                                            <td className="border border-slate-400 px-1.5 py-1 text-center">
                                              {pdfShowStatus && (
                                                <span
                                                  className="inline-block text-[8.5px] font-extrabold px-1.5 py-0.5 rounded border"
                                                  style={{
                                                    color: st.print,
                                                    backgroundColor: st.printBg,
                                                    borderColor: st.print,
                                                  }}
                                                >
                                                  {ph.status}
                                                </span>
                                              )}
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                ) : (
                                  <div
                                    className={`grid gap-2.5 ${
                                      preset.cols === 2 ? 'grid-cols-2' : 'grid-cols-1'
                                    }`}
                                  >
                                    {pagePhotos.map((ph, i) => {
                                      const st = STATUS_STYLES[ph.status] || STATUS_STYLES.OK;
                                      return (
                                        <div
                                          key={ph.id}
                                          className="pdf-card-keep border border-slate-400 rounded-[2px] overflow-hidden flex flex-col bg-white"
                                        >
                                          <div className="bg-slate-100 border-b border-slate-300 px-2 py-1 flex items-center justify-between gap-1 text-[8.5px]">
                                            <span className="font-extrabold truncate">
                                              Foto #{globalStart + i + 1} — {ph.area}
                                            </span>
                                            {pdfShowStatus && (
                                              <span
                                                className="font-extrabold px-1.5 py-0.5 rounded border shrink-0"
                                                style={{
                                                  color: st.print,
                                                  backgroundColor: st.printBg,
                                                  borderColor: st.print,
                                                }}
                                              >
                                                {ph.status}
                                              </span>
                                            )}
                                          </div>
                                          <div className="p-1.5 bg-white">
                                            <img
                                              src={ph.url}
                                              alt={ph.caption}
                                              className={`pdf-photo-img w-full object-cover ${
                                                pdfLayout === '1x2'
                                                  ? 'aspect-[16/9]'
                                                  : 'aspect-[4/3]'
                                              }`}
                                            />
                                          </div>
                                          <div className="border-t border-slate-300 px-2 py-1.5 bg-slate-50/70">
                                            <div className="text-[9px] font-bold text-slate-900 leading-tight">
                                              {ph.caption}
                                            </div>
                                            <div className="text-[7.5px] text-slate-500 mt-0.5">
                                              {ph.timestamp}
                                            </div>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>

                              <div className="relative z-10 mt-4 pt-2">
                                {isLast && pdfShowSign && (
                                  <div className="grid grid-cols-2 gap-6 text-center text-[9.5px] border-t border-slate-300 pt-3 mb-2">
                                    <div>
                                      <div className="text-slate-600">{pdfSignLeftRole}</div>
                                      <div className="h-11" />
                                      <div className="font-extrabold underline">
                                        ( {pdfSignLeftName || '................'} )
                                      </div>
                                    </div>
                                    <div>
                                      <div className="text-slate-600">{pdfSignRightRole}</div>
                                      <div className="h-11" />
                                      <div className="font-extrabold underline">
                                        ( {pdfSignRightName || '................'} )
                                      </div>
                                    </div>
                                  </div>
                                )}

                                <div className="border-t border-slate-300 pt-1 flex items-center justify-between text-[8px] text-slate-500">
                                  <span>Disusun offline via Be'me</span>
                                  <span>
                                    Halaman {pageIdx + 1} dari {pdfPages.length}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {activeTab !== 'proyek' && !activeProject && (
                  <div className="no-print flex-1 flex flex-col items-center justify-center p-6 text-center">
                    <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
                      Belum ada proyek yang dipilih
                    </p>
                    <button
                      onClick={openCreateProjectModal}
                      className="mt-3 bg-blue-600 text-white text-xs font-bold px-4 py-2 rounded-xl"
                    >
                      + Buat Proyek Baru
                    </button>
                  </div>
                )}

                </div>

                <div className="no-print absolute bottom-0 inset-x-0 z-30 flex justify-center pb-4">
                  <div className="relative">
                    <button
                      onClick={() => setNavOpen((v) => !v)}
                      className="flex items-center gap-2 bg-white/95 dark:bg-slate-900/95 backdrop-blur border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl px-4 py-2.5"
                    >
                      <Icon
                        name={
                          activeTab === 'proyek'
                            ? 'folder'
                            : activeTab === 'galeri'
                            ? 'image'
                            : activeTab === 'kamera'
                            ? 'camera'
                            : 'file-text'
                        }
                        className="w-5 h-5 text-blue-600 dark:text-blue-400"
                      />
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        {activeTab === 'proyek'
                          ? 'Proyek'
                          : activeTab === 'galeri'
                          ? 'Galeri'
                          : activeTab === 'kamera'
                          ? 'Kamera'
                          : 'PDF'}
                      </span>
                      <Icon
                        name="chevron-down"
                        className={`w-4 h-4 text-slate-400 transition-transform ${
                          navOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {navOpen && (
                      <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-56 bg-white/95 dark:bg-slate-900/95 backdrop-blur border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden z-40">
                        {[
                          { id: 'proyek', label: 'Proyek', icon: 'folder' },
                          { id: 'galeri', label: 'Galeri', icon: 'image' },
                          { id: 'kamera', label: 'Kamera', icon: 'camera' },
                          { id: 'pdf', label: 'PDF', icon: 'file-text' },
                        ].map((tab) => (
                          <button
                            key={tab.id}
                            onClick={() => {
                              setActiveTab(tab.id);
                              setNavOpen(false);
                            }}
                            className={`flex items-center gap-2 w-full px-4 py-2.5 text-left text-xs font-bold transition ${
                              activeTab === tab.id
                                ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            <Icon name={tab.icon} className="w-4 h-4" />
                            <span>{tab.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

              {toast && (
                <div
                  className="no-print absolute bottom-20 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[11.5px] font-semibold px-4 py-2 rounded-full shadow-xl max-w-[90%] truncate z-50 border border-slate-700"
                  style={
                    IS_PROD_BUILD
                      ? { bottom: 'calc(5rem + env(safe-area-inset-bottom, 0px))' }
                      : undefined
                  }
                >
                  {toast}
                </div>
              )}

              {projectModal.open && projectModal.draft && (
                <div className="no-print fixed inset-0 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4 z-50">
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
                    <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                      <h3 className="text-sm font-extrabold">
                        {projectModal.mode === 'create' ? 'Proyek Baru' : 'Edit Info Proyek'}
                      </h3>
                      <button
                        onClick={() =>
                          setProjectModal({ open: false, mode: 'create', draft: null })
                        }
                        className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Icon name="x" className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="p-4 space-y-2.5 text-xs">
                      <div>
                        <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">
                          Nama Proyek *
                        </label>
                        <input
                          type="text"
                          value={projectModal.draft.name}
                          onChange={(e) =>
                            setProjectModal((m) => ({
                              ...m,
                              draft: { ...m.draft, name: e.target.value },
                            }))
                          }
                          placeholder="Contoh: Inspeksi Panel Gedung C"
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 font-semibold"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">
                            Klien / Unit
                          </label>
                          <input
                            type="text"
                            value={projectModal.draft.client}
                            onChange={(e) =>
                              setProjectModal((m) => ({
                                ...m,
                                draft: { ...m.draft, client: e.target.value },
                              }))
                            }
                            placeholder="PT Contoh Karya"
                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2"
                          />
                        </div>
                        <div>
                          <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">
                            Tanggal
                          </label>
                          <input
                            type="text"
                            value={projectModal.draft.date}
                            onChange={(e) =>
                              setProjectModal((m) => ({
                                ...m,
                                draft: { ...m.draft, date: e.target.value },
                              }))
                            }
                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">
                          Lokasi
                        </label>
                        <input
                          type="text"
                          value={projectModal.draft.location}
                          onChange={(e) =>
                            setProjectModal((m) => ({
                              ...m,
                              draft: { ...m.draft, location: e.target.value },
                            }))
                          }
                          placeholder="Kawasan Industri, Kota"
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">
                          Nomor Dokumen (Header PDF)
                        </label>
                        <input
                          type="text"
                          value={projectModal.draft.docNo}
                          onChange={(e) =>
                            setProjectModal((m) => ({
                              ...m,
                              draft: { ...m.draft, docNo: e.target.value },
                            }))
                          }
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">
                          Deskripsi Singkat
                        </label>
                        <textarea
                          rows={2}
                          value={projectModal.draft.description}
                          onChange={(e) =>
                            setProjectModal((m) => ({
                              ...m,
                              draft: { ...m.draft, description: e.target.value },
                            }))
                          }
                          placeholder="Lingkup pekerjaan atau catatan pemeriksaan…"
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">
                          Gaya Stempel Info Board
                        </label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[
                            { k: 'bottom-left', l: 'Bawah Kiri' },
                            { k: 'full-bar', l: 'Bar Penuh' },
                            { k: 'off', l: 'Nonaktif' },
                          ].map((opt) => (
                            <button
                              key={opt.k}
                              type="button"
                              onClick={() =>
                                setProjectModal((m) => ({
                                  ...m,
                                  draft: { ...m.draft, stampStyle: opt.k },
                                }))
                              }
                              className={`py-1.5 rounded-lg border font-bold text-[11px] ${
                                projectModal.draft.stampStyle === opt.k
                                  ? 'bg-blue-600 text-white border-blue-500'
                                  : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700'
                              }`}
                            >
                              {opt.l}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                      <button
                        onClick={() =>
                          setProjectModal({ open: false, mode: 'create', draft: null })
                        }
                        className="text-xs font-bold px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600"
                      >
                        Batal
                      </button>
                      <button
                        onClick={saveProjectModal}
                        className="text-xs font-bold px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        Simpan Proyek
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {fullscreenPhoto && (
                <div
                  className="no-print fixed inset-0 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 z-50"
                  onClick={() => setFullscreenPhoto(null)}
                >
                  <div
                    className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2 text-white">
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold truncate">
                          {fullscreenPhoto.caption}
                        </div>
                        <div className="text-[10.5px] text-slate-400">
                          {fullscreenPhoto.area} • {fullscreenPhoto.timestamp}
                          {fullscreenPhoto.cameraFacing
                            ? ` • Kamera ${fullscreenPhoto.cameraFacing}`
                            : ''}
                          {fullscreenPhoto.mirrored ? ' • Mirror' : ''}
                        </div>
                      </div>
                      <button
                        onClick={() => setFullscreenPhoto(null)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white"
                      >
                        <Icon name="x" className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="bg-black flex items-center justify-center max-h-[62vh] overflow-hidden">
                      <img
                        src={fullscreenPhoto.url}
                        alt={fullscreenPhoto.caption}
                        className="max-h-[62vh] w-auto object-contain"
                      />
                    </div>
                    <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 bg-slate-900 text-white">
                      <div className="flex gap-1.5">
                        {['OK', 'Progres', 'NOK'].map((st) => (
                          <button
                            key={st}
                            onClick={() =>
                              updatePhotoField(fullscreenPhoto.id, { status: st })
                            }
                            className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                              fullscreenPhoto.status === st
                                ? STATUS_STYLES[st].solid
                                : 'bg-slate-800 border-slate-700 text-slate-300'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => togglePhotoSelected(fullscreenPhoto.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold px-3 py-1.5 rounded-lg bg-blue-600 text-white"
                        >
                          <Icon
                            name={fullscreenPhoto.selected ? 'check-square' : 'square'}
                            className="w-3.5 h-3.5"
                          />
                          {fullscreenPhoto.selected ? 'Masuk PDF' : 'Pilih ke PDF'}
                        </button>
                        <button
                          onClick={() => requestDeletePhoto(fullscreenPhoto)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold px-3 py-1.5 rounded-lg bg-rose-600 text-white"
                        >
                          <Icon name="trash" className="w-3.5 h-3.5" /> Hapus
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {confirmDialog && (
                <div className="no-print fixed inset-0 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4 z-50">
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-xs p-5 shadow-2xl">
                    <h3 className="text-sm font-extrabold">{confirmDialog.title}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                      {confirmDialog.message}
                    </p>
                    <div className="mt-4 flex justify-end gap-2">
                      <button
                        onClick={() => setConfirmDialog(null)}
                        className="text-xs font-bold px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600"
                      >
                        Batal
                      </button>
                      <button
                        onClick={confirmDialog.onConfirm}
                        className="text-xs font-bold px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white"
                      >
                        {confirmDialog.confirmLabel || 'Ya, Lanjutkan'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

// ============================================================
// KOMPONEN OVERLAY INFO BOARD (ANTI-MIRROR)
// ============================================================
function InfoBoardOverlay({ project, style = 'bottom-left' }) {
  if (!project || style === 'off') return null;

  const projectName = project.name || 'Proyek Tanpa Nama';
  const location = project.location || '-';
  const date = project.date || '-';
  const description = project.description || '';

  if (style === 'full-bar') {
    return (
      <div className="absolute inset-x-0 bottom-0 bg-slate-950/75 backdrop-blur-[2px] border-t-2 border-amber-400 px-2.5 py-1.5 text-white pointer-events-none select-none">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-extrabold tracking-tight truncate">
            {projectName}
          </span>
          <span className="text-[8.5px] font-semibold text-amber-300 shrink-0 whitespace-nowrap">
            {date}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 text-[8.5px] text-slate-200 leading-tight mt-0.5">
          <span className="truncate">{location}</span>
          {description && (
            <span className="truncate text-slate-300 max-w-[52%] text-right">
              {description}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="absolute left-2 bottom-2 max-w-[82%] bg-slate-950/75 backdrop-blur-[2px] border-l-[3px] border-amber-400 rounded-r-lg px-2 py-1.5 text-white shadow pointer-events-none select-none">
      <div className="text-[10px] font-extrabold leading-tight truncate">
        {projectName}
      </div>
      <div className="text-[8.5px] text-slate-200 leading-tight truncate mt-0.5">
        {location} • {date}
      </div>
      {description && (
        <div className="text-[8px] text-slate-300 leading-tight truncate mt-0.5">
          {description}
        </div>
      )}
    </div>
  );
}

// ============================================================
// KOMPONEN IKON SVG INLINE
// ============================================================
function Icon({ name, className = 'w-4 h-4', strokeWidth = 2 }) {
  let content = null;

  switch (name) {
    case 'grid':
      content = (
        <>
          <rect x="3" y="3" width="7" height="7" rx="1.2" />
          <rect x="14" y="3" width="7" height="7" rx="1.2" />
          <rect x="14" y="14" width="7" height="7" rx="1.2" />
          <rect x="3" y="14" width="7" height="7" rx="1.2" />
        </>
      );
      break;
    case 'smartphone':
      content = (
        <>
          <rect x="5" y="2" width="14" height="20" rx="2.5" />
          <line x1="12" y1="18" x2="12.01" y2="18" />
        </>
      );
      break;
    case 'monitor':
      content = (
        <>
          <rect x="2" y="3" width="20" height="14" rx="2" />
          <line x1="8" y1="21" x2="16" y2="21" />
          <line x1="12" y1="17" x2="12" y2="21" />
        </>
      );
      break;
    case 'plane':
      content = (
        <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
      );
      break;
    case 'sun':
      content = (
        <>
          <circle cx="12" cy="12" r="4.5" />
          <line x1="12" y1="2" x2="12" y2="4.5" />
          <line x1="12" y1="19.5" x2="12" y2="22" />
          <line x1="4.93" y1="4.93" x2="6.7" y2="6.7" />
          <line x1="17.3" y1="17.3" x2="19.07" y2="19.07" />
          <line x1="2" y1="12" x2="4.5" y2="12" />
          <line x1="19.5" y1="12" x2="22" y2="12" />
          <line x1="4.93" y1="19.07" x2="6.7" y2="17.3" />
          <line x1="17.3" y1="6.7" x2="19.07" y2="4.93" />
        </>
      );
      break;
    case 'moon':
      content = <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />;
      break;
    case 'rotate':
      content = (
        <>
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
        </>
      );
      break;
    case 'wifi':
      content = (
        <>
          <path d="M5 12.55a11 11 0 0 1 14.08 0" />
          <path d="M1.42 9a16 16 0 0 1 21.16 0" />
          <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
          <line x1="12" y1="20" x2="12.01" y2="20" />
        </>
      );
      break;
    case 'check':
      content = <polyline points="20 6 9 17 4 12" />;
      break;
    case 'plus':
      content = (
        <>
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </>
      );
      break;
    case 'search':
      content = (
        <>
          <circle cx="11" cy="11" r="7.5" />
          <line x1="20.5" y1="20.5" x2="16.5" y2="16.5" />
        </>
      );
      break;
    case 'camera':
      content = (
        <>
          <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
          <circle cx="12" cy="13" r="4" />
        </>
      );
      break;
    case 'map-pin':
      content = (
        <>
          <path d="M21 10c0 7-9 12-9 12s-9-5-9-12a9 9 0 0 1 18 0z" />
          <circle cx="12" cy="10" r="3" />
        </>
      );
      break;
    case 'calendar':
      content = (
        <>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </>
      );
      break;
    case 'file-text':
      content = (
        <>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
          <line x1="10" y1="9" x2="8" y2="9" />
        </>
      );
      break;
    case 'edit':
      content = (
        <>
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
          <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
        </>
      );
      break;
    case 'trash':
      content = (
        <>
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
          <path d="M10 11v6" />
          <path d="M14 11v6" />
        </>
      );
      break;
    case 'clipboard':
      content = (
        <>
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
          <rect x="8" y="2" width="8" height="4" rx="1" />
        </>
      );
      break;
    case 'x':
      content = (
        <>
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </>
      );
      break;
    case 'check-square':
      content = (
        <>
          <polyline points="9 11 12 14 22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </>
      );
      break;
    case 'square':
      content = <rect x="3" y="3" width="18" height="18" rx="2" />;
      break;
    case 'image':
      content = (
        <>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </>
      );
      break;
    case 'maximize':
      content = (
        <>
          <path d="M15 3h6v6" />
          <path d="M9 21H3v-6" />
          <line x1="21" y1="3" x2="14" y2="10" />
          <line x1="3" y1="21" x2="10" y2="14" />
        </>
      );
      break;
    case 'arrow-up':
      content = (
        <>
          <line x1="12" y1="19" x2="12" y2="5" />
          <polyline points="5 12 12 5 19 12" />
        </>
      );
      break;
    case 'arrow-down':
      content = (
        <>
          <line x1="12" y1="5" x2="12" y2="19" />
          <polyline points="19 12 12 19 5 12" />
        </>
      );
      break;
    case 'zap':
      content = <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />;
      break;
    case 'zap-off':
      content = (
        <>
          <polyline points="12.41 6.75 13 2 10.57 4.92" />
          <polyline points="18.57 12.91 21 10 15.66 10" />
          <polyline points="8 8 3 14 12 14 11 22 16 16" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </>
      );
      break;
    case 'mirror':
      content = (
        <>
          <line x1="12" y1="3" x2="12" y2="21" strokeDasharray="2.5 2.5" />
          <polygon points="9 7 3 12 9 17 9 7" />
          <polygon points="15 7 21 12 15 17 15 7" />
        </>
      );
      break;
    case 'timer':
      content = (
        <>
          <line x1="10" y1="2" x2="14" y2="2" />
          <line x1="12" y1="14" x2="15" y2="11" />
          <circle cx="12" cy="14" r="8" />
        </>
      );
      break;
    case 'frame':
      content = (
        <>
          <path d="M3 8V5a2 2 0 0 1 2-2h3" />
          <path d="M16 3h3a2 2 0 0 1 2 2v3" />
          <path d="M21 16v3a2 2 0 0 1-2 2h-3" />
          <path d="M8 21H5a2 2 0 0 1-2-2v-3" />
        </>
      );
      break;
    case 'settings':
      content = (
        <>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </>
      );
      break;
    case 'chevron-down':
      content = <polyline points="6 9 12 15 18 9" />;
      break;
    case 'info':
      content = (
        <>
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </>
      );
      break;
    case 'layers':
      content = (
        <>
          <polygon points="12 2 2 7 12 12 22 7 12 2" />
          <polyline points="2 17 12 22 22 17" />
          <polyline points="2 12 12 17 22 12" />
        </>
      );
      break;
    case 'flip-camera':
      content = (
        <>
          <path d="M20 11a8 8 0 0 0-14.9-4L3 9" />
          <polyline points="3 4 3 9 8 9" />
          <path d="M4 13a8 8 0 0 0 14.9 4l2.1-2" />
          <polyline points="21 20 21 15 16 15" />
        </>
      );
      break;
    case 'sliders':
      content = (
        <>
          <line x1="4" y1="21" x2="4" y2="14" />
          <line x1="4" y1="10" x2="4" y2="3" />
          <line x1="12" y1="21" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12" y2="3" />
          <line x1="20" y1="21" x2="20" y2="16" />
          <line x1="20" y1="12" x2="20" y2="3" />
          <line x1="1" y1="14" x2="7" y2="14" />
          <line x1="9" y1="8" x2="15" y2="8" />
          <line x1="17" y1="16" x2="23" y2="16" />
        </>
      );
      break;
    case 'printer':
      content = (
        <>
          <polyline points="6 9 6 2 18 2 18 9" />
          <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
          <rect x="6" y="14" width="12" height="8" />
        </>
      );
      break;
    case 'folder':
      content = (
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
      );
      break;
    default:
      return null;
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {content}
    </svg>
  );
}

// ============================================================
// HELPER CANVAS & KOMPRESI GAMBAR
// ============================================================
function drawRoundedRect(ctx, x, y, width, height, radius = 6) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function truncateCanvasText(ctx, text, maxWidth) {
  const str = String(text || '');
  if (!str || ctx.measureText(str).width <= maxWidth) return str;
  let out = str;
  while (out.length > 0 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return out ? `${out}…` : '';
}

function burnInfoBoardOnCanvas(ctx, w, h, info = {}) {
  if (!ctx || !info || info.style === 'off') return;
  const base = Math.max(320, Math.min(w, h));
  const titleSize = Math.max(13, Math.round(base * 0.036));
  const metaSize = Math.max(10, Math.round(base * 0.026));
  const padX = Math.max(10, Math.round(base * 0.028));
  const padY = Math.max(8, Math.round(base * 0.022));
  const lineGap = Math.max(4, Math.round(metaSize * 0.35));

  const projectName = info.projectName || 'Proyek Lapangan';
  const locDate = `${info.location || '-'} • ${info.date || '-'}`;
  const desc = info.description || '';

  ctx.save();
  ctx.textBaseline = 'top';

  if (info.style === 'full-bar') {
    const barH = padY * 2 + titleSize + metaSize + lineGap + (desc ? metaSize + lineGap : 0);
    const barY = h - barH;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
    ctx.fillRect(0, barY, w, barH);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(0, barY, w, Math.max(3, Math.round(base * 0.006)));

    const maxW = w - padX * 2;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${titleSize}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(truncateCanvasText(ctx, projectName, maxW), padX, barY + padY);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = `600 ${metaSize}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(
      truncateCanvasText(ctx, locDate, maxW),
      padX,
      barY + padY + titleSize + lineGap
    );

    if (desc) {
      ctx.fillStyle = '#CBD5E1';
      ctx.font = `500 ${metaSize}px system-ui, -apple-system, sans-serif`;
      ctx.fillText(
        truncateCanvasText(ctx, desc, maxW),
        padX,
        barY + padY + titleSize + metaSize + lineGap * 2
      );
    }
  } else {
    const margin = Math.max(10, Math.round(base * 0.025));
    const boxW = Math.min(w - margin * 2, Math.max(240, Math.round(w * 0.72)));
    const boxH = padY * 2 + titleSize + metaSize + lineGap + (desc ? metaSize + lineGap : 0);
    const boxX = margin;
    const boxY = h - boxH - margin;
    const accentW = Math.max(4, Math.round(base * 0.008));

    ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, Math.max(6, Math.round(base * 0.015)));
    ctx.fill();

    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(boxX, boxY, accentW, boxH);

    const textX = boxX + accentW + padX;
    const maxW = boxW - accentW - padX * 2;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${titleSize}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(truncateCanvasText(ctx, projectName, maxW), textX, boxY + padY);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = `600 ${metaSize}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(
      truncateCanvasText(ctx, locDate, maxW),
      textX,
      boxY + padY + titleSize + lineGap
    );

    if (desc) {
      ctx.fillStyle = '#CBD5E1';
      ctx.font = `500 ${metaSize}px system-ui, -apple-system, sans-serif`;
      ctx.fillText(
        truncateCanvasText(ctx, desc, maxW),
        textX,
        boxY + padY + titleSize + metaSize + lineGap * 2
      );
    }
  }

  ctx.restore();
}

function drawTechnicalSceneArtwork(ctx, w, h, scene) {
  const cx = w / 2;
  const cy = h / 2;
  const unit = Math.min(w, h);

  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  if (scene === 'selfie') {
    bgGrad.addColorStop(0, '#1E293B');
    bgGrad.addColorStop(1, '#451A03');
  } else if (scene === 'building' || scene === 'crane' || scene === 'hook') {
    bgGrad.addColorStop(0, '#0F172A');
    bgGrad.addColorStop(0.55, '#1E3A5F');
    bgGrad.addColorStop(1, '#334155');
  } else if (scene === 'compressor') {
    bgGrad.addColorStop(0, '#0F172A');
    bgGrad.addColorStop(1, '#1E293B');
  } else {
    bgGrad.addColorStop(0, '#0F172A');
    bgGrad.addColorStop(1, '#172554');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  const step = Math.max(24, Math.round(unit * 0.08));
  for (let x = 0; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  ctx.save();
  switch (scene) {
    case 'compressor': {
      ctx.fillStyle = '#0284C7';
      drawRoundedRect(ctx, cx - unit * 0.34, cy - unit * 0.05, unit * 0.68, unit * 0.28, unit * 0.12);
      ctx.fill();
      ctx.fillStyle = '#334155';
      drawRoundedRect(ctx, cx - unit * 0.24, cy - unit * 0.24, unit * 0.26, unit * 0.19, 8);
      ctx.fill();
      ctx.fillStyle = '#475569';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(cx - unit * 0.22 + i * unit * 0.04, cy - unit * 0.22, unit * 0.02, unit * 0.15);
      }
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(cx + unit * 0.18, cy - unit * 0.17, unit * 0.07, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(cx + unit * 0.18, cy - unit * 0.17);
      ctx.lineTo(cx + unit * 0.22, cy - unit * 0.21);
      ctx.stroke();
      break;
    }
    case 'cable': {
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, cy - unit * 0.18, w, unit * 0.36);
      const colors = ['#EF4444', '#F59E0B', '#0F172A', '#3B82F6', '#22C55E'];
      colors.forEach((col, i) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(8, unit * 0.032);
        ctx.beginPath();
        ctx.moveTo(0, cy - unit * 0.12 + i * unit * 0.06);
        ctx.bezierCurveTo(
          w * 0.35,
          cy - unit * 0.14 + i * unit * 0.06,
          w * 0.65,
          cy - unit * 0.09 + i * unit * 0.06,
          w,
          cy - unit * 0.12 + i * unit * 0.06
        );
        ctx.stroke();
      });
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(w * 0.25, cy - unit * 0.19, 6, unit * 0.38);
      ctx.fillRect(w * 0.72, cy - unit * 0.19, 6, unit * 0.38);
      break;
    }
    case 'meter': {
      ctx.fillStyle = '#F59E0B';
      drawRoundedRect(ctx, cx - unit * 0.2, cy - unit * 0.34, unit * 0.4, unit * 0.62, 18);
      ctx.fill();
      ctx.fillStyle = '#1E293B';
      drawRoundedRect(ctx, cx - unit * 0.16, cy - unit * 0.29, unit * 0.32, unit * 0.52, 12);
      ctx.fill();
      ctx.fillStyle = '#A3E635';
      drawRoundedRect(ctx, cx - unit * 0.12, cy - unit * 0.24, unit * 0.24, unit * 0.14, 6);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.font = `800 ${Math.round(unit * 0.06)}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('381.4V', cx, cy - unit * 0.17);
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(cx, cy + unit * 0.04, unit * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, cy + unit * 0.04);
      ctx.lineTo(cx + unit * 0.06, cy - unit * 0.02);
      ctx.stroke();
      break;
    }
    case 'hook': {
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx - unit * 0.05, 0);
      ctx.lineTo(cx - unit * 0.05, cy - unit * 0.18);
      ctx.moveTo(cx + unit * 0.05, 0);
      ctx.lineTo(cx + unit * 0.05, cy - unit * 0.18);
      ctx.stroke();
      ctx.fillStyle = '#EAB308';
      drawRoundedRect(ctx, cx - unit * 0.14, cy - unit * 0.22, unit * 0.28, unit * 0.22, 10);
      ctx.fill();
      ctx.fillStyle = '#1E293B';
      for (let i = -2; i <= 2; i++) {
        ctx.fillRect(cx + i * unit * 0.05 - 5, cy - unit * 0.22, 10, unit * 0.06);
      }
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = Math.max(12, unit * 0.045);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx, cy + unit * 0.08);
      ctx.arc(cx - unit * 0.02, cy + unit * 0.16, unit * 0.09, -Math.PI / 2, Math.PI * 1.15);
      ctx.stroke();
      break;
    }
    case 'cctv': {
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 0, unit * 0.18, h);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(unit * 0.16, cy - unit * 0.05);
      ctx.lineTo(cx - unit * 0.12, cy - unit * 0.05);
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      drawRoundedRect(ctx, cx - unit * 0.14, cy - unit * 0.14, unit * 0.36, unit * 0.16, 10);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.ellipse(cx + unit * 0.22, cy - unit * 0.06, unit * 0.03, unit * 0.075, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(cx + unit * 0.14, cy - unit * 0.1, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'building': {
      ctx.fillStyle = '#334155';
      ctx.fillRect(cx - unit * 0.36, cy - unit * 0.26, unit * 0.72, unit * 0.56);
      ctx.fillStyle = '#0EA5E9';
      ctx.fillRect(cx - unit * 0.38, cy - unit * 0.29, unit * 0.76, unit * 0.04);
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#7DD3FC' : '#BAE6FD';
          ctx.fillRect(
            cx - unit * 0.28 + c * unit * 0.15,
            cy - unit * 0.18 + r * unit * 0.14,
            unit * 0.1,
            unit * 0.08
          );
        }
      }
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(cx - unit * 0.09, cy + unit * 0.18, unit * 0.18, unit * 0.12);
      break;
    }
    case 'crane': {
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(0, cy - unit * 0.22, w, unit * 0.12);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(cx - unit * 0.1, cy - unit * 0.14, unit * 0.2, unit * 0.12);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - unit * 0.03, cy - unit * 0.02);
      ctx.lineTo(cx - unit * 0.03, cy + unit * 0.16);
      ctx.moveTo(cx + unit * 0.03, cy - unit * 0.02);
      ctx.lineTo(cx + unit * 0.03, cy + unit * 0.16);
      ctx.stroke();
      ctx.fillStyle = '#EAB308';
      drawRoundedRect(ctx, cx - unit * 0.08, cy + unit * 0.14, unit * 0.16, unit * 0.1, 6);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.font = `800 ${Math.round(unit * 0.045)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SWL 10 TON', cx, cy - unit * 0.16);
      break;
    }
    case 'selfie': {
      ctx.fillStyle = '#334155';
      drawRoundedRect(ctx, w * 0.68, h * 0.14, unit * 0.26, unit * 0.44, 8);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(cx - unit * 0.04, cy - unit * 0.12, unit * 0.13, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(cx - unit * 0.19, cy - unit * 0.13, unit * 0.3, unit * 0.03);
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(cx - unit * 0.04, cy - unit * 0.05, unit * 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#EA580C';
      drawRoundedRect(ctx, cx - unit * 0.22, cy + unit * 0.07, unit * 0.36, unit * 0.32, 22);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(cx - unit * 0.14, cy + unit * 0.07, unit * 0.035, unit * 0.32);
      ctx.fillRect(cx + unit * 0.02, cy + unit * 0.07, unit * 0.035, unit * 0.32);
      break;
    }
    case 'panel':
    default: {
      ctx.fillStyle = '#334155';
      drawRoundedRect(ctx, cx - unit * 0.28, cy - unit * 0.34, unit * 0.56, unit * 0.62, 12);
      ctx.fill();
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 4;
      ctx.stroke();
      ['#EF4444', '#F59E0B', '#22C55E'].forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(cx - unit * 0.12 + i * unit * 0.12, cy - unit * 0.25, unit * 0.025, 0, Math.PI * 2);
        ctx.fill();
      });
      [cy - unit * 0.1, cy + unit * 0.06].forEach((rowY) => {
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(cx - unit * 0.22, rowY, unit * 0.44, unit * 0.1);
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = '#E2E8F0';
          ctx.fillRect(cx - unit * 0.2 + i * unit * 0.068, rowY + 4, unit * 0.056, unit * 0.08);
          ctx.fillStyle = i % 2 === 0 ? '#1E293B' : '#2563EB';
          ctx.fillRect(
            cx - unit * 0.19 + i * unit * 0.068,
            rowY + unit * 0.03,
            unit * 0.036,
            unit * 0.028
          );
        }
      });
      ctx.fillStyle = '#94A3B8';
      ctx.font = `700 ${Math.round(unit * 0.035)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('PANEL SDP', cx, cy + unit * 0.22);
      break;
    }
  }
  ctx.restore();
}

function createTechnicalSceneDataUrl(scene, caption, info = {}, opts = {}) {
  try {
    const ratioCfg = ASPECT_RATIOS[opts.aspectRatio] || ASPECT_RATIOS['4:3'];
    const w = ratioCfg.simW || 800;
    const h = ratioCfg.simH || 600;
    const zoom = Math.max(1, Number(opts.zoom) || 1);

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(opts.mirrored ? -zoom : zoom, zoom);
    ctx.translate(-w / 2, -h / 2);
    drawTechnicalSceneArtwork(ctx, w, h, scene);
    ctx.restore();

    if (caption) {
      ctx.save();
      ctx.font = '700 13px system-ui, -apple-system, sans-serif';
      const label = truncateCanvasText(ctx, caption, Math.round(w * 0.56));
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.58)';
      drawRoundedRect(ctx, w - tw - 26, 12, tw + 14, 24, 6);
      ctx.fill();
      ctx.fillStyle = '#F8FAFC';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, w - tw - 19, 24);
      ctx.restore();
    }

    burnInfoBoardOnCanvas(ctx, w, h, info);
    return canvas.toDataURL('image/jpeg', 0.86);
  } catch (err) {
    return '';
  }
}

function processRealImageFile(file, info = {}, opts = {}) {
  return new Promise((resolve, reject) => {
    try {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
      reader.onabort = () => reject(new Error('Pembacaan gambar dibatalkan'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Format gambar tidak dapat dimuat'));
        img.onload = () => {
          try {
            const maxW = Number(opts.maxW) || 1280;
            const quality = Number(opts.quality) || 0.85;
            const srcW = img.naturalWidth || img.width || 800;
            const srcH = img.naturalHeight || img.height || 600;
            const scale = srcW > maxW ? maxW / srcW : 1;
            const outW = Math.max(1, Math.round(srcW * scale));
            const outH = Math.max(1, Math.round(srcH * scale));

            const canvas = document.createElement('canvas');
            canvas.width = outW;
            canvas.height = outH;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              reject(new Error('Canvas tidak tersedia'));
              return;
            }

            if (opts.mirrored) {
              ctx.save();
              ctx.translate(outW, 0);
              ctx.scale(-1, 1);
              ctx.drawImage(img, 0, 0, outW, outH);
              ctx.restore();
            } else {
              ctx.drawImage(img, 0, 0, outW, outH);
            }

            burnInfoBoardOnCanvas(ctx, outW, outH, info);
            resolve(canvas.toDataURL('image/jpeg', quality));
          } catch (err) {
            reject(err);
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    } catch (err) {
      reject(err);
    }
  });
}

// ============================================================
// DATA CONTOH AWAL (OFFLINE)
// ============================================================
function buildSeedProjects() {
  const p1Info = {
    projectName: 'Inspeksi Panel & MEP Gedung B',
    location: 'Kawasan Industri KIMA, Makassar',
    date: '28 Des 2026',
    description: 'Pemeriksaan rutin panel distribusi LV & jalur kabel utama',
    style: 'bottom-left',
  };
  const p2Info = {
    projectName: 'Riksa Uji Crane & Hoist Area 2',
    location: 'Dermaga Logistik Blok C',
    date: '27 Des 2026',
    description: 'Inspeksi visual hoist, wire rope & kait angkat',
    style: 'full-bar',
  };
  const p3Info = {
    projectName: 'Perawatan Kompresor Utilitas',
    location: 'Ruang Mesin Utilitas Lantai 1',
    date: '26 Des 2026',
    description: 'Cek tekanan kerja, filter udara & kondisi fisik unit',
    style: 'bottom-left',
  };

  return [
    {
      id: 'prj-panel-01',
      name: p1Info.projectName,
      client: 'PT Nusantara Energi',
      location: p1Info.location,
      date: p1Info.date,
      description: p1Info.description,
      docNo: 'LHP/2026/001',
      stampStyle: p1Info.style,
      photos: [
        {
          id: 'ph-101',
          caption: 'Kondisi Panel Distribusi SDP Lantai 1',
          area: 'Ruang Panel',
          status: 'OK',
          timestamp: '28 Des 2026, 09:15',
          selected: true,
          stamped: true,
          cameraFacing: 'Belakang',
          mirrored: false,
          url: createTechnicalSceneDataUrl('panel', 'Panel SDP Lt.1', p1Info),
        },
        {
          id: 'ph-102',
          caption: 'Pengukuran Tegangan R-S-T pada Busbar',
          area: 'Kompartemen Utama',
          status: 'OK',
          timestamp: '28 Des 2026, 09:32',
          selected: true,
          stamped: true,
          cameraFacing: 'Belakang',
          mirrored: false,
          url: createTechnicalSceneDataUrl('meter', 'Uji 381.4 V', p1Info),
        },
        {
          id: 'ph-103',
          caption: 'Perapihan Cable Tray Feeder Timur',
          area: 'Koridor Servis',
          status: 'Progres',
          timestamp: '28 Des 2026, 10:08',
          selected: true,
          stamped: true,
          cameraFacing: 'Belakang',
          mirrored: false,
          url: createTechnicalSceneDataUrl('cable', 'Cable Tray', p1Info),
        },
        {
          id: 'ph-104',
          caption: 'Pemasangan CCTV Pengawas Area Panel',
          area: 'Akses Timur',
          status: 'OK',
          timestamp: '28 Des 2026, 10:45',
          selected: true,
          stamped: true,
          cameraFacing: 'Belakang',
          mirrored: false,
          url: createTechnicalSceneDataUrl('cctv', 'Kamera Bay 2', p1Info),
        },
      ],
    },
    {
      id: 'prj-crane-02',
      name: p2Info.projectName,
      client: 'PT Pelabuhan Mandiri',
      location: p2Info.location,
      date: p2Info.date,
      description: p2Info.description,
      docNo: 'LHP/2026/002',
      stampStyle: p2Info.style,
      photos: [
        {
          id: 'ph-201',
          caption: 'Girder & Trolley Overhead Crane 10 Ton',
          area: 'Workshop Bay 2',
          status: 'OK',
          timestamp: '27 Des 2026, 13:20',
          selected: true,
          stamped: true,
          cameraFacing: 'Belakang',
          mirrored: false,
          url: createTechnicalSceneDataUrl('crane', 'Overhead Crane', p2Info),
        },
        {
          id: 'ph-202',
          caption: 'Safety Latch Hook Perlu Penggantian',
          area: 'Blok Kait',
          status: 'NOK',
          timestamp: '27 Des 2026, 13:48',
          selected: true,
          stamped: true,
          cameraFacing: 'Belakang',
          mirrored: false,
          url: createTechnicalSceneDataUrl('hook', 'Temuan Hook', p2Info),
        },
        {
          id: 'ph-203',
          caption: 'Dokumentasi Kehadiran Inspektor Lapangan',
          area: 'Area Uji',
          status: 'OK',
          timestamp: '27 Des 2026, 14:10',
          selected: true,
          stamped: true,
          cameraFacing: 'Depan',
          mirrored: false,
          url: createTechnicalSceneDataUrl('selfie', 'Inspektor K3', p2Info),
        },
      ],
    },
    {
      id: 'prj-comp-03',
      name: p3Info.projectName,
      client: 'Internal Fasilitas',
      location: p3Info.location,
      date: p3Info.date,
      description: p3Info.description,
      docNo: 'LHP/2026/003',
      stampStyle: p3Info.style,
      photos: [
        {
          id: 'ph-301',
          caption: 'Unit Kompresor Utama & Manometer 7 Bar',
          area: 'Ruang Utilitas',
          status: 'Progres',
          timestamp: '26 Des 2026, 15:05',
          selected: true,
          stamped: true,
          cameraFacing: 'Belakang',
          mirrored: false,
          url: createTechnicalSceneDataUrl('compressor', 'Kompresor #1', p3Info),
        },
        {
          id: 'ph-302',
          caption: 'Tampak Luar Gedung Ruang Mesin',
          area: 'Sisi Utara',
          status: 'OK',
          timestamp: '26 Des 2026, 15:30',
          selected: true,
          stamped: true,
          cameraFacing: 'Belakang',
          mirrored: false,
          url: createTechnicalSceneDataUrl('building', 'Gedung Utilitas', p3Info),
        },
      ],
    },
  ];
}

// ============================================================
// BACKEND OFFLINE LOKAL (BeMeDB — IndexedDB + Binary Blob)
// ============================================================
function loadLegacyLocalStorageSnapshot() {
  try {
    let raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      for (const legacyKey of LEGACY_STORAGE_KEYS) {
        const found = localStorage.getItem(legacyKey);
        if (found) {
          raw = found;
          break;
        }
      }
    }
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        Array.isArray(parsed) &&
        parsed.length > 0 &&
        parsed.every((p) => p && typeof p === 'object' && Array.isArray(p.photos))
      ) {
        return { projects: parsed, fromLegacy: true };
      }
    }
  } catch (e) {}
  return { projects: buildSeedProjects(), fromLegacy: false };
}

function formatBytes(bytes) {
  const num = Number(bytes) || 0;
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

function dataUrlToBlob(dataUrl) {
  try {
    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) return null;
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx < 0) return null;
    const header = dataUrl.slice(5, commaIdx);
    const body = dataUrl.slice(commaIdx + 1);
    const isBase64 = /;base64/i.test(header);
    const mimeMatch = header.match(/^([^;]+)/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';

    if (isBase64) {
      const binary = atob(body);
      const len = binary.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new Blob([bytes], { type: mimeType });
    }
    return new Blob([decodeURIComponent(body)], { type: mimeType });
  } catch (e) {
    return null;
  }
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    try {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca Blob'));
      reader.onload = () => resolve(String(reader.result || ''));
      reader.readAsDataURL(blob);
    } catch (e) {
      reject(e);
    }
  });
}

function canvasToBlobSafe(canvas, mimeType = 'image/jpeg', quality = 0.85) {
  return new Promise((resolve, reject) => {
    try {
      if (typeof canvas.toBlob === 'function') {
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              try {
                const fallback = dataUrlToBlob(canvas.toDataURL(mimeType, quality));
                if (fallback) resolve(fallback);
                else reject(new Error('Gagal mengonversi kanvas ke Blob'));
              } catch (err) {
                reject(err);
              }
            }
          },
          mimeType,
          quality
        );
      } else {
        const fallback = dataUrlToBlob(canvas.toDataURL(mimeType, quality));
        if (fallback) resolve(fallback);
        else reject(new Error('Canvas.toBlob tidak didukung'));
      }
    } catch (err) {
      reject(err);
    }
  });
}

async function createTechnicalSceneBlob(scene, caption, info = {}, opts = {}) {
  const ratioCfg = ASPECT_RATIOS[opts.aspectRatio] || ASPECT_RATIOS['4:3'];
  const w = ratioCfg.simW || 800;
  const h = ratioCfg.simH || 600;
  const zoom = Math.max(1, Number(opts.zoom) || 1);
  const quality = Number(opts.quality) || 0.86;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak tersedia');

  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(opts.mirrored ? -zoom : zoom, zoom);
  ctx.translate(-w / 2, -h / 2);
  drawTechnicalSceneArtwork(ctx, w, h, scene);
  ctx.restore();

  if (caption) {
    ctx.save();
    ctx.font = '700 13px system-ui, -apple-system, sans-serif';
    const label = truncateCanvasText(ctx, caption, Math.round(w * 0.56));
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.58)';
    drawRoundedRect(ctx, w - tw - 26, 12, tw + 14, 24, 6);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w - tw - 19, 24);
    ctx.restore();
  }

  burnInfoBoardOnCanvas(ctx, w, h, info);
  return canvasToBlobSafe(canvas, 'image/jpeg', quality);
}

function processRealImageFileToBlob(file, info = {}, opts = {}) {
  return new Promise((resolve, reject) => {
    let tempUrl = '';
    try {
      tempUrl = URL.createObjectURL(file);
    } catch (e) {
      tempUrl = '';
    }

    const cleanupTemp = () => {
      if (tempUrl) {
        try {
          URL.revokeObjectURL(tempUrl);
        } catch (e) {}
      }
    };

    const loadIntoCanvas = (src) => {
      const img = new Image();
      img.onerror = () => {
        cleanupTemp();
        reject(new Error('Format gambar tidak dapat dimuat'));
      };
      img.onload = async () => {
        try {
          const maxW = Number(opts.maxW) || 1280;
          const quality = Number(opts.quality) || 0.85;
          const srcW = img.naturalWidth || img.width || 800;
          const srcH = img.naturalHeight || img.height || 600;
          const scale = srcW > maxW ? maxW / srcW : 1;
          const outW = Math.max(1, Math.round(srcW * scale));
          const outH = Math.max(1, Math.round(srcH * scale));

          const canvas = document.createElement('canvas');
          canvas.width = outW;
          canvas.height = outH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            cleanupTemp();
            reject(new Error('Canvas tidak tersedia'));
            return;
          }

          if (opts.mirrored) {
            ctx.save();
            ctx.translate(outW, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(img, 0, 0, outW, outH);
            ctx.restore();
          } else {
            ctx.drawImage(img, 0, 0, outW, outH);
          }

          burnInfoBoardOnCanvas(ctx, outW, outH, info);
          const blob = await canvasToBlobSafe(canvas, 'image/jpeg', quality);
          cleanupTemp();
          resolve({
            blob,
            sizeBytes: blob.size || 0,
            mimeType: blob.type || 'image/jpeg',
            width: outW,
            height: outH,
          });
        } catch (err) {
          cleanupTemp();
          reject(err);
        }
      };
      img.src = src;
    };

    if (tempUrl) {
      loadIntoCanvas(tempUrl);
    } else {
      try {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
        reader.onload = () => loadIntoCanvas(reader.result);
        reader.readAsDataURL(file);
      } catch (err) {
        reject(err);
      }
    }
  });
}

function idbReq(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Operasi IndexedDB gagal'));
  });
}

function idbTxDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Transaksi IndexedDB gagal'));
    tx.onabort = () => reject(tx.error || new Error('Transaksi IndexedDB dibatalkan'));
  });
}

function openBeMeDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB tidak didukung'));
      return;
    }

    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error('Timeout koneksi IndexedDB'));
      }
    }, 3000);

    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (ev) => {
        const db = ev.target.result;
        if (!db.objectStoreNames.contains(IDB_STORES.PROJECTS)) {
          db.createObjectStore(IDB_STORES.PROJECTS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(IDB_STORES.PHOTOS)) {
          const photoStore = db.createObjectStore(IDB_STORES.PHOTOS, { keyPath: 'id' });
          photoStore.createIndex('by_project', 'projectId', { unique: false });
        }
        if (!db.objectStoreNames.contains(IDB_STORES.MEDIA)) {
          const mediaStore = db.createObjectStore(IDB_STORES.MEDIA, { keyPath: 'id' });
          mediaStore.createIndex('by_project', 'projectId', { unique: false });
        }
        if (!db.objectStoreNames.contains(IDB_STORES.META)) {
          db.createObjectStore(IDB_STORES.META, { keyPath: 'key' });
        }
      };
      req.onblocked = () => {};
      req.onerror = () => {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          reject(req.error || new Error('Gagal membuka IndexedDB'));
        }
      };
      req.onsuccess = () => {
        clearTimeout(timer);
        const db = req.result;
        if (settled) {
          try {
            db.close();
          } catch (e) {}
          return;
        }
        settled = true;
        db.onversionchange = () => {
          try {
            db.close();
          } catch (e) {}
        };
        resolve(db);
      };
    } catch (err) {
      clearTimeout(timer);
      if (!settled) {
        settled = true;
        reject(err);
      }
    }
  });
}

const BeMeDB = {
  async countProjects(db) {
    if (!db) return 0;
    const tx = db.transaction([IDB_STORES.PROJECTS], 'readonly');
    return idbReq(tx.objectStore(IDB_STORES.PROJECTS).count());
  },

  async putMeta(db, key, value) {
    if (!db) return;
    const tx = db.transaction([IDB_STORES.META], 'readwrite');
    tx.objectStore(IDB_STORES.META).put({ key, value, updatedAt: Date.now() });
    return idbTxDone(tx);
  },

  async putProjectRecord(db, project, photoIds = []) {
    if (!db || !project || !project.id) return;
    const { photos, ...meta } = project;
    const tx = db.transaction([IDB_STORES.PROJECTS], 'readwrite');
    tx.objectStore(IDB_STORES.PROJECTS).put({
      ...meta,
      photoIds: Array.isArray(photoIds) ? photoIds : [],
      updatedAt: Date.now(),
    });
    return idbTxDone(tx);
  },

  async patchProjectMeta(db, projectId, patch) {
    if (!db || !projectId || !patch) return;
    const tx = db.transaction([IDB_STORES.PROJECTS], 'readwrite');
    const store = tx.objectStore(IDB_STORES.PROJECTS);
    const getReq = store.get(projectId);
    getReq.onsuccess = () => {
      const existing = getReq.result;
      if (!existing) return;
      const { photos, ...safePatch } = patch;
      store.put({
        ...existing,
        ...safePatch,
        id: projectId,
        photoIds: Array.isArray(safePatch.photoIds)
          ? safePatch.photoIds
          : existing.photoIds || [],
        updatedAt: Date.now(),
      });
    };
    return idbTxDone(tx);
  },

  async updateProjectPhotoIds(db, projectId, photoIds) {
    if (!db || !projectId || !Array.isArray(photoIds)) return;
    return BeMeDB.patchProjectMeta(db, projectId, { photoIds });
  },

  async deleteProject(db, projectId) {
    if (!db || !projectId) return;
    const tx = db.transaction(
      [IDB_STORES.PROJECTS, IDB_STORES.PHOTOS, IDB_STORES.MEDIA],
      'readwrite'
    );
    const photoStore = tx.objectStore(IDB_STORES.PHOTOS);
    const mediaStore = tx.objectStore(IDB_STORES.MEDIA);

    const pKeysReq = photoStore.index('by_project').getAllKeys(projectId);
    pKeysReq.onsuccess = () => {
      (pKeysReq.result || []).forEach((k) => photoStore.delete(k));
    };

    const mKeysReq = mediaStore.index('by_project').getAllKeys(projectId);
    mKeysReq.onsuccess = () => {
      (mKeysReq.result || []).forEach((k) => mediaStore.delete(k));
    };

    tx.objectStore(IDB_STORES.PROJECTS).delete(projectId);
    return idbTxDone(tx);
  },

  async putPhotosBatch(db, projectId, items) {
    if (!db || !projectId || !Array.isArray(items) || items.length === 0) return;
    const tx = db.transaction(
      [IDB_STORES.PROJECTS, IDB_STORES.PHOTOS, IDB_STORES.MEDIA],
      'readwrite'
    );
    const prjStore = tx.objectStore(IDB_STORES.PROJECTS);
    const photoStore = tx.objectStore(IDB_STORES.PHOTOS);
    const mediaStore = tx.objectStore(IDB_STORES.MEDIA);

    const newIds = [];
    const now = Date.now();
    items.forEach(({ photoMeta, blob }) => {
      if (!photoMeta || !photoMeta.id) return;
      newIds.push(photoMeta.id);
      photoStore.put({ ...photoMeta, projectId, updatedAt: now });
      if (blob) {
        mediaStore.put({
          id: photoMeta.id,
          projectId,
          blob,
          sizeBytes: blob.size || 0,
          mimeType: blob.type || photoMeta.mimeType || 'image/jpeg',
          updatedAt: now,
        });
      }
    });

    const getPrjReq = prjStore.get(projectId);
    getPrjReq.onsuccess = () => {
      const existing = getPrjReq.result;
      if (!existing) return;
      const oldIds = Array.isArray(existing.photoIds) ? existing.photoIds : [];
      const mergedIds = [...newIds, ...oldIds.filter((id) => !newIds.includes(id))];
      prjStore.put({ ...existing, photoIds: mergedIds, updatedAt: now });
    };

    return idbTxDone(tx);
  },

  async patchPhotoMeta(db, photoId, patch) {
    if (!db || !photoId || !patch) return;
    const tx = db.transaction([IDB_STORES.PHOTOS], 'readwrite');
    const store = tx.objectStore(IDB_STORES.PHOTOS);
    const getReq = store.get(photoId);
    getReq.onsuccess = () => {
      const existing = getReq.result;
      if (!existing) return;
      const { url, ...safePatch } = patch;
      store.put({
        ...existing,
        ...safePatch,
        id: photoId,
        updatedAt: Date.now(),
      });
    };
    return idbTxDone(tx);
  },

  async patchManyPhotosMeta(db, photoIds, patch) {
    if (!db || !Array.isArray(photoIds) || photoIds.length === 0 || !patch) return;
    const tx = db.transaction([IDB_STORES.PHOTOS], 'readwrite');
    const store = tx.objectStore(IDB_STORES.PHOTOS);
    const now = Date.now();
    const { url, ...safePatch } = patch;
    photoIds.forEach((photoId) => {
      const getReq = store.get(photoId);
      getReq.onsuccess = () => {
        const existing = getReq.result;
        if (!existing) return;
        store.put({ ...existing, ...safePatch, id: photoId, updatedAt: now });
      };
    });
    return idbTxDone(tx);
  },

  async deletePhoto(db, projectId, photoId) {
    if (!db || !photoId) return;
    const tx = db.transaction(
      [IDB_STORES.PROJECTS, IDB_STORES.PHOTOS, IDB_STORES.MEDIA],
      'readwrite'
    );
    tx.objectStore(IDB_STORES.PHOTOS).delete(photoId);
    tx.objectStore(IDB_STORES.MEDIA).delete(photoId);
    if (projectId) {
      const prjStore = tx.objectStore(IDB_STORES.PROJECTS);
      const getReq = prjStore.get(projectId);
      getReq.onsuccess = () => {
        const existing = getReq.result;
        if (!existing) return;
        const nextIds = (existing.photoIds || []).filter((id) => id !== photoId);
        prjStore.put({ ...existing, photoIds: nextIds, updatedAt: Date.now() });
      };
    }
    return idbTxDone(tx);
  },

  async loadAllProjects(db, createUrl) {
    const tx = db.transaction(
      [IDB_STORES.PROJECTS, IDB_STORES.PHOTOS, IDB_STORES.MEDIA, IDB_STORES.META],
      'readonly'
    );
    const [rawProjects, rawPhotos, rawMedia, rawMeta] = await Promise.all([
      idbReq(tx.objectStore(IDB_STORES.PROJECTS).getAll()),
      idbReq(tx.objectStore(IDB_STORES.PHOTOS).getAll()),
      idbReq(tx.objectStore(IDB_STORES.MEDIA).getAll()),
      idbReq(tx.objectStore(IDB_STORES.META).getAll()),
    ]);

    const meta = {};
    (rawMeta || []).forEach((m) => {
      if (m && m.key) meta[m.key] = m.value;
    });

    const photoMap = new Map();
    (rawPhotos || []).forEach((ph) => photoMap.set(ph.id, ph));

    const mediaMap = new Map();
    (rawMedia || []).forEach((md) => mediaMap.set(md.id, md));

    const orderList = Array.isArray(meta.project_order) ? meta.project_order : [];
    const orderIndex = new Map(orderList.map((id, idx) => [id, idx]));

    const sortedProjects = [...(rawProjects || [])].sort((a, b) => {
      const ia = orderIndex.has(a.id) ? orderIndex.get(a.id) : 99999;
      const ib = orderIndex.has(b.id) ? orderIndex.get(b.id) : 99999;
      if (ia !== ib) return ia - ib;
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });

    const hydratedProjects = sortedProjects.map((prj) => {
      const { photoIds, ...prjMeta } = prj;
      const orderedIds = Array.isArray(photoIds) ? photoIds : [];
      const photos = [];
      const used = new Set();

      const buildPhotoObj = (ph) => {
        if (!ph) return null;
        const md = mediaMap.get(ph.id);
        let url = '';
        if (md && md.blob && typeof createUrl === 'function') {
          url = createUrl(ph.id, md.blob, md.mimeType || ph.mimeType || 'image/jpeg');
        }
        return {
          ...ph,
          sizeBytes: (md && md.sizeBytes) || ph.sizeBytes || 0,
          mimeType: (md && md.mimeType) || ph.mimeType || 'image/jpeg',
          url,
        };
      };

      orderedIds.forEach((id) => {
        if (used.has(id)) return;
        const ph = photoMap.get(id);
        if (ph) {
          used.add(id);
          photos.push(buildPhotoObj(ph));
        }
      });

      (rawPhotos || []).forEach((ph) => {
        if (ph.projectId === prj.id && !used.has(ph.id)) {
          photos.push(buildPhotoObj(ph));
        }
      });

      return { ...prjMeta, photos };
    });

    return { projects: hydratedProjects, meta };
  },

  async replaceAllProjects(db, projectsList, options = {}) {
    const clearFirst = Boolean(options.clearFirst);
    const markMigrated = Boolean(options.markMigrated);
    const createUrl = options.createUrl;
    const now = Date.now();

    const preparedProjects = [];
    const preparedPhotos = [];
    const preparedMedia = [];
    const uiProjects = [];
    let totalBytes = 0;

    (projectsList || []).forEach((prj, pIdx) => {
      if (!prj || !prj.id) return;
      const { photos, ...prjMeta } = prj;
      const photoList = Array.isArray(photos) ? photos : [];
      const photoIds = [];
      const uiPhotos = [];

      photoList.forEach((ph, idx) => {
        if (!ph || !ph.id) return;
        const { url, _blob, ...phRest } = ph;
        const blob = _blob instanceof Blob ? _blob : dataUrlToBlob(url);
        const sizeBytes = blob ? blob.size || 0 : 0;
        const mimeType = (blob && blob.type) || ph.mimeType || 'image/jpeg';
        totalBytes += sizeBytes;

        const cleanPhotoMeta = {
          ...phRest,
          projectId: prj.id,
          sizeBytes,
          mimeType,
          createdAt: ph.createdAt || now - idx,
          updatedAt: now,
        };
        photoIds.push(ph.id);
        preparedPhotos.push(cleanPhotoMeta);

        if (blob) {
          preparedMedia.push({
            id: ph.id,
            projectId: prj.id,
            blob,
            sizeBytes,
            mimeType,
            updatedAt: now,
          });
        }

        const displayUrl =
          blob && typeof createUrl === 'function' ? createUrl(ph.id, blob, mimeType) : url || '';
        uiPhotos.push({ ...cleanPhotoMeta, url: displayUrl });
      });

      preparedProjects.push({
        ...prjMeta,
        photoIds,
        sortOrder: pIdx,
        updatedAt: now,
      });
      uiProjects.push({ ...prjMeta, photos: uiPhotos });
    });

    const projectOrder = preparedProjects.map((p) => p.id);

    const tx = db.transaction(
      [IDB_STORES.PROJECTS, IDB_STORES.PHOTOS, IDB_STORES.MEDIA, IDB_STORES.META],
      'readwrite'
    );
    const prjStore = tx.objectStore(IDB_STORES.PROJECTS);
    const photoStore = tx.objectStore(IDB_STORES.PHOTOS);
    const mediaStore = tx.objectStore(IDB_STORES.MEDIA);
    const metaStore = tx.objectStore(IDB_STORES.META);

    if (clearFirst) {
      prjStore.clear();
      photoStore.clear();
      mediaStore.clear();
    }

    preparedProjects.forEach((p) => prjStore.put(p));
    preparedPhotos.forEach((ph) => photoStore.put(ph));
    preparedMedia.forEach((md) => mediaStore.put(md));
    metaStore.put({ key: 'project_order', value: projectOrder, updatedAt: now });
    if (markMigrated) {
      metaStore.put({ key: 'migrated_v1', value: true, updatedAt: now });
    }

    await idbTxDone(tx);
    return {
      projects: uiProjects,
      totalPhotos: preparedPhotos.length,
      totalBytes,
    };
  },

  async clearOrphanBlobs(db) {
    if (!db) return 0;
    const readTx = db.transaction([IDB_STORES.PHOTOS, IDB_STORES.MEDIA], 'readonly');
    const [photoKeys, mediaKeys] = await Promise.all([
      idbReq(readTx.objectStore(IDB_STORES.PHOTOS).getAllKeys()),
      idbReq(readTx.objectStore(IDB_STORES.MEDIA).getAllKeys()),
    ]);
    const valid = new Set(photoKeys || []);
    const orphans = (mediaKeys || []).filter((k) => !valid.has(k));
    if (orphans.length === 0) return 0;

    const writeTx = db.transaction([IDB_STORES.MEDIA], 'readwrite');
    const mediaStore = writeTx.objectStore(IDB_STORES.MEDIA);
    orphans.forEach((k) => mediaStore.delete(k));
    await idbTxDone(writeTx);
    return orphans.length;
  },

  async requestPersistentStorage() {
    try {
      if (navigator.storage && typeof navigator.storage.persist === 'function') {
        const already = await navigator.storage.persisted();
        if (already) return true;
        return await navigator.storage.persist();
      }
    } catch (e) {}
    return false;
  },

  async getStorageStats(db, fallbackProjects = []) {
    let persisted = false;
    let quotaBytes = 0;
    let usageBytes = 0;
    try {
      if (navigator.storage && typeof navigator.storage.persisted === 'function') {
        persisted = await navigator.storage.persisted();
      }
      if (navigator.storage && typeof navigator.storage.estimate === 'function') {
        const est = await navigator.storage.estimate();
        quotaBytes = est.quota || 0;
        usageBytes = est.usage || 0;
      }
    } catch (e) {}

    if (!db) {
      let photoCount = 0;
      let totalBlobBytes = 0;
      (fallbackProjects || []).forEach((p) => {
        (p.photos || []).forEach((ph) => {
          photoCount += 1;
          totalBlobBytes += ph.sizeBytes || (ph.url ? ph.url.length : 0);
        });
      });
      return {
        engine: 'localStorage-fallback',
        persisted,
        projectCount: (fallbackProjects || []).length,
        photoCount,
        totalBlobBytes,
        totalBlobFormatted: formatBytes(totalBlobBytes),
        usageBytes,
        usageFormatted: formatBytes(usageBytes),
        quotaBytes,
        quotaFormatted: formatBytes(quotaBytes),
      };
    }

    const tx = db.transaction(
      [IDB_STORES.PROJECTS, IDB_STORES.PHOTOS, IDB_STORES.MEDIA],
      'readonly'
    );
    const [projectCount, photoCount, rawMedia] = await Promise.all([
      idbReq(tx.objectStore(IDB_STORES.PROJECTS).count()),
      idbReq(tx.objectStore(IDB_STORES.PHOTOS).count()),
      idbReq(tx.objectStore(IDB_STORES.MEDIA).getAll()),
    ]);
    let totalBlobBytes = 0;
    (rawMedia || []).forEach((md) => {
      totalBlobBytes += md.sizeBytes || (md.blob ? md.blob.size : 0);
    });

    return {
      engine: 'indexeddb',
      persisted,
      projectCount,
      photoCount,
      totalBlobBytes,
      totalBlobFormatted: formatBytes(totalBlobBytes),
      usageBytes,
      usageFormatted: formatBytes(usageBytes),
      quotaBytes,
      quotaFormatted: formatBytes(quotaBytes),
    };
  },

  validateBackupPayload(payload) {
    if (!payload || typeof payload !== 'object') {
      throw new Error('Format file backup tidak valid');
    }
    if (payload.schema !== BACKUP_SCHEMA) {
      throw new Error(`Skema backup tidak dikenali (diharapkan ${BACKUP_SCHEMA})`);
    }
    if (!Array.isArray(payload.projects)) {
      throw new Error('Data proyek pada file backup tidak lengkap');
    }
    const hasInvalid = payload.projects.some(
      (p) =>
        !p ||
        typeof p !== 'object' ||
        typeof p.id !== 'string' ||
        !p.id.trim() ||
        !Array.isArray(p.photos)
    );
    if (hasInvalid) {
      throw new Error('Terdapat entri proyek yang rusak di dalam file backup');
    }
    return true;
  },

  async exportBackup(db, fallbackProjects = [], extraMeta = {}) {
    if (!db) {
      return {
        schema: BACKUP_SCHEMA,
        appName: "Be'me",
        exportedAt: new Date().toISOString(),
        stats: await BeMeDB.getStorageStats(null, fallbackProjects),
        meta: extraMeta,
        projects: fallbackProjects,
      };
    }

    const tx = db.transaction(
      [IDB_STORES.PROJECTS, IDB_STORES.PHOTOS, IDB_STORES.MEDIA, IDB_STORES.META],
      'readonly'
    );
    const [rawProjects, rawPhotos, rawMedia, rawMeta] = await Promise.all([
      idbReq(tx.objectStore(IDB_STORES.PROJECTS).getAll()),
      idbReq(tx.objectStore(IDB_STORES.PHOTOS).getAll()),
      idbReq(tx.objectStore(IDB_STORES.MEDIA).getAll()),
      idbReq(tx.objectStore(IDB_STORES.META).getAll()),
    ]);

    const meta = { ...extraMeta };
    (rawMeta || []).forEach((m) => {
      if (m && m.key) meta[m.key] = m.value;
    });

    const photoMap = new Map();
    (rawPhotos || []).forEach((ph) => photoMap.set(ph.id, ph));
    const mediaMap = new Map();
    (rawMedia || []).forEach((md) => mediaMap.set(md.id, md));

    const orderList = Array.isArray(meta.project_order) ? meta.project_order : [];
    const orderIndex = new Map(orderList.map((id, idx) => [id, idx]));
    const sortedProjects = [...(rawProjects || [])].sort((a, b) => {
      const ia = orderIndex.has(a.id) ? orderIndex.get(a.id) : 99999;
      const ib = orderIndex.has(b.id) ? orderIndex.get(b.id) : 99999;
      return ia - ib;
    });

    const exportProjects = [];
    let totalBytes = 0;
    let totalPhotos = 0;

    for (const prj of sortedProjects) {
      const { photoIds, ...prjMeta } = prj;
      const photosOut = [];
      const used = new Set();
      for (const id of photoIds || []) {
        if (used.has(id)) continue;
        const ph = photoMap.get(id);
        if (!ph) continue;
        used.add(id);
        const md = mediaMap.get(id);
        const url = md && md.blob ? await blobToDataUrl(md.blob) : '';
        totalBytes += (md && md.sizeBytes) || 0;
        totalPhotos += 1;
        photosOut.push({ ...ph, url });
      }
      for (const ph of rawPhotos || []) {
        if (ph.projectId === prj.id && !used.has(ph.id)) {
          used.add(ph.id);
          const md = mediaMap.get(ph.id);
          const url = md && md.blob ? await blobToDataUrl(md.blob) : '';
          totalBytes += (md && md.sizeBytes) || 0;
          totalPhotos += 1;
          photosOut.push({ ...ph, url });
        }
      }
      exportProjects.push({ ...prjMeta, photos: photosOut });
    }

    return {
      schema: BACKUP_SCHEMA,
      appName: "Be'me",
      exportedAt: new Date().toISOString(),
      stats: {
        projectCount: exportProjects.length,
        photoCount: totalPhotos,
        totalBlobBytes: totalBytes,
        totalBlobFormatted: formatBytes(totalBytes),
      },
      meta,
      projects: exportProjects,
    };
  },
};

// ============================================================
// BOOTSTRAP STANDALONE VITE & REGISTRASI SERVICE WORKER OFFLINE
// ============================================================
function registerBeMeServiceWorker() {
  if (!IS_PROD_BUILD || typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }
  const doRegister = () => {
    navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .then((reg) => {
        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              newWorker.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });
      })
      .catch((err) => {
        console.warn("[Be'me SW] Registrasi gagal:", err);
      });
  };
  if (document.readyState === 'complete') {
    doRegister();
  } else {
    window.addEventListener('load', doRegister, { once: true });
  }
}

if (HAS_MANIFEST && typeof document !== 'undefined') {
  ensureBaseStyles();
  const rootEl = document.getElementById('root');
  if (rootEl && !rootEl.hasChildNodes()) {
    createRoot(rootEl).render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );
  }
  registerBeMeServiceWorker();
}