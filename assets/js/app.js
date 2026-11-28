(() => {
  const STORAGE_KEY = "gramswachh_state_v1";

  const BIN_COLORS = {
    Green: "#16a34a",
    Brown: "#b45309",
    Blue: "#2563eb",
    Red: "#dc2626",
    Black: "#1f2937"
  };

  const CATEGORY_TO_BIN = {
    "Household Organic (Wet)": "Green",
    "Agricultural & Livestock": "Brown",
    "Recyclable Dry Waste": "Blue",
    "Hazardous & E-Waste": "Red",
    "Sanitary & Biomedical": "Black"
  };

  // Synthesized Web Audio Effects (Offline & Zero External Dependencies)
  let audioCtx = null;
  function getAudioCtx() {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) audioCtx = new AudioContext();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playSound(type) {
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const now = ctx.currentTime;

      if (type === "pop") {
        // Satisfying bubble pop for trash toss
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(620, now + 0.12);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (type === "chime") {
        // Bright celebratory chime for sorting / collecting
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(587.33, now); // D5
        osc.frequency.setValueAtTime(880, now + 0.1); // A5
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.36);
      } else if (type === "error") {
        // Soft error buzz
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(120, now + 0.2);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.23);
      } else if (type === "sweep") {
        // Broom sweeping white-noise sound
        const bufferSize = ctx.sampleRate * 0.25;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(800, now);
        filter.Q.setValueAtTime(1.5, now);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(now);
      }
    } catch (_) {
      // Audio autoplay policy fallback
    }
  }

  const DEFAULT_TXS = [
    { id: 3, type: "earned", points: 40, rupeeValue: 20, method: "Pickup Verified", accountRef: "REQ-105", description: "Verified Hazardous E-Waste Pickup (4 kg)", status: "Credited", createdAt: "2026-11-27" },
    { id: 2, type: "earned", points: 100, rupeeValue: 50, method: "Pickup Verified", accountRef: "REQ-103", description: "Verified Recyclable Dry Waste Pickup (10 kg)", status: "Credited", createdAt: "2026-11-26" },
    { id: 1, type: "earned", points: 100, rupeeValue: 50, method: "Segregation Bonus", accountRef: "H-304", description: "Household Source Segregation Registration Bonus", status: "Credited", createdAt: "2026-11-25" }
  ];

  function computeLocalWalletSummary(txs, balance) {
    let totalEarned = 0;
    let totalWithdrawn = 0;
    let lastEarnedPoints = 0;
    let lastEarnedDesc = "";
    for (const tx of txs) {
      if (tx.type === "earned") {
        totalEarned += Number(tx.points || 0);
        if (!lastEarnedPoints) {
          lastEarnedPoints = Number(tx.points || 0);
          lastEarnedDesc = tx.description || "";
        }
      } else if (tx.type === "withdrawn") {
        totalWithdrawn += Number(tx.points || 0);
      }
    }
    return {
      totalEarned,
      totalWithdrawn,
      balance,
      rupeeBalance: Math.round(balance * 0.5 * 100) / 100,
      lastEarnedPoints,
      lastEarnedDesc
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (!parsed.guideItems || !Array.isArray(parsed.guideItems) || parsed.guideItems.length === 0) {
          parsed.guideItems = [...window.GRAMSWACHH_SEED.guideItems];
        }
        if (!Array.isArray(parsed.pointTransactions)) {
          parsed.pointTransactions = [...DEFAULT_TXS];
        }
        if (!parsed.walletSummary) {
          parsed.walletSummary = computeLocalWalletSummary(parsed.pointTransactions, Number(parsed.user?.points ?? 240));
        }
        if (!parsed.auth) {
          parsed.auth = { loggedIn: false, userId: null, username: null, accountType: null, name: null };
        }
        return parsed;
      }
    } catch (_) {
      // Fallback to seed
    }
    return {
      lang: "en",
      auth: { loggedIn: false, userId: null, username: null, accountType: null, name: null },
      user: null,
      compostBags: 42,
      guideItems: [...window.GRAMSWACHH_SEED.guideItems],
      requests: [...(window.GRAMSWACHH_SEED.requests || [])],
      complaints: window.GRAMSWACHH_SEED.complaints.map(c => ({
        ...c,
        photo: c.photo || (window.GRAMSWACHH_SEED.samplePhotos && window.GRAMSWACHH_SEED.samplePhotos.canal) || ""
      })),
      processingLogs: [...window.GRAMSWACHH_SEED.processingLogs],
      wards: [...window.GRAMSWACHH_SEED.wards],
      pointTransactions: [...DEFAULT_TXS],
      walletSummary: computeLocalWalletSummary(DEFAULT_TXS, 240)
    };
  }

  let state = loadState();
  state.pendingSyncQueue = Array.isArray(state.pendingSyncQueue) ? state.pendingSyncQueue : [];
  state.myComplaints = Array.isArray(state.myComplaints) ? state.myComplaints : [];
  state.broadcasts = Array.isArray(state.broadcasts) ? state.broadcasts : [];

  let backendConnected = false;
  let wasConnected = false;
  let manualLangOverride = false;
  let csrfToken = "";
  let currentActiveView = "overview";
  let authPortal = "villager";
  let authMode = "login";
  let lastServerRev = 0;
  let lastSyncTimeLabel = "";
  let syncInFlight = false;
  let authEpoch = 0;
  let authInFlight = 0;
  let syncIntervalId = null;
  let reconnectIntervalId = null;
  let consecutiveFailures = 0;
  const MAX_RETRY_DELAY = 15000;
  const BASE_SYNC_INTERVAL = 3000;
  const RECONNECT_INTERVAL = 2000;
  let simScore = Number(state.analytics?.simScore || 0);
  let simStreak = 0;
  let simDivertedKg = Number(state.analytics?.simDivertedKg || 0);
  const binCounts = { Green: 0, Brown: 0, Blue: 0, Red: 0, Black: 0 };

  const syncChannel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("gramswachh_sync_v1") : null;

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore quota errors
    }
  }

  function formatSyncClock(isoOrNow) {
    try {
      const d = isoOrNow ? new Date(isoOrNow) : new Date();
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
    } catch (_) {
      return "";
    }
  }

  function notifyOtherTabs(sourceAction) {
    try {
      if (syncChannel) {
        syncChannel.postMessage({ type: "db_mutated", action: sourceAction, rev: lastServerRev, ts: Date.now() });
      }
    } catch (_) {
      // Ignore BroadcastChannel errors
    }
  }

  function updateBackendStatusBadge(isOnline) {
    const badge = document.getElementById("syncStatusBadge");
    const textEl = document.getElementById("syncStatusText");
    const metaEl = document.getElementById("syncMetaTag");
    if (!badge || !textEl) return;
    const lang = state.lang || "en";
    const loc = (window.GRAMSWACHH_LOCALES && window.GRAMSWACHH_LOCALES[lang]) || {};
    const qLen = Array.isArray(state.pendingSyncQueue) ? state.pendingSyncQueue.length : 0;

    badge.classList.toggle("is-synced", !!isOnline);
    badge.classList.toggle("is-offline", !isOnline);
    badge.classList.toggle("has-queue", qLen > 0);

    if (isOnline) {
      textEl.dataset.i18n = "backendOnlineBadge";
      textEl.textContent = loc.backendOnlineBadge || "PHP DB Live · Cached";
      if (metaEl) {
        metaEl.textContent = qLen > 0
          ? `Queue (${qLen})`
          : (lastServerRev > 0 ? `#${lastServerRev}${lastSyncTimeLabel ? " · " + lastSyncTimeLabel : ""}` : "");
      }
    } else {
      textEl.dataset.i18n = "offlineBadge";
      textEl.textContent = loc.offlineBadge || "Offline-First Cached";
      if (metaEl) {
        metaEl.textContent = qLen > 0 ? `Queue (${qLen})` : "";
      }
    }
  }

  function enqueueOfflineAction(action, payload) {
    state.pendingSyncQueue = Array.isArray(state.pendingSyncQueue) ? state.pendingSyncQueue : [];
    state.pendingSyncQueue.push({
      id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      action,
      payload,
      queuedAt: new Date().toISOString()
    });
    saveState();
    updateBackendStatusBadge(false);
  }

  async function fetchWithTimeout(url, opts, timeoutMs = 8000) {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    let timer = null;
    if (controller) {
      timer = setTimeout(() => controller.abort(), timeoutMs);
    }
    try {
      return await fetch(url, controller ? { ...opts, signal: controller.signal } : opts);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function markBackendOnline(serverTime) {
    const reconnected = !backendConnected && (wasConnected || consecutiveFailures > 0);
    backendConnected = true;
    wasConnected = true;
    consecutiveFailures = 0;
    lastSyncTimeLabel = formatSyncClock(serverTime);
    updateBackendStatusBadge(true);
    if (reconnected) {
      showToast("🔗 Reconnected to PHP + MySQL Backend!");
      if (Array.isArray(state.pendingSyncQueue) && state.pendingSyncQueue.length > 0) {
        flushSyncQueue();
      }
    }
  }

  function markBackendOffline() {
    backendConnected = false;
    consecutiveFailures++;
    updateBackendStatusBadge(false);
  }

  async function apiRequest(action, payload = null, isFormData = false, queryParams = null) {
    const headers = {};
    if (csrfToken) {
      headers["X-CSRF-Token"] = csrfToken;
    }
    const isGet = !payload;
    const opts = { method: isGet ? "GET" : "POST", headers, credentials: "same-origin", keepalive: !isFormData };
    if (payload) {
      if (isFormData) {
        if (csrfToken && typeof payload.set === "function") {
          payload.set("csrfToken", csrfToken);
        }
        opts.body = payload;
      } else {
        headers["Content-Type"] = "application/json";
        opts.body = JSON.stringify(payload);
      }
    }
    let url = `api/api.php?action=${encodeURIComponent(action)}`;
    if (queryParams && typeof queryParams === "object") {
      const qs = new URLSearchParams(queryParams).toString();
      if (qs) url += `&${qs}`;
    }
    let res;
    const maxAttempts = isGet ? 2 : 1;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        res = await fetchWithTimeout(url, opts, 8000);
        break;
      } catch (_) {
        if (attempt === maxAttempts) {
          markBackendOffline();
          const netErr = new Error("NETWORK_OFFLINE");
          netErr.isNetwork = true;
          throw netErr;
        }
      }
    }
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      markBackendOffline();
      const parseErr = new Error("NON_JSON_BACKEND");
      parseErr.isNetwork = true;
      throw parseErr;
    }
    const json = await res.json();
    if (json && json.csrfToken) {
      csrfToken = json.csrfToken;
    }
    if (json && (json.rev || json.state?.syncRev)) {
      const nextRev = Number(json.rev || json.state?.syncRev || 0);
      if (nextRev > lastServerRev) lastServerRev = nextRev;
    }
    if (!res.ok || !json.ok) {
      const apiErr = new Error(json.error || `Server error (${res.status})`);
      apiErr.code = json.code || "API_ERROR";
      if (res.status >= 500 || ["DB_CONNECT_FAIL", "SERVER_EXCEPTION", "FATAL_ERROR"].includes(apiErr.code)) {
        markBackendOffline();
        apiErr.isNetwork = true;
      }
      throw apiErr;
    }
    markBackendOnline(json.serverTime);
    if (action !== "bootstrap" && action !== "live_sync" && action !== "health") {
      notifyOtherTabs(action);
    }
    return json;
  }

  let flushingQueue = false;
  async function flushSyncQueue() {
    if (flushingQueue || !Array.isArray(state.pendingSyncQueue) || state.pendingSyncQueue.length === 0) {
      return 0;
    }
    flushingQueue = true;
    let flushedCount = 0;
    try {
      while (state.pendingSyncQueue.length > 0) {
        const item = state.pendingSyncQueue[0];
        try {
          await apiRequest(item.action, item.payload);
          state.pendingSyncQueue.shift();
          flushedCount++;
        } catch (err) {
          if (err.isNetwork) {
            break;
          }
          // Drop permanently invalid/unauthorized offline item so queue is never blocked
          state.pendingSyncQueue.shift();
          showToast(`Sync skipped item (${item.action}): ${err.message}`);
        }
      }
      saveState();
      if (flushedCount > 0) {
        updateBackendStatusBadge(backendConnected);
        showToast(`🔄 Synced ${flushedCount} offline action(s) to PHP database!`);
      }
    } finally {
      flushingQueue = false;
    }
    return flushedCount;
  }

  function applySyncedServerState(nextState, detectRemoteChanges = false) {
    if (!nextState) return;
    const prevBroadcastId = state.broadcasts?.[0]?.id;
    const prevPoints = Number(state.user?.points ?? 0);
    const prevWasLoggedIn = !!(state.auth && state.auth.loggedIn);
    const prevCmpStatusMap = {};
    (state.myComplaints || []).forEach(c => { prevCmpStatusMap[c.id] = c.status; });

    const chosenLang = state.lang;
    const preservedQueue = Array.isArray(state.pendingSyncQueue) ? state.pendingSyncQueue : [];
    state = { ...state, ...nextState, pendingSyncQueue: preservedQueue };
    if (nextState.syncRev && Number(nextState.syncRev) > lastServerRev) {
      lastServerRev = Number(nextState.syncRev);
    }
    if (manualLangOverride && chosenLang) {
      state.lang = chosenLang;
    }
    const langSelectEl = document.getElementById("langToggle");
    if (langSelectEl && state.lang) {
      langSelectEl.value = state.lang;
    }

    // Hydrate Sorting Lab counters from DB on initial load or when DB is ahead
    const srvSimScore = Number(state.user?.simScore || state.analytics?.simScore || 0);
    const srvSimKg = Number(state.user?.simDivertedKg || state.analytics?.simDivertedKg || 0);
    if (srvSimScore > simScore) {
      simScore = srvSimScore;
      simDivertedKg = Math.max(simDivertedKg, srvSimKg);
    }

    if (detectRemoteChanges) {
      const nextBroadcast = nextState.broadcasts?.[0];
      if (nextBroadcast && prevBroadcastId && nextBroadcast.id !== prevBroadcastId) {
        playSound("chime");
        showToast(`📢 ${nextBroadcast.message.slice(0, 88)}`);
        const banner = document.getElementById("liveBroadcastBanner");
        if (banner) {
          banner.classList.add("flash-alert");
          setTimeout(() => banner.classList.remove("flash-alert"), 1800);
        }
      }
      if (prevWasLoggedIn && nextState.auth?.loggedIn && nextState.user && Number(nextState.user.points) > prevPoints) {
        const diff = Number(nextState.user.points) - prevPoints;
        playSound("chime");
        flashLastEarnedBanner();
        showToast(`🌟 +${diff} Green Points credited live from Panchayat verification!`);
      }
      if (Array.isArray(nextState.myComplaints)) {
        for (const c of nextState.myComplaints) {
          if (prevCmpStatusMap[c.id] && prevCmpStatusMap[c.id] !== c.status) {
            showToast(`🧹 ${c.id} status updated live to "${c.status}"!`);
          }
        }
      }
    }

    saveState();
    renderAll();
  }

  async function syncFromBackend(forceFull = false) {
    if (syncInFlight || authInFlight > 0) return false;
    syncInFlight = true;
    const startEpoch = authEpoch;
    const badge = document.getElementById("syncStatusBadge");
    if (badge) badge.classList.add("is-syncing");

    try {
      const uid = Number(state.auth?.userId || 0);
      const qLen = Array.isArray(state.pendingSyncQueue) ? state.pendingSyncQueue.length : 0;

      if (forceFull || lastServerRev === 0) {
        const bootRes = await apiRequest("bootstrap");
        if (startEpoch !== authEpoch || authInFlight > 0) return false;
        if (qLen > 0) {
          await flushSyncQueue();
          if (startEpoch !== authEpoch || authInFlight > 0) return false;
          const postRes = await apiRequest("bootstrap");
          if (startEpoch !== authEpoch || authInFlight > 0) return false;
          if (postRes?.state) applySyncedServerState(postRes.state, false);
        } else if (bootRes?.state) {
          applySyncedServerState(bootRes.state, false);
        }
        return true;
      }

      const pulse = await apiRequest("live_sync", null, false, { sinceRev: String(lastServerRev), uid: String(uid) });
      if (startEpoch !== authEpoch || authInFlight > 0) return false;
      if (qLen > 0) {
        await flushSyncQueue();
        if (startEpoch !== authEpoch || authInFlight > 0) return false;
        const postBoot = await apiRequest("bootstrap");
        if (startEpoch !== authEpoch || authInFlight > 0) return false;
        if (postBoot?.state) applySyncedServerState(postBoot.state, true);
        return true;
      }

      if (pulse && pulse.changed && pulse.state) {
        applySyncedServerState(pulse.state, true);
      } else {
        updateBackendStatusBadge(true);
      }
      return true;
    } catch (_) {
      markBackendOffline();
    } finally {
      syncInFlight = false;
      if (badge) badge.classList.remove("is-syncing");
    }
    return false;
  }

  function scheduleNextSync() {
    if (syncIntervalId) clearTimeout(syncIntervalId);
    const delay = backendConnected
      ? BASE_SYNC_INTERVAL
      : Math.min(MAX_RETRY_DELAY, RECONNECT_INTERVAL * Math.pow(1.5, Math.min(consecutiveFailures, 4)));
    syncIntervalId = setTimeout(async () => {
      if (!document.hidden || !backendConnected) {
        await syncFromBackend(!backendConnected);
      }
      scheduleNextSync();
    }, delay);
  }

  function startContinuousSync() {
    if (reconnectIntervalId) clearInterval(reconnectIntervalId);
    scheduleNextSync();

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        consecutiveFailures = 0;
        syncFromBackend(!backendConnected);
        scheduleNextSync();
      }
    });
    window.addEventListener("focus", () => {
      consecutiveFailures = 0;
      syncFromBackend(!backendConnected);
      scheduleNextSync();
    });
    window.addEventListener("online", () => {
      consecutiveFailures = 0;
      syncFromBackend(true);
      scheduleNextSync();
    });
    if (syncChannel) {
      syncChannel.onmessage = () => {
        syncFromBackend(true);
      };
    }
    window.addEventListener("storage", e => {
      if (e.key === STORAGE_KEY) {
        syncFromBackend(true);
      }
    });

    const syncBadgeBtn = document.getElementById("syncStatusBadge");
    if (syncBadgeBtn) {
      syncBadgeBtn.addEventListener("click", async () => {
        consecutiveFailures = 0;
        const ok = await syncFromBackend(true);
        scheduleNextSync();
        playSound("pop");
        showToast(ok ? `🔄 Live synced with PHP DB (Rev #${lastServerRev})` : "⚠️ Offline mode: local cache active");
      });
    }
  }

  function showToast(message) {
    const container = document.getElementById("toastContainer");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3600);
  }

  // ==================== AUTHENTICATION & ROLE GATES ====================
  function showAuthError(msg) {
    const box = document.getElementById("authErrorBox");
    if (!box) return;
    if (msg) {
      box.textContent = msg;
      box.classList.remove("hidden");
    } else {
      box.textContent = "";
      box.classList.add("hidden");
    }
  }

  function configureAuthCardVisuals() {
    const card = document.getElementById("sharedAuthCard");
    if (!card) return;
    const loc = (window.GRAMSWACHH_LOCALES && window.GRAMSWACHH_LOCALES[state.lang]) || {};
    const isAdmin = authPortal === "admin";

    card.classList.toggle("theme-villager", !isAdmin);
    card.classList.toggle("theme-admin", isAdmin);

    const icon = document.getElementById("authLockIcon");
    const bin = card.querySelector(".auth-bin-anim");
    const title = document.getElementById("authCardTitle");
    const sub = document.getElementById("authCardSub");
    const demoHint = document.getElementById("authDemoHint");
    const adminCodeBox = document.getElementById("regAdminCodeGroup");
    const wardHouseRow = document.getElementById("regWardHouseRow");
    const regHouse = document.getElementById("regHouse");
    const regAdminCode = document.getElementById("regAdminCode");
    const regSubmitSpan = document.querySelector("#btnAuthRegisterSubmit span");
    const regRoleSel = document.getElementById("regRole");

    if (bin) bin.textContent = isAdmin ? "🏛️" : "♻️";
    if (icon) icon.textContent = isAdmin ? "🛡️" : "🔒";
    if (title) {
      title.dataset.i18n = isAdmin ? "authAdminTitle" : "authVillagerTitle";
      title.textContent = isAdmin ? (loc.authAdminTitle || "Gram Panchayat Admin Portal") : (loc.authVillagerTitle || "Villager & Household Portal");
    }
    if (sub) {
      sub.dataset.i18n = isAdmin ? "authAdminSub" : "authVillagerSub";
      sub.textContent = isAdmin
        ? (loc.authAdminSub || "Authorized Sarpanch & Officer authentication for dispatch, recovery logs, and village CMS.")
        : (loc.authVillagerSub || "Sign in or register your household to book pickups, report dumping, and withdraw Green Points.");
    }
    if (demoHint) {
      demoHint.dataset.i18n = isAdmin ? "demoAdminHint" : "demoVillagerHint";
      demoHint.textContent = isAdmin
        ? (loc.demoAdminHint || "Demo Admin: admin / Panchayat@123")
        : (loc.demoVillagerHint || "Demo Villager: ramesh / Village@123");
    }
    if (adminCodeBox) adminCodeBox.classList.toggle("hidden", !isAdmin);
    if (wardHouseRow) wardHouseRow.classList.toggle("hidden", isAdmin);
    if (regHouse) regHouse.required = !isAdmin;
    if (regAdminCode) regAdminCode.required = isAdmin;
    if (regSubmitSpan) {
      regSubmitSpan.dataset.i18n = isAdmin ? "btnCreateAdminAccount" : "btnCreateAccount";
      regSubmitSpan.textContent = isAdmin
        ? (loc.btnCreateAdminAccount || "🏛️ Register Verified Admin Officer")
        : (loc.btnCreateAccount || "🌱 Register & Claim 100 Bonus Points");
    }
    if (regRoleSel) {
      if (isAdmin) {
        if (![...regRoleSel.options].some(o => o.value === "Panchayat Officer")) {
          const opt = document.createElement("option");
          opt.value = "Panchayat Officer";
          opt.textContent = "Panchayat Officer / Sarpanch";
          regRoleSel.appendChild(opt);
        }
        regRoleSel.value = "Panchayat Officer";
      } else if (regRoleSel.value === "Panchayat Officer") {
        regRoleSel.value = "Farmer";
      }
    }

    document.querySelectorAll("#authPortalTabs .portal-tab").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.authPortal === authPortal);
    });
    document.querySelectorAll("#authModeTabs .mode-tab").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.authMode === authMode);
    });
    document.getElementById("authLoginForm").classList.toggle("active", authMode === "login");
    document.getElementById("authRegisterForm").classList.toggle("active", authMode === "register");
  }

  function mountAuthCard(mountId, portal = null, mode = null) {
    if (portal) authPortal = portal;
    if (mode) authMode = mode;
    const card = document.getElementById("sharedAuthCard");
    const target = document.getElementById(mountId);
    if (card && target && card.parentElement !== target) {
      target.appendChild(card);
    }
    showAuthError("");
    configureAuthCardVisuals();
  }

  function openAuthModal(portal = "villager", mode = "login") {
    mountAuthCard("authModalMount", portal, mode);
    const modal = document.getElementById("authModal");
    if (modal) modal.classList.remove("hidden");
  }

  function closeAuthModal() {
    const modal = document.getElementById("authModal");
    if (modal) modal.classList.add("hidden");
    updateAuthUI();
  }

  function updateAuthUI() {
    const isLoggedIn = !!(state.auth && state.auth.loggedIn && state.user);
    const isAdmin = isLoggedIn && state.auth.accountType === "admin";

    const loginOpenBtn = document.getElementById("navLoginOpenBtn");
    const userPill = document.getElementById("navUserPill");
    const userBadgeTxt = document.getElementById("navUserBadgeText");
    if (loginOpenBtn && userPill) {
      loginOpenBtn.classList.toggle("hidden", isLoggedIn);
      userPill.classList.toggle("hidden", !isLoggedIn);
      if (isLoggedIn && userBadgeTxt) {
        userBadgeTxt.textContent = isAdmin
          ? `🏛️ ${state.user.name}`
          : `🏡 ${state.user.name} (${state.user.points} pts)`;
      }
    }

    const vGate = document.getElementById("villagerAuthGate");
    const vWork = document.getElementById("villagerWorkspace");
    if (vGate && vWork) {
      vGate.classList.toggle("hidden", isLoggedIn);
      vWork.classList.toggle("hidden", !isLoggedIn);
    }

    const pGate = document.getElementById("panchayatAuthGate");
    const pWork = document.getElementById("panchayatWorkspace");
    const pNotice = document.getElementById("panchayatRoleNotice");
    if (pGate && pWork) {
      pGate.classList.toggle("hidden", isAdmin);
      pWork.classList.toggle("hidden", !isAdmin);
      if (pNotice) pNotice.classList.toggle("hidden", !(isLoggedIn && !isAdmin));
    }

    const modal = document.getElementById("authModal");
    const modalOpen = modal && !modal.classList.contains("hidden");
    if (!modalOpen) {
      if (currentActiveView === "villager" && !isLoggedIn) {
        const curParent = document.getElementById("sharedAuthCard")?.parentElement?.id;
        mountAuthCard("villagerAuthMount", "villager", curParent !== "villagerAuthMount" ? "login" : null);
      } else if (currentActiveView === "panchayat" && !isAdmin) {
        const curParent = document.getElementById("sharedAuthCard")?.parentElement?.id;
        mountAuthCard("panchayatAuthMount", "admin", curParent !== "panchayatAuthMount" ? "login" : null);
      }
    }
  }

  // Bind Auth UI interactions once
  const navLoginOpenBtn = document.getElementById("navLoginOpenBtn");
  if (navLoginOpenBtn) {
    navLoginOpenBtn.addEventListener("click", () => openAuthModal("villager", "login"));
  }
  const authModalClose = document.getElementById("authModalClose");
  if (authModalClose) authModalClose.addEventListener("click", closeAuthModal);
  const authModalBackdrop = document.getElementById("authModalBackdrop");
  if (authModalBackdrop) authModalBackdrop.addEventListener("click", closeAuthModal);

  document.querySelectorAll("#authPortalTabs .portal-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      authPortal = tab.dataset.authPortal;
      showAuthError("");
      configureAuthCardVisuals();
      playSound("pop");
    });
  });

  document.querySelectorAll("#authModeTabs .mode-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      authMode = tab.dataset.authMode;
      showAuthError("");
      configureAuthCardVisuals();
      playSound("pop");
    });
  });

  document.querySelectorAll("[data-toggle-pwd]").forEach(btn => {
    btn.addEventListener("click", () => {
      const inp = document.getElementById(btn.dataset.togglePwd);
      if (!inp) return;
      const hidden = inp.type === "password";
      inp.type = hidden ? "text" : "password";
      btn.textContent = hidden ? "🙈" : "👁️";
    });
  });

  const regPwdInput = document.getElementById("regPassword");
  if (regPwdInput) {
    regPwdInput.addEventListener("input", () => {
      const val = regPwdInput.value;
      const fill = document.getElementById("regStrengthFill");
      const lbl = document.getElementById("regStrengthLabel");
      if (!fill || !lbl) return;
      let score = 0;
      if (val.length >= 6) score++;
      if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
      if (/[0-9]/.test(val)) score++;
      if (/[^a-zA-Z0-9]/.test(val)) score++;
      const colors = ["#ef4444", "#ef4444", "#f59e0b", "#22c55e", "#15803d"];
      const widths = ["0%", "25%", "55%", "80%", "100%"];
      const labels = ["Too Short", "Weak", "Fair", "Good", "Strong 🔒"];
      fill.style.width = val ? widths[score] : "0%";
      fill.style.background = colors[score];
      lbl.textContent = val ? labels[score] : "Use letters + numbers + symbol";
    });
  }

  const btnFillDemo = document.getElementById("btnFillDemo");
  if (btnFillDemo) {
    btnFillDemo.addEventListener("click", () => {
      if (authPortal === "admin") {
        document.getElementById("loginIdentifier").value = "admin";
        document.getElementById("loginPassword").value = "Panchayat@123";
      } else {
        document.getElementById("loginIdentifier").value = "ramesh";
        document.getElementById("loginPassword").value = "Village@123";
      }
      showAuthError("");
      playSound("pop");
    });
  }

  const authLoginForm = document.getElementById("authLoginForm");
  if (authLoginForm) {
    authLoginForm.addEventListener("submit", async e => {
      e.preventDefault();
      showAuthError("");
      const identifier = document.getElementById("loginIdentifier").value.trim();
      const password = document.getElementById("loginPassword").value;

      authEpoch++;
      authInFlight++;
      try {
        const res = await apiRequest("login", { identifier, password, expectedType: authPortal });
        authEpoch++;
        if (res.state) {
          state = { ...state, ...res.state };
        }
        saveState();
        closeAuthModal();
        playSound("chime");
        renderAll();
        showToast(`🔓 Welcome, ${state.user?.name || identifier}!`);
      } catch (err) {
        if (err.isNetwork) {
          // Offline / presentation-safe login check (demo + locally registered accounts)
          const lowerId = identifier.toLowerCase();
          const localUsers = Array.isArray(state.localAccounts) ? state.localAccounts : [];
          const matchedLocal = localUsers.find(u =>
            (u.username.toLowerCase() === lowerId || (u.phone && u.phone === identifier)) &&
            u.password === password
          );
          if (matchedLocal) {
            if (authPortal === "admin" && matchedLocal.accountType !== "admin") {
              playSound("error");
              showAuthError("Access denied: Villager accounts cannot enter the Panchayat Admin Portal.");
              return;
            }
            state.auth = { loggedIn: true, userId: matchedLocal.id, username: matchedLocal.username, accountType: matchedLocal.accountType, name: matchedLocal.name };
            state.user = { ...matchedLocal };
          } else if (lowerId === "ramesh" && password === "Village@123" && authPortal !== "admin") {
            state.auth = { loggedIn: true, userId: 1, username: "ramesh", accountType: "villager", name: "Ramesh Kumar" };
            state.user = state.user || { id: 1, username: "ramesh", accountType: "villager", name: "Ramesh Kumar", role: "Farmer", ward: "Ward 3", house: "H-304", points: 240 };
          } else if (lowerId === "admin" && password === "Panchayat@123") {
            state.auth = { loggedIn: true, userId: 2, username: "admin", accountType: "admin", name: "Gram Sarpanch (Admin)" };
            state.user = { id: 2, username: "admin", accountType: "admin", name: "Gram Sarpanch (Admin)", role: "Panchayat Officer", ward: "All Wards", house: "Panchayat Bhavan", points: 0 };
          } else {
            playSound("error");
            showAuthError("Offline Demo Credentials: ramesh / Village@123 or admin / Panchayat@123");
            return;
          }
          authEpoch++;
          saveState();
          closeAuthModal();
          playSound("chime");
          renderAll();
          showToast(`🔓 Welcome, ${state.user.name}!`);
          return;
        }
        playSound("error");
        showAuthError(err.message);
      } finally {
        authInFlight = Math.max(0, authInFlight - 1);
      }
    });
  }

  const authRegisterForm = document.getElementById("authRegisterForm");
  if (authRegisterForm) {
    authRegisterForm.addEventListener("submit", async e => {
      e.preventDefault();
      showAuthError("");
      const payload = {
        accountType: authPortal,
        name: document.getElementById("regName").value.trim(),
        role: document.getElementById("regRole").value,
        username: document.getElementById("regUsername").value.trim(),
        phone: document.getElementById("regPhone").value.trim(),
        ward: document.getElementById("regWard").value,
        house: document.getElementById("regHouse").value.trim(),
        adminCode: document.getElementById("regAdminCode").value.trim(),
        password: document.getElementById("regPassword").value
      };

      authEpoch++;
      authInFlight++;
      try {
        const res = await apiRequest("register", payload);
        authEpoch++;
        if (res.state) {
          state = { ...state, ...res.state };
        }
        authRegisterForm.reset();
        authMode = "login";
        saveState();
        closeAuthModal();
        playSound("chime");
        renderAll();
        showToast(`🌱 Registered ${state.user?.name}! ${authPortal === "villager" ? "+100 Welcome Points credited!" : "Admin Portal unlocked!"}`);
      } catch (err) {
        if (err.isNetwork) {
          // Offline / presentation-safe registration fallback
          const isAdminReg = payload.accountType === "admin";
          const validCodes = ["SWACHH-ADMIN-2026", "GRAM2026", "PANCHAYAT"];
          if (isAdminReg && !validCodes.includes(payload.adminCode)) {
            playSound("error");
            showAuthError("Invalid Gram Panchayat Verification Code. Use SWACHH-ADMIN-2026.");
            return;
          }
          const lowerUn = payload.username.toLowerCase();
          state.localAccounts = Array.isArray(state.localAccounts) ? state.localAccounts : [];
          if (lowerUn === "ramesh" || lowerUn === "admin" || state.localAccounts.some(u => u.username.toLowerCase() === lowerUn)) {
            playSound("error");
            showAuthError("Username already registered. Please sign in instead.");
            return;
          }
          const newId = Date.now();
          const welcomePts = isAdminReg ? 0 : 100;
          const newUser = {
            id: newId,
            username: lowerUn,
            password: payload.password,
            phone: payload.phone,
            accountType: payload.accountType,
            name: payload.name,
            role: payload.role,
            ward: isAdminReg ? "All Wards" : payload.ward,
            house: isAdminReg ? "Panchayat Bhavan" : payload.house,
            points: welcomePts
          };
          state.localAccounts.push(newUser);
          state.auth = { loggedIn: true, userId: newId, username: lowerUn, accountType: payload.accountType, name: payload.name };
          state.user = { ...newUser };
          if (!isAdminReg) {
            const welcomeTx = {
              id: newId,
              type: "earned",
              points: welcomePts,
              rupeeValue: 50,
              method: "Welcome Bonus",
              accountRef: newUser.house || "NEW",
              description: "New Household Registration Source-Segregation Bonus",
              status: "Credited",
              createdAt: new Date().toISOString().slice(0, 10)
            };
            state.pointTransactions = [welcomeTx];
            state.walletSummary = computeLocalWalletSummary(state.pointTransactions, welcomePts);
          }
          authEpoch++;
          authRegisterForm.reset();
          authMode = "login";
          saveState();
          closeAuthModal();
          playSound("chime");
          renderAll();
          showToast(`🌱 Registered ${state.user.name}! ${!isAdminReg ? "+100 Welcome Points credited!" : "Admin Portal unlocked!"}`);
          return;
        }
        playSound("error");
        showAuthError(err.message);
      } finally {
        authInFlight = Math.max(0, authInFlight - 1);
      }
    });
  }

  const navLogoutBtn = document.getElementById("navLogoutBtn");
  if (navLogoutBtn) {
    navLogoutBtn.addEventListener("click", async () => {
      authEpoch++;
      authInFlight++;
      try {
        const res = await apiRequest("logout", {});
        authEpoch++;
        if (res.state) {
          state = { ...state, ...res.state, pendingSyncQueue: [] };
        }
      } catch (_) {
        authEpoch++;
        state.auth = { loggedIn: false, userId: null, username: null, accountType: null, name: null };
        state.user = null;
        state.myComplaints = [];
        state.pendingSyncQueue = [];
      } finally {
        authInFlight = Math.max(0, authInFlight - 1);
      }
      saveState();
      playSound("pop");
      renderAll();
      showToast("🔒 Signed out safely.");
    });
  }

  // ==================== NAVIGATION ====================
  function switchView(viewId) {
    currentActiveView = viewId;
    document.querySelectorAll(".app-view").forEach(v => v.classList.remove("active"));
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.view === viewId));
    const target = document.getElementById(`view-${viewId}`);
    if (target) target.classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
    updateAuthUI();
    if (viewId === "panchayat" && state.auth?.accountType === "admin") renderAnalytics();
  }

  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  document.querySelectorAll("[data-jump]").forEach(btn => {
    btn.addEventListener("click", () => switchView(btn.dataset.jump));
  });

  // Jump to Waste Sorting Game
  const jumpGameBtn = document.getElementById("jumpSortingGame");
  if (jumpGameBtn) {
    jumpGameBtn.addEventListener("click", () => {
      switchView("overview");
      const target = document.getElementById("wasteSortingSection");
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        target.style.transition = "transform 0.4s ease";
        target.style.transform = "scale(1.02)";
        setTimeout(() => (target.style.transform = "scale(1)"), 400);
        playSound("pop");
      }
    });
  }

  // Animated bin click in hero jumps to classification
  document.querySelectorAll(".animated-bin").forEach(bin => {
    bin.addEventListener("click", () => {
      playSound("pop");
      bin.classList.add("is-open");
      setTimeout(() => {
        bin.classList.remove("is-open");
        switchView("classification");
        const binColor = bin.dataset.bin;
        setActiveBinFilter(binColor);
      }, 250);
    });
  });

  // Admin Sidebar Tabs
  document.querySelectorAll(".side-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".side-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".admin-panel").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`admin-${btn.dataset.adminTab}`).classList.add("active");
      if (btn.dataset.adminTab === "analytics") renderAnalytics();
    });
  });

  // Sub-tabs in Villager View
  document.querySelectorAll(".sub-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".sub-tab").forEach(t => t.classList.remove("active"));
      document.querySelectorAll(".sub-panel").forEach(p => p.classList.remove("active"));
      tab.classList.add("active");
      document.querySelector(`.sub-panel[data-panel="${tab.dataset.subtab}"]`).classList.add("active");
    });
  });

  // Multi-Language Localization Dictionaries (11 Indian Languages)
  const LOCALIZATION = {
    toastSwitched: {
      en: "Language switched to English",
      hi: "भाषा बदलकर हिन्दी कर दी गई है",
      te: "భాష తెలుగులోకి మార్చబడింది",
      ta: "மொழி தமிழாக மாற்றப்பட்டது",
      kn: "ಭಾಷೆಯನ್ನು ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಲಾಗಿದೆ",
      mr: "भाषा मराठी मध्ये बदलली आहे",
      bn: "ভাষা বাংলায় পরিবর্তিত হয়েছে",
      gu: "ભાષા ગુજરાતીમાં બદલાઈ ગઈ છે",
      pa: "ਭਾਸ਼ਾ ਪੰਜਾਬੀ ਵਿੱਚ ਬਦਲ ਦਿੱਤੀ ਗਈ ਹੈ",
      ml: "ഭാഷ മലയാളത്തിലേക്ക് മാറ്റി",
      or: "ଭାଷା ଓଡ଼ିଆରେ ପରିବର୍ତ୍ତିତ ହୋଇଛି"
    },
    nav: {
      en: ["Overview & Workflow", "Waste Chart", "Villager & Collector App", "Panchayat Admin Portal"],
      hi: ["अवलोकन एवं कार्यप्रवाह", "कचरा वर्गीकरण चार्ट", "ग्रामीण व संग्राहक ऐप", "पंचायत व्यवस्थापक पोर्टल"],
      te: ["అవలోకనం & విధానం", "చెత్త వర్గీకరణ చార్ట్", "గ్రామస్థులు & కలెక్టర్ యాప్", "పంచాయతీ అడ్మిన్ పోర్టల్"],
      ta: ["மேலோட்டம் & பணிப்பாய்வு", "கழிவு வகைப்பாடு விளக்கப்படம்", "கிராம & சேகரிப்பாளர் செயலி", "பஞ்சாயத்து நிர்வாக போர்டல்"],
      kn: ["ಅವಲೋಕನ ಮತ್ತು ಹಂತಗಳು", "ತ್ಯಾಜ್ಯ ವರ್ಗೀಕರಣ ಚಾರ್ಟ್", "ಗ್ರಾಮೀಣ ಮತ್ತು ಸಂಗ್ರಾಹಕರ ಆ್ಯಪ್", "ಪಂಚಾಯತ್ ಆಡಳಿತ ಪೋರ್ಟಲ್"],
      mr: ["विहंगावलोकन आणि कार्यप्रवाह", "कचरा वर्गीकरण तक्ता", "ग्रामीण व संकलक ॲप", "पंचायत प्रशासक पोर्टल"],
      bn: ["সংক্ষিপ্ত বিবরণ ও ধাপসমূহ", "বর্জ্য শ্রেণিবিন্যাস চার্ট", "গ্রামবাসী ও সংগ্রাহক অ্যাপ", "পঞ্চায়েত অ্যাডমিন পোর্টাল"],
      gu: ["ઝાંખી અને પ્રક્રિયા", "કચરા વર્ગીકરણ ચાર્ટ", "ગ્રામીણ અને કલેક્ટર ઍપ", "પંચાયત વહીવટી પોર્ટલ"],
      pa: ["ਸੰਖੇਪ ਜਾਣਕਾਰੀ ਅਤੇ ਪ੍ਰਕਿਰਿਆ", "ਕੂੜਾ ਵਰਗੀਕਰਨ ਚਾਰਟ", "ਪੇਂਡੂ ਅਤੇ ਸੰਗ੍ਰਹਿਕਰਤਾ ਐਪ", "ਪੰਚਾਇਤ ਪ੍ਰਸ਼ਾਸਕ ਪੋਰਟਲ"],
      ml: ["അവലോകനവും ഘട്ടങ്ങളും", "മാലിന്യ വർഗ്ഗീകരണ ചാർട്ട്", "ഗ്രാമീണ & കളക്ടർ ആപ്പ്", "പഞ്ചായത്ത് അഡ്മിൻ പോർട്ടൽ"],
      or: ["ସମୀକ୍ଷା ଏବଂ ପ୍ରକ୍ରିୟା", "ଆବର୍ଜନା ବର୍ଗୀକରଣ ଚାର୍ଟ", "ଗ୍ରାମବାସୀ ଓ ସଂଗ୍ରାହକ ଆପ୍", "ପଞ୍ଚାୟତ ପ୍ରଶାସକ ପୋର୍ଟାଲ୍"]
    },
    searchPlaceholder: {
      en: "Search waste (e.g., cow dung, plastic, battery)...",
      hi: "कचरा खोजें (उदा. गोबर, प्लास्टिक, बैटरी, छिलके)...",
      te: "చెత్తను వెతకండి (ఉదా: ఆవు పేడ, ప్లాస్టిక్, బ్యాటరీ)...",
      ta: "கழிவுகளைத் தேடுங்கள் (எ.கா: சாணம், பிளாஸ்டிக்)...",
      kn: "ತ್ಯಾಜ್ಯ ಹುಡುಕಿ (ಉದಾ: ಸಗಣಿ, ಪ್ಲಾಸ್ಟಿಕ್, ಬ್ಯಾಟರಿ)...",
      mr: "कचरा शोधा (उदा. शेण, प्लॅस्टिक, बॅटरी, साले)...",
      bn: "বর্জ্য খুঁজুন (যেমন: গোবর, প্লাস্টিক, ব্যাটারি)...",
      gu: "કચરો શોધો (દા.ત. છાણ, પ્લાસ્ટિક, બેટરી)...",
      pa: "ਕੂੜਾ ਲੱਭੋ (ਜਿਵੇਂ: ਗੋਹਾ, ਪਲਾਸਟਿਕ, ਬੈਟਰੀ)...",
      ml: "മാലിന്യം തിരയുക (ഉദാ: ചാണകം, പ്ലാസ്റ്റിക്, ബാറ്ററി)...",
      or: "ଆବର୍ଜନା ଖୋଜନ୍ତୁ (ଯଥା: ଗୋବର, ପ୍ଲାଷ୍ଟିକ୍, ବ୍ୟାଟେରୀ)..."
    },
    offlineBadge: {
      en: "Offline-First Cached",
      hi: "ऑफ़लाइन सुरक्षित (Cached)",
      te: "ఆఫ్‌లైన్ సేవ్ చేయబడింది",
      ta: "ஆஃப்லைன் சேமிக்கப்பட்டது",
      kn: "ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಲಭ್ಯ",
      mr: "ऑफलाईन जतन केले आहे",
      bn: "অফলাইন সংরক্ষিত",
      gu: "ઑફલાઇન સંગ્રહિત",
      pa: "ਆਫ਼ਲਾਈਨ ਸੁਰੱਖਿਅਤ",
      ml: "ഓഫ്‌ലൈൻ ലഭ്യമാണ്",
      or: "ଅଫଲାଇନ ସଂରକ୍ଷିତ"
    },
    filterAll: {
      en: "All Bins",
      hi: "सभी डिब्बे",
      te: "అన్ని డబ్బాలు",
      ta: "அனைத்து தொட்டிகள்",
      kn: "ಎಲ್ಲಾ ಬುಟ್ಟಿಗಳು",
      mr: "सर्व कचरापेट्या",
      bn: "সমস্ত বিন",
      gu: "બધા ડબ્બા",
      pa: "ਸਾਰੇ ਡੱਬੇ",
      ml: "എല്ലാ ബിന്നുകളും",
      or: "ସମସ୍ତ ଡବା"
    }
  };

  function applyLocalization() {
    const lang = state.lang || "en";
    const loc = (window.GRAMSWACHH_LOCALES && window.GRAMSWACHH_LOCALES[lang]) || (window.GRAMSWACHH_LOCALES && window.GRAMSWACHH_LOCALES.en) || {};

    // 1. Update all elements with data-i18n
    document.querySelectorAll("[data-i18n]").forEach(el => {
      const key = el.dataset.i18n;
      if (loc[key] !== undefined) {
        if (el.dataset.i18nHtml === "true") {
          el.innerHTML = loc[key];
        } else {
          el.textContent = loc[key];
        }
      }
    });

    // 2. Update placeholder attributes with data-i18n-placeholder
    document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
      const key = el.dataset.i18nPlaceholder;
      if (loc[key] !== undefined) {
        el.placeholder = loc[key];
      }
    });

    // 3. Update document language tag
    document.documentElement.lang = lang;

    // 4. Refresh sync status indicator text
    updateBackendStatusBadge(backendConnected);

    // 5. Update guidance tip if present
    updatePickupGuidanceTip();
  }

  function updatePickupGuidanceTip() {
    const tipEl = document.getElementById("pickupGuidanceTip");
    if (!tipEl) return;
    const selectedRadio = document.querySelector('input[name="pickupCat"]:checked');
    if (!selectedRadio) return;
    const cat = window.GRAMSWACHH_SEED.categories.find(c => (c.names && c.names.en === selectedRadio.value) || c.name === selectedRadio.value);
    if (!cat) return;

    const lang = state.lang || "en";
    const examples = getCategoryText(cat, "examples", lang);
    const method = getCategoryText(cat, "methods", lang);
    const tipPrefix = {
      en: "💡 <strong>Tip:</strong> Put",
      hi: "💡 <strong>सुझाव:</strong>",
      kn: "💡 <strong>ಸಲಹೆ:</strong>",
      te: "💡 <strong>చిట్కా:</strong>",
      ta: "💡 <strong>குறிப்பு:</strong>",
      mr: "💡 <strong>टीप:</strong>",
      bn: "💡 <strong>পরামর্শ:</strong>",
      gu: "💡 <strong>સૂચન:</strong>",
      pa: "💡 <strong>ਸੁਝਾਅ:</strong>",
      ml: "💡 <strong>സൂചന:</strong>",
      or: "💡 <strong>ପରାମର୍ଶ:</strong>"
    }[lang] || "💡 <strong>Tip:</strong> Put";

    tipEl.innerHTML = `${tipPrefix} <strong>${examples}</strong> -> <strong>${cat.binLabel}</strong> (${method}).`;
  }

  // Language Toggle
  const langSelect = document.getElementById("langToggle");
  langSelect.value = state.lang;
  langSelect.addEventListener("change", () => {
    manualLangOverride = true;
    state.lang = langSelect.value;
    saveState();
    renderAll();
    apiRequest("set_lang", { lang: state.lang }).catch(() => {});
    const loc = (window.GRAMSWACHH_LOCALES && window.GRAMSWACHH_LOCALES[state.lang]) || {};
    const msg = loc.toastSwitched || `Language switched to ${langSelect.selectedOptions[0].text}`;
    showToast(msg);
  });

  // ==================== CLASSIFICATION & GUIDE ====================
  let activeBinFilter = "All";

  function setActiveBinFilter(bin) {
    activeBinFilter = bin;
    document.querySelectorAll("#binFilterPills .pill").forEach(p => {
      p.classList.toggle("active", p.dataset.bin === bin);
    });
    renderClassification();
  }

  document.querySelectorAll("#binFilterPills .pill").forEach(pill => {
    pill.addEventListener("click", () => setActiveBinFilter(pill.dataset.bin));
  });

  document.getElementById("wasteSearchInput").addEventListener("input", renderClassification);

  function getCategoryText(cat, field, lang) {
    const map = cat[field];
    if (!map) return "";
    return map[lang] || map.en || "";
  }

  function getGuideItemName(item, lang) {
    if (item.names && item.names[lang]) return item.names[lang];
    if (item.names && item.names.en) return item.names.en;
    if (lang === "hi" && item.hi) return item.hi;
    return item.en || "";
  }

  function getGuideItemInstruction(item, lang) {
    if (item.instructions && item.instructions[lang]) return item.instructions[lang];
    if (item.instructions && item.instructions.en) return item.instructions.en;
    return item.instruction || "";
  }

  function renderClassification() {
    const query = document.getElementById("wasteSearchInput").value.trim().toLowerCase();
    const grid = document.getElementById("wasteCardsGrid");
    const tbody = document.getElementById("classificationTableBody");
    const lang = state.lang || "en";

    // Filter guide items across all available languages
    const filteredItems = state.guideItems.filter(item => {
      const matchesBin = activeBinFilter === "All" || item.bin === activeBinFilter;
      if (!matchesBin) return false;
      if (!query) return true;

      const itemName = getGuideItemName(item, lang).toLowerCase();
      const itemInst = getGuideItemInstruction(item, lang).toLowerCase();
      const itemEn = (item.en || "").toLowerCase();
      const itemHi = (item.hi || "").toLowerCase();

      return itemName.includes(query) || itemInst.includes(query) || itemEn.includes(query) || itemHi.includes(query);
    });

    grid.innerHTML = filteredItems.length
      ? filteredItems.map(item => `
          <article class="waste-item-card bin-${item.bin}">
            <div class="waste-card-top">
              <span class="waste-emoji">${item.icon}</span>
              <span class="bin-tag tag-${item.bin}">${item.bin} Bin</span>
            </div>
            <h4>${getGuideItemName(item, lang)}</h4>
            <p class="muted-text" style="margin-top:0.35rem;">${getGuideItemInstruction(item, lang)}</p>
          </article>
        `).join("")
      : `<p class="muted-text">No matching waste items found. Try another keyword or bin filter.</p>`;

    // Render full 5-category table with localized text
    tbody.innerHTML = window.GRAMSWACHH_SEED.categories.map(cat => `
      <tr>
        <td><strong>${cat.icon} ${getCategoryText(cat, "names", lang)}</strong></td>
        <td>${getCategoryText(cat, "examples", lang)}</td>
        <td><span class="bin-tag tag-${cat.binColor}">${cat.binLabel}</span></td>
        <td>${getCategoryText(cat, "methods", lang)}</td>
        <td>${getCategoryText(cat, "outputs", lang)}</td>
      </tr>
    `).join("");
  }

  function flashLastEarnedBanner() {
    const banner = document.getElementById("lastEarnedBanner");
    if (!banner) return;
    banner.classList.remove("flash-pop");
    void banner.offsetWidth;
    banner.classList.add("flash-pop");
  }

  function renderWallet() {
    const txs = Array.isArray(state.pointTransactions) ? state.pointTransactions : [];
    const bal = Number(state.user?.points ?? 0);
    const summary = state.walletSummary || computeLocalWalletSummary(txs, bal);
    const rupeeVal = Math.round(bal * 0.5);
    const withdrawnRupees = Math.round(Number(summary.totalWithdrawn || 0) * 0.5);
    const compostEquiv = Math.floor(bal / 100);
    const loc = (window.GRAMSWACHH_LOCALES && window.GRAMSWACHH_LOCALES[state.lang]) || {};

    // Household card mini strip
    const hhEarned = document.getElementById("hhTotalEarned");
    const hhWithdrawn = document.getElementById("hhTotalWithdrawn");
    const hhVal = document.getElementById("hhCashValue");
    if (hhEarned) hhEarned.textContent = `+${summary.totalEarned} pts`;
    if (hhWithdrawn) hhWithdrawn.textContent = `-${summary.totalWithdrawn} pts`;
    if (hhVal) hhVal.textContent = `₹${rupeeVal}`;

    // Last earned banner
    const lastTxt = document.getElementById("lastEarnedText");
    const earnedWord = loc.badgeEarned || "earned";
    if (lastTxt) {
      const lp = summary.lastEarnedPoints || 0;
      const ld = summary.lastEarnedDesc || "Verified Segregation";
      const shortDesc = ld.length > 34 ? ld.slice(0, 32) + "..." : ld;
      lastTxt.textContent = lp > 0 ? `✨ +${lp} pts ${earnedWord} (${shortDesc})` : `✨ +10 pts/kg`;
    }

    // Wallet KPI cards
    const wEarned = document.getElementById("walletTotalEarned");
    const wWithdrawn = document.getElementById("walletTotalWithdrawn");
    const wWithdrawnRs = document.getElementById("walletWithdrawnRupees");
    const wBal = document.getElementById("walletBalancePts");
    const wBalRs = document.getElementById("walletBalanceRupees");
    const wGain = document.getElementById("walletLastGainBadge");
    const ledgerCount = document.getElementById("ledgerCountBadge");

    const lastCreditLabel = { en: "Last Credit:", hi: "पिछली कमाई:", kn: "ಕೊನೆಯ ಗಳಿಕೆ:", te: "చివరి క్రెడిట్:", ta: "கடைசி வரவு:" }[state.lang] || `${earnedWord}:`;
    const entriesWord = { en: "entries", hi: "प्रविष्टियाँ", kn: "ದಾಖಲೆಗಳು", te: "ఎంట్రీలు", ta: "பதிவுகள்" }[state.lang] || "entries";

    if (wEarned) wEarned.textContent = `+${Number(summary.totalEarned).toLocaleString()} pts`;
    if (wWithdrawn) wWithdrawn.textContent = `-${Number(summary.totalWithdrawn).toLocaleString()} pts`;
    if (wWithdrawnRs) wWithdrawnRs.textContent = `₹${withdrawnRupees.toLocaleString()}`;
    if (wBal) wBal.textContent = `${bal.toLocaleString()} pts`;
    if (wBalRs) wBalRs.textContent = `₹${rupeeVal.toLocaleString()} · ${compostEquiv}x 10kg`;
    if (wGain) wGain.textContent = `✨ ${lastCreditLabel} +${summary.lastEarnedPoints || 0} pts`;
    if (ledgerCount) ledgerCount.textContent = `${txs.length} ${entriesWord}`;

    // Transaction Ledger table
    const tbody = document.getElementById("pointsLedgerBody");
    if (tbody) {
      const earnedLbl = loc.badgeEarned || "Earned";
      const withdrawnLbl = loc.badgeWithdrawn || "Withdrawn";
      tbody.innerHTML = txs.map(tx => {
        const isEarn = tx.type === "earned";
        return `
        <tr>
          <td><span class="tx-badge ${isEarn ? 'earned' : 'withdrawn'}">${isEarn ? '⬆ ' + earnedLbl : '⬇ ' + withdrawnLbl}</span></td>
          <td>
            <strong>${tx.method || (isEarn ? 'Pickup' : 'Withdraw')}</strong><br/>
            <small class="muted-text">${tx.description || ''}${tx.accountRef ? ' · ' + tx.accountRef : ''}</small>
          </td>
          <td class="${isEarn ? 'tx-pts-pos' : 'tx-pts-neg'}">${isEarn ? '+' : '-'}${tx.points} pts</td>
          <td>₹${Math.round(Number(tx.rupeeValue ?? tx.points * 0.5))}</td>
          <td><span class="status-pill ${isEarn ? 'status-collected' : 'status-pending'}">${tx.status || (isEarn ? 'Credited' : 'Processed')}</span></td>
        </tr>
        `;
      }).join("");
    }

    updateWithdrawPreview();
  }

  function updateWithdrawPreview() {
    const ptsInput = document.getElementById("withdrawPoints");
    const methodSel = document.getElementById("withdrawMethod");
    const previewEl = document.getElementById("withdrawPreviewNote");
    if (!ptsInput || !methodSel || !previewEl) return;

    const pts = Math.max(0, Number(ptsInput.value) || 0);
    const rs = Math.round(pts * 0.5);
    const method = methodSel.value;
    const selectedOptText = methodSel.selectedOptions[0] ? methodSel.selectedOptions[0].text : method;
    if (method.includes("Compost")) {
      const kgCompost = Math.floor(pts / 10);
      previewEl.innerHTML = `🌿 <strong>${pts} pts</strong> → <strong>${kgCompost} kg</strong> (₹${rs})`;
    } else {
      previewEl.innerHTML = `💸 <strong>${pts} pts</strong> → <strong>₹${rs}</strong> (${selectedOptText})`;
    }
  }

  // ==================== LIVE BROADCAST TICKER & TRACKERS ====================
  function renderLiveBroadcasts() {
    const list = Array.isArray(state.broadcasts) ? state.broadcasts : [];
    const latest = list[0];
    const banner = document.getElementById("liveBroadcastBanner");
    const txtEl = document.getElementById("liveBroadcastText");
    const timeEl = document.getElementById("liveBroadcastTime");
    if (banner && txtEl) {
      if (latest && latest.message) {
        banner.classList.remove("hidden");
        txtEl.textContent = latest.message;
        if (timeEl) {
          timeEl.textContent = latest.createdAt ? String(latest.createdAt).slice(0, 16) : "";
        }
      } else {
        banner.classList.add("hidden");
      }
    }

    const cmsListEl = document.getElementById("cmsBroadcastList");
    if (cmsListEl) {
      cmsListEl.innerHTML = list.length
        ? list.map(b => `
            <div class="cms-broadcast-row">
              <span>${b.message}</span>
              <small>${b.createdAt || "Live"}</small>
            </div>
          `).join("")
        : `<p class="muted-text" style="font-size:0.78rem;">No broadcasts sent yet.</p>`;
    }
  }

  function resolveComplaintPhoto(photo, fallback = "") {
    if (!photo) return fallback;
    if (typeof photo === "string" && photo.startsWith("sample:")) {
      const key = photo.slice(7);
      return (window.GRAMSWACHH_SEED && window.GRAMSWACHH_SEED.samplePhotos && window.GRAMSWACHH_SEED.samplePhotos[key]) || fallback;
    }
    return photo;
  }

  function renderMyComplaints() {
    const listEl = document.getElementById("myComplaintsList");
    const badgeEl = document.getElementById("myComplaintsCountBadge");
    if (!listEl) return;
    const loc = (window.GRAMSWACHH_LOCALES && window.GRAMSWACHH_LOCALES[state.lang]) || {};
    const items = Array.isArray(state.myComplaints) ? state.myComplaints : [];
    if (badgeEl) badgeEl.textContent = String(items.length);

    if (items.length === 0) {
      listEl.innerHTML = `<p class="muted-text" style="margin:0;font-size:0.82rem;">${loc.myComplaintsEmpty || "No dumping reports submitted yet from this account."}</p>`;
      return;
    }
    const statusMap = {
      Open: loc.statusOpen || "Open",
      "In Progress": loc.statusInProgress || "In Progress",
      Cleaned: loc.statusCleaned || "Cleaned"
    };
    listEl.innerHTML = items.map(c => {
      const pillCls = c.status === "Cleaned" ? "status-collected" : "status-pending";
      const thumbSrc = resolveComplaintPhoto(c.photo, "");
      return `
        <div class="my-cmp-item">
          <div style="display:flex;align-items:center;gap:0.65rem;min-width:0;">
            ${thumbSrc ? `<img class="my-cmp-thumb" src="${thumbSrc}" alt="Complaint evidence" />` : ""}
            <div style="min-width:0;">
              <strong>${c.id} · ${c.ward}</strong><br/>
              <small class="muted-text">${c.location}</small>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:0.45rem;flex-shrink:0;">
            <button type="button" class="btn btn-outline btn-sm" data-edit-cmp="${c.id}" title="Edit this complaint">✏️ Edit</button>
            <span class="status-pill ${pillCls}">${statusMap[c.status] || c.status}</span>
          </div>
        </div>
      `;
    }).join("");

    listEl.querySelectorAll("[data-edit-cmp]").forEach(btn => {
      btn.addEventListener("click", () => {
        const cmp = items.find(x => x.id === btn.dataset.editCmp);
        if (cmp) startEditComplaint(cmp);
      });
    });
  }

  // ==================== VILLAGER & COLLECTOR ====================
  function renderVillagerAndCollector() {
    const u = state.user || { name: "", role: "Farmer", ward: "Ward 3", house: "", points: 0 };
    document.getElementById("userGreenPoints").textContent = u.points ?? 0;

    const activeElId = document.activeElement ? document.activeElement.id : "";
    if (!["hhName", "hhRole", "hhWard", "hhNumber"].includes(activeElId)) {
      document.getElementById("hhName").value = u.name || "";
      document.getElementById("hhRole").value = u.role || "Farmer";
      document.getElementById("hhWard").value = u.ward || "Ward 3";
      document.getElementById("hhNumber").value = u.house || "";
    }
    renderWallet();
    renderMyComplaints();

    const queue = document.getElementById("collectorQueueList");
    const sorted = [...state.requests].sort((a, b) => (a.status === "Pending" ? -1 : 1));
    const loc = (window.GRAMSWACHH_LOCALES && window.GRAMSWACHH_LOCALES[state.lang]) || {};
    queue.innerHTML = sorted.map(req => {
      const catObj = window.GRAMSWACHH_SEED.categories.find(c => c.names && c.names.en === req.category);
      const catLabel = (catObj && catObj.names && (catObj.names[state.lang] || catObj.names.en)) || req.category;
      const modeLabel = req.mode === "Doorstep Pickup" ? (loc.modeDoorstep || "Doorstep Pickup") : (loc.modeDropoff || "Community Drop-off Bin");
      const markCollectedBtn = loc.btnMarkCollected || "✓ Mark Collected";
      const collectedBadge = loc.badgeCollected || "Collected";
      const isAssigned = req.assignedTo && req.assignedTo !== "Unassigned";
      const assignBadgeText = isAssigned
        ? `${loc.assignedLabel || "🚜 Assigned:"} ${req.assignedTo}`
        : (loc.unassignedLabel || "⏳ Awaiting Dispatch");

      return `
      <div class="collector-item" style="border-left-color: ${BIN_COLORS[req.bin] || '#16a34a'}">
        <div>
          <strong>${req.ward} · ${req.house}</strong> (${req.resident})<br/>
          <span class="muted-text">${catLabel} · <strong>${req.weight} kg</strong> · ${modeLabel}</span><br/>
          <span class="dispatch-tag ${isAssigned ? '' : 'is-unassigned'}">${assignBadgeText}</span>
        </div>
        <div>
          ${req.status === "Pending"
            ? `<button type="button" class="btn btn-primary btn-sm" data-collect-id="${req.id}">${markCollectedBtn}</button>`
            : `<span class="status-pill status-collected">${collectedBadge}</span>`}
        </div>
      </div>`;
    }).join("");

    queue.querySelectorAll("[data-collect-id]").forEach(btn => {
      btn.addEventListener("click", async e => {
        const req = state.requests.find(r => r.id === btn.dataset.collectId);
        if (!req || req.status === "Collected") return;

        let earned = req.weight * 10;
        try {
          const data = await apiRequest("collect_pickup", { id: req.id });
          if (data.state) {
            state = { ...state, ...data.state, pendingSyncQueue: state.pendingSyncQueue };
          } else {
            req.status = "Collected";
            state.user.points = data.points;
            if (data.walletSummary) state.walletSummary = data.walletSummary;
            if (Array.isArray(data.pointTransactions)) state.pointTransactions = data.pointTransactions;
          }
          earned = data.earned ?? earned;
        } catch (err) {
          if (!err.isNetwork) {
            playSound("error");
            showToast(err.message);
            return;
          }
          enqueueOfflineAction("collect_pickup", { id: req.id });
          req.status = "Collected";
          state.user.points += earned;
          const newTx = {
            id: Date.now(),
            type: "earned",
            points: earned,
            rupeeValue: earned * 0.5,
            method: "Pickup Verified",
            accountRef: req.id,
            description: `Verified ${req.id} (${req.weight} kg ${req.category}) — ${req.ward}`,
            status: "Credited",
            createdAt: new Date().toISOString().slice(0, 10)
          };
          state.pointTransactions = [newTx, ...(state.pointTransactions || [])];
          state.walletSummary = computeLocalWalletSummary(state.pointTransactions, state.user.points);
        }

        saveState();
        triggerParticleBurst(e.clientX || btn.getBoundingClientRect().left + 20, e.clientY || btn.getBoundingClientRect().top);
        playSound("chime");
        renderAll();
        flashLastEarnedBanner();
        showToast(`🌟 Verified ${req.id}! +${earned} Green Points earned & added to wallet (₹${Math.round(earned * 0.5)})!`);
      });
    });
  }

  function triggerParticleBurst(x, y) {
    const emojis = ["🌟", "🍃", "♻️", "🪙", "✨"];
    for (let i = 0; i < 14; i++) {
      const p = document.createElement("span");
      p.className = "coin-burst-particle";
      p.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      const dx = (Math.random() - 0.5) * 160 + "px";
      const dy = (Math.random() - 0.7) * 160 + "px";
      p.style.setProperty("--dx", dx);
      p.style.setProperty("--dy", dy);
      p.style.left = x + "px";
      p.style.top = y + "px";
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 900);
    }
  }

  document.getElementById("householdForm").addEventListener("submit", async e => {
    e.preventDefault();
    const payload = {
      name: document.getElementById("hhName").value.trim(),
      role: document.getElementById("hhRole").value,
      ward: document.getElementById("hhWard").value,
      house: document.getElementById("hhNumber").value.trim()
    };

    try {
      const res = await apiRequest("update_user", payload);
      if (res.user) {
        state.user = { ...state.user, ...res.user, points: Number(res.user.points ?? state.user.points) };
      } else {
        state.user = { ...state.user, ...payload };
      }
    } catch (err) {
      if (!err.isNetwork) {
        playSound("error");
        showToast(err.message);
        return;
      }
      enqueueOfflineAction("update_user", payload);
      state.user = { ...state.user, ...payload };
    }

    saveState();
    playSound("pop");
    showToast(`Profile updated for ${state.user.name} (${state.user.ward}, ${state.user.house})`);
  });

  // Dynamic guidance tip when selecting pickup category
  document.querySelectorAll('input[name="pickupCat"]').forEach(radio => {
    radio.addEventListener("change", () => {
      updatePickupGuidanceTip();
    });
  });

  document.getElementById("pickupForm").addEventListener("submit", async e => {
    e.preventDefault();
    const category = document.querySelector('input[name="pickupCat"]:checked').value;
    const weight = Number(document.getElementById("pickupWeight").value) || 5;
    const mode = document.getElementById("pickupMode").value;
    const bin = CATEGORY_TO_BIN[category] || "Green";
    const reqPayload = {
      resident: state.user.name,
      ward: state.user.ward,
      house: state.user.house,
      category,
      weight,
      mode
    };

    let newReq;
    try {
      const res = await apiRequest("create_pickup", reqPayload);
      newReq = res.request;
      if (res.state) {
        state = { ...state, ...res.state, pendingSyncQueue: state.pendingSyncQueue };
      } else {
        state.requests.unshift(newReq);
      }
    } catch (err) {
      if (!err.isNetwork) {
        playSound("error");
        showToast(err.message);
        return;
      }
      enqueueOfflineAction("create_pickup", reqPayload);
      newReq = {
        id: `REQ-${100 + state.requests.length + 1}`,
        resident: state.user.name,
        ward: state.user.ward,
        house: state.user.house,
        category,
        bin,
        weight,
        mode,
        assignedTo: "Unassigned",
        status: "Pending"
      };
      state.requests.unshift(newReq);
    }

    const btn = document.getElementById("btnSubmitPickup") || e.target;
    const rect = btn.getBoundingClientRect();
    triggerParticleBurst(rect.left + rect.width / 2, rect.top);
    playSound("pop");

    saveState();
    renderAll();
    showToast(`Pickup ${newReq.id} scheduled for ${newReq.ward} (${weight} kg ${category}).`);
  });


  // ==================== DUMPING PHOTO UPLOAD LOGIC ====================
  let currentDumpingPhoto = "";
  let currentDumpingFile = null;
  let currentSampleKey = "";

  function setDumpingPhotoPreview(photoUrl) {
    currentDumpingPhoto = photoUrl;
    const previewContainer = document.getElementById("dropzonePreview");
    const emptyPrompt = document.getElementById("dropzoneEmpty");
    const previewImg = document.getElementById("dumpPreviewImg");

    if (photoUrl) {
      if (previewImg) previewImg.src = photoUrl;
      if (previewContainer) previewContainer.classList.remove("hidden");
      if (emptyPrompt) emptyPrompt.classList.add("hidden");
    } else {
      if (previewImg) previewImg.src = "";
      if (previewContainer) previewContainer.classList.add("hidden");
      if (emptyPrompt) emptyPrompt.classList.remove("hidden");
    }
  }

  function handleSelectedImageFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    currentDumpingFile = file;
    currentSampleKey = "";
    const reader = new FileReader();
    reader.onload = evt => {
      setDumpingPhotoPreview(evt.target.result);
      document.querySelectorAll("#samplePhotoChips .sample-chip").forEach(c => c.classList.remove("active"));
      playSound("pop");
      showToast(`Attached evidence photo "${file.name.slice(0, 24)}"`);
    };
    reader.readAsDataURL(file);
  }

  // File input change
  const dumpPhotoInput = document.getElementById("dumpPhotoInput");
  if (dumpPhotoInput) {
    dumpPhotoInput.addEventListener("change", e => {
      const file = e.target.files && e.target.files[0];
      if (file) handleSelectedImageFile(file);
    });
  }

  // Remove photo button
  const btnRemovePhoto = document.getElementById("btnRemovePhoto");
  if (btnRemovePhoto) {
    btnRemovePhoto.addEventListener("click", e => {
      e.stopPropagation();
      currentDumpingFile = null;
      currentSampleKey = "";
      setDumpingPhotoPreview("");
      if (dumpPhotoInput) dumpPhotoInput.value = "";
      document.querySelectorAll("#samplePhotoChips .sample-chip").forEach(c => c.classList.remove("active"));
      playSound("pop");
    });
  }

  // Dropzone drag & drop
  const dropzone = document.getElementById("dumpDropzone");
  if (dropzone) {
    ['dragenter', 'dragover'].forEach(eventName => {
      dropzone.addEventListener(eventName, e => {
        e.preventDefault();
        dropzone.classList.add("dragover");
      }, false);
    });
    ['dragleave', 'drop'].forEach(eventName => {
      dropzone.addEventListener(eventName, e => {
        e.preventDefault();
        dropzone.classList.remove("dragover");
      }, false);
    });
    dropzone.addEventListener("drop", e => {
      const dt = e.dataTransfer;
      const file = dt && dt.files && dt.files[0];
      if (file) handleSelectedImageFile(file);
    });
  }

  // Sample photo chips
  document.querySelectorAll("#samplePhotoChips .sample-chip").forEach(chip => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("#samplePhotoChips .sample-chip").forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
      const sampleKey = chip.dataset.sample;
      currentDumpingFile = null;
      currentSampleKey = sampleKey;
      const sampleUrl = window.GRAMSWACHH_SEED && window.GRAMSWACHH_SEED.samplePhotos && window.GRAMSWACHH_SEED.samplePhotos[sampleKey];
      if (sampleUrl) {
        setDumpingPhotoPreview(sampleUrl);
        playSound("pop");
      }
    });
  });

  // ==================== EVIDENCE FILE EXPLORER ====================
  let evidenceViewMode = "grid";

  function escapeEvidenceText(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function collectEvidenceFiles() {
    const records = new Map();
    const complaints = [
      ...(Array.isArray(state.complaints) ? state.complaints : []),
      ...(Array.isArray(state.myComplaints) ? state.myComplaints : [])
    ];

    if (currentDumpingFile) {
      const record = {
        id: "CURRENT",
        name: currentDumpingFile.name || "selected-photo",
        src: currentDumpingPhoto,
        type: "uploaded",
        location: "Current upload selection",
        ward: "Not submitted"
      };
      records.set(`current:${record.name}`, record);
    }

    complaints.forEach(cmp => {
      if (!cmp.photo) return;
      const src = resolveComplaintPhoto(cmp.photo, "");
      if (!src) return;
      const isSample = typeof cmp.photo === "string" && cmp.photo.startsWith("sample:");
      records.set(`${cmp.id}:${cmp.photo}`, {
        id: cmp.id,
        name: isSample ? `${cmp.id}-${cmp.photo.slice(7)}.jpg` : `${cmp.id}-evidence.jpg`,
        src,
        type: isSample ? "sample" : "uploaded",
        location: cmp.location || "Village location",
        ward: cmp.ward || "Unknown ward"
      });
    });

    return Array.from(records.values());
  }

  function renderEvidenceExplorer() {
    const grid = document.getElementById("evidenceFileGrid");
    const count = document.getElementById("evidenceExplorerCount");
    const search = document.getElementById("evidenceSearchInput");
    const typeFilter = document.getElementById("evidenceTypeFilter");
    if (!grid || !search || !typeFilter) return;

    const query = search.value.trim().toLowerCase();
    const type = typeFilter.value;
    const files = collectEvidenceFiles().filter(file => {
      const matchesType = type === "all" || file.type === type;
      const matchesSearch = !query || `${file.id} ${file.name} ${file.location} ${file.ward}`.toLowerCase().includes(query);
      return matchesType && matchesSearch;
    });

    if (count) count.textContent = `${files.length} ${files.length === 1 ? "file" : "files"}`;
    grid.classList.toggle("list-view", evidenceViewMode === "list");

    if (files.length === 0) {
      grid.innerHTML = `<div class="evidence-empty"><strong>No evidence files found</strong><br/><small>Try another search or submit/upload a photo first.</small></div>`;
      return;
    }

    grid.innerHTML = files.map(file => {
      const safeName = escapeEvidenceText(file.name);
      const safeId = escapeEvidenceText(file.id);
      const safeLocation = escapeEvidenceText(file.location);
      const safeWard = escapeEvidenceText(file.ward);
      const safeSrc = escapeEvidenceText(file.src);
      const downloadLink = /^data:image|^uploads\//.test(file.src)
        ? `<a href="${safeSrc}" download="${safeName}" title="Download evidence">Download</a>`
        : "";
      return `
        <article class="evidence-file-card" data-evidence-src="${safeSrc}" data-evidence-title="${safeId}">
          <img class="evidence-file-thumb" src="${safeSrc}" alt="Evidence for ${safeId}" />
          <div class="evidence-file-details">
            <strong title="${safeName}">${safeName}</strong>
            <small title="${safeLocation}">${safeWard} · ${safeLocation}</small>
            <div class="evidence-file-actions">
              <button type="button" data-preview-evidence title="Preview evidence">Preview</button>
              ${downloadLink}
            </div>
          </div>
        </article>
      `;
    }).join("");

    grid.querySelectorAll("[data-preview-evidence]").forEach(button => {
      button.addEventListener("click", () => {
        const card = button.closest("[data-evidence-src]");
        if (!card) return;
        openPhotoModal(card.dataset.evidenceSrc, `${card.dataset.evidenceTitle} Evidence`, "GramSwachh evidence file");
      });
    });
  }

  function openEvidenceExplorer() {
    const modal = document.getElementById("evidenceExplorerModal");
    if (!modal) return;
    modal.classList.remove("hidden");
    modal.setAttribute("aria-hidden", "false");
    renderEvidenceExplorer();
    const search = document.getElementById("evidenceSearchInput");
    if (search) window.setTimeout(() => search.focus(), 50);
  }

  function closeEvidenceExplorer() {
    const modal = document.getElementById("evidenceExplorerModal");
    if (!modal) return;
    modal.classList.add("hidden");
    modal.setAttribute("aria-hidden", "true");
  }

  const openEvidenceExplorerBtn = document.getElementById("openEvidenceExplorer");
  if (openEvidenceExplorerBtn) openEvidenceExplorerBtn.addEventListener("click", openEvidenceExplorer);
  const evidenceExplorerClose = document.getElementById("evidenceExplorerClose");
  if (evidenceExplorerClose) evidenceExplorerClose.addEventListener("click", closeEvidenceExplorer);
  const evidenceExplorerBackdrop = document.getElementById("evidenceExplorerBackdrop");
  if (evidenceExplorerBackdrop) evidenceExplorerBackdrop.addEventListener("click", closeEvidenceExplorer);
  const evidenceSearchInput = document.getElementById("evidenceSearchInput");
  if (evidenceSearchInput) evidenceSearchInput.addEventListener("input", renderEvidenceExplorer);
  const evidenceTypeFilter = document.getElementById("evidenceTypeFilter");
  if (evidenceTypeFilter) evidenceTypeFilter.addEventListener("change", renderEvidenceExplorer);
  const evidenceRefresh = document.getElementById("evidenceExplorerRefresh");
  if (evidenceRefresh) evidenceRefresh.addEventListener("click", () => {
    renderEvidenceExplorer();
    playSound("pop");
  });
  document.querySelectorAll("[data-evidence-view]").forEach(button => {
    button.addEventListener("click", () => {
      evidenceViewMode = button.dataset.evidenceView || "grid";
      document.querySelectorAll("[data-evidence-view]").forEach(item => item.classList.remove("active"));
      button.classList.add("active");
      renderEvidenceExplorer();
    });
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeEvidenceExplorer();
    }
  });

  // Photo Lightbox Modal
  function openPhotoModal(imgSrc, title, subtitle) {
    const modal = document.getElementById("photoModal");
    const modalImg = document.getElementById("photoModalImg");
    const modalTitle = document.getElementById("photoModalTitle");
    const modalSub = document.getElementById("photoModalSub");
    if (!modal) return;
    if (modalImg) modalImg.src = imgSrc;
    if (modalTitle) modalTitle.textContent = title || "Dumping Site Photo Evidence";
    if (modalSub) modalSub.textContent = subtitle || "Resident Uploaded Evidence";
    modal.classList.remove("hidden");
    playSound("pop");
  }

  function closePhotoModal() {
    const modal = document.getElementById("photoModal");
    if (modal) modal.classList.add("hidden");
  }

  const modalCloseBtn = document.getElementById("photoModalClose");
  if (modalCloseBtn) modalCloseBtn.addEventListener("click", closePhotoModal);
  const modalBackdrop = document.getElementById("photoModalBackdrop");
  if (modalBackdrop) modalBackdrop.addEventListener("click", closePhotoModal);

  // Start with empty dropzone so real JPG/PNG/WebP photos can be uploaded cleanly
  setDumpingPhotoPreview("");

  let editingComplaintId = null;
  let editPhotoRemoved = false;

  function startEditComplaint(cmp) {
    editingComplaintId = cmp.id;
    editPhotoRemoved = false;

    const reportTab = document.querySelector('[data-subtab="report-dump"]');
    if (reportTab) reportTab.click();

    const wardEl = document.getElementById("dumpWard");
    const locEl = document.getElementById("dumpLocation");
    const descEl = document.getElementById("dumpDesc");
    if (wardEl) wardEl.value = cmp.ward || "Ward 4";
    if (locEl) locEl.value = cmp.location || "";
    if (descEl) descEl.value = cmp.desc || "";

    currentDumpingFile = null;
    if (dumpPhotoInput) dumpPhotoInput.value = "";
    document.querySelectorAll("#samplePhotoChips .sample-chip").forEach(c => c.classList.remove("active"));

    if (cmp.photo && typeof cmp.photo === "string" && cmp.photo.startsWith("sample:")) {
      currentSampleKey = cmp.photo.slice(7);
      const chip = document.querySelector(`#samplePhotoChips .sample-chip[data-sample="${currentSampleKey}"]`);
      if (chip) chip.classList.add("active");
    } else {
      currentSampleKey = "";
    }
    const resolvedPhoto = resolveComplaintPhoto(cmp.photo, "");
    setDumpingPhotoPreview(resolvedPhoto);

    const submitBtn = document.getElementById("btnSubmitDump");
    const cancelBtn = document.getElementById("btnCancelDumpEdit");
    if (submitBtn) submitBtn.textContent = `💾 Save Changes (${cmp.id})`;
    if (cancelBtn) cancelBtn.classList.remove("hidden");

    const formEl = document.getElementById("dumpingReportForm");
    if (formEl) formEl.scrollIntoView({ behavior: "smooth", block: "center" });
    playSound("pop");
  }

  function resetComplaintFormMode() {
    editingComplaintId = null;
    editPhotoRemoved = false;
    const formEl = document.getElementById("dumpingReportForm");
    if (formEl) formEl.reset();
    currentDumpingFile = null;
    currentSampleKey = "";
    currentDumpingPhoto = "";
    if (dumpPhotoInput) dumpPhotoInput.value = "";
    document.querySelectorAll("#samplePhotoChips .sample-chip").forEach(c => c.classList.remove("active"));
    setDumpingPhotoPreview("");
    const submitBtn = document.getElementById("btnSubmitDump");
    const cancelBtn = document.getElementById("btnCancelDumpEdit");
    const loc = (window.GRAMSWACHH_LOCALES && window.GRAMSWACHH_LOCALES[state.lang]) || {};
    if (submitBtn) submitBtn.textContent = loc.btnSubmitDump || "Submit Dumping Complaint";
    if (cancelBtn) cancelBtn.classList.add("hidden");
  }

  const btnCancelDumpEdit = document.getElementById("btnCancelDumpEdit");
  if (btnCancelDumpEdit) {
    btnCancelDumpEdit.addEventListener("click", () => {
      resetComplaintFormMode();
      playSound("pop");
    });
  }

  if (btnRemovePhoto) {
    btnRemovePhoto.addEventListener("click", () => {
      if (editingComplaintId) editPhotoRemoved = true;
    });
  }

  document.getElementById("dumpingReportForm").addEventListener("submit", async e => {
    e.preventDefault();
    const ward = document.getElementById("dumpWard").value;
    const location = document.getElementById("dumpLocation").value.trim();
    const desc = document.getElementById("dumpDesc").value.trim();

    const isEditing = !!editingComplaintId;
    const targetId = editingComplaintId;
    let savedCmp;
    let savedToDb = false;
    try {
      const formData = new FormData();
      if (isEditing) formData.append("id", targetId);
      formData.append("ward", ward);
      formData.append("location", location);
      formData.append("desc", desc);
      if (currentDumpingFile) {
        formData.append("photo", currentDumpingFile);
      } else if (currentSampleKey) {
        formData.append("sample", currentSampleKey);
      } else if (isEditing && editPhotoRemoved) {
        formData.append("removePhoto", "1");
      }
      const action = isEditing ? "update_complaint" : "create_complaint";
      const res = await apiRequest(action, formData, true);
      savedCmp = res.complaint;
      savedToDb = true;
      if (res.state) {
        state = { ...state, ...res.state, pendingSyncQueue: state.pendingSyncQueue };
      } else if (isEditing) {
        state.complaints = state.complaints.map(c => c.id === targetId ? savedCmp : c);
        state.myComplaints = (state.myComplaints || []).map(c => c.id === targetId ? savedCmp : c);
      } else {
        state.complaints.unshift(savedCmp);
        state.myComplaints = [savedCmp, ...(state.myComplaints || [])];
      }
    } catch (err) {
      if (!err.isNetwork) {
        playSound("error");
        showToast(err.message);
        return;
      }
      const photoFallback = currentDumpingPhoto || "";
      if (isEditing) {
        enqueueOfflineAction("update_complaint", { id: targetId, ward, location, desc, sample: currentSampleKey || "", removePhoto: editPhotoRemoved ? "1" : "0" });
        savedCmp = { id: targetId, ward, location, desc, photo: editPhotoRemoved ? "" : (photoFallback || (state.complaints.find(c => c.id === targetId)?.photo || "")), status: state.complaints.find(c => c.id === targetId)?.status || "Open" };
        state.complaints = state.complaints.map(c => c.id === targetId ? savedCmp : c);
        state.myComplaints = (state.myComplaints || []).map(c => c.id === targetId ? savedCmp : c);
      } else {
        enqueueOfflineAction("create_complaint", { ward, location, desc, sample: currentSampleKey || "", photo: photoFallback });
        savedCmp = {
          id: `CMP-${10 + state.complaints.length + 1}`,
          ward,
          location,
          desc,
          photo: photoFallback,
          status: "Open"
        };
        state.complaints.unshift(savedCmp);
        state.myComplaints = [savedCmp, ...(state.myComplaints || [])];
      }
    }

    resetComplaintFormMode();
    saveState();
    playSound("chime");
    renderAll();
    showToast(`✅ Dumping complaint ${savedCmp.id} ${isEditing ? "updated" : "submitted"} for ${savedCmp.ward}!`);
  });

  async function redeemPoints(cost, label) {
    try {
      const res = await apiRequest("redeem_points", { cost, label });
      state.user.points = res.points;
      state.compostBags = res.compostBags;
      if (res.walletSummary) state.walletSummary = res.walletSummary;
      if (Array.isArray(res.pointTransactions)) state.pointTransactions = res.pointTransactions;
    } catch (err) {
      if (!err.isNetwork) {
        playSound("error");
        showToast(err.message);
        return;
      }
      if (state.user.points < cost) {
        playSound("error");
        showToast(`Need ${cost} Green Points (you have ${state.user.points}). Schedule more segregated pickups!`);
        return;
      }
      if (state.compostBags <= 0) {
        showToast("Compost stock is currently empty. Check back after next facility batch.");
        return;
      }
      enqueueOfflineAction("redeem_points", { cost, label });
      state.user.points -= cost;
      state.compostBags -= 1;
      const newTx = {
        id: Date.now(),
        type: "withdrawn",
        points: cost,
        rupeeValue: cost * 0.5,
        method: "Compost Redemption",
        accountRef: "Panchayat Depot",
        description: `Redeemed: ${label}`,
        status: "Processed",
        createdAt: new Date().toISOString().slice(0, 10)
      };
      state.pointTransactions = [newTx, ...(state.pointTransactions || [])];
      state.walletSummary = computeLocalWalletSummary(state.pointTransactions, state.user.points);
    }

    saveState();
    playSound("chime");
    renderAll();
    showToast(`Redeemed ${label}! Collect from your Gram Panchayat Compost Center.`);
  }

  document.getElementById("redeemCompostBtn").addEventListener("click", () => redeemPoints(100, "10 kg Organic Compost Bag"));
  document.getElementById("redeemKitBtn").addEventListener("click", () => redeemPoints(180, "Vermicompost Starter Kit"));

  // ==================== POINTS WITHDRAWAL HANDLERS ====================
  const jumpWithdrawBtn = document.getElementById("jumpWithdrawBtn");
  if (jumpWithdrawBtn) {
    jumpWithdrawBtn.addEventListener("click", () => {
      const sec = document.getElementById("pointsWalletSection");
      if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  const withdrawPtsInput = document.getElementById("withdrawPoints");
  const withdrawMethodSel = document.getElementById("withdrawMethod");
  if (withdrawPtsInput) withdrawPtsInput.addEventListener("input", updateWithdrawPreview);
  if (withdrawMethodSel) withdrawMethodSel.addEventListener("change", updateWithdrawPreview);

  document.querySelectorAll("#withdrawPresets .preset-chip").forEach(chip => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("#withdrawPresets .preset-chip").forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
      const val = chip.dataset.pts;
      if (withdrawPtsInput) {
        if (val === "max") {
          const maxPts = Math.max(10, Number(state.user?.points ?? 0));
          withdrawPtsInput.value = maxPts;
        } else {
          withdrawPtsInput.value = Number(val);
        }
        updateWithdrawPreview();
        playSound("pop");
      }
    });
  });

  const withdrawForm = document.getElementById("withdrawForm");
  if (withdrawForm) {
    withdrawForm.addEventListener("submit", async e => {
      e.preventDefault();
      const pts = Number(document.getElementById("withdrawPoints").value) || 0;
      const method = document.getElementById("withdrawMethod").value;
      const accountRef = document.getElementById("withdrawAccount").value.trim();

      if (pts < 10) {
        playSound("error");
        showToast("Minimum withdrawal is 10 Green Points.");
        return;
      }
      if (!accountRef) {
        playSound("error");
        showToast("Please enter UPI ID or Panchayat Voucher reference.");
        return;
      }

      let rs = Math.round(pts * 0.5);
      try {
        const res = await apiRequest("withdraw_points", { points: pts, method, accountRef });
        state.user.points = res.points;
        if (res.compostBags !== undefined) state.compostBags = res.compostBags;
        if (res.walletSummary) state.walletSummary = res.walletSummary;
        if (Array.isArray(res.pointTransactions)) state.pointTransactions = res.pointTransactions;
        rs = Math.round(res.rupeePayout ?? rs);
      } catch (err) {
        if (!err.isNetwork) {
          playSound("error");
          showToast(err.message);
          return;
        }
        if (state.user.points < pts) {
          playSound("error");
          showToast(`Insufficient balance: need ${pts} pts, available ${state.user.points} pts.`);
          return;
        }
        enqueueOfflineAction("withdraw_points", { points: pts, method, accountRef });
        state.user.points -= pts;
        const newTx = {
          id: Date.now(),
          type: "withdrawn",
          points: pts,
          rupeeValue: rs,
          method,
          accountRef,
          description: `${method} (₹${rs}) -> ${accountRef}`,
          status: "Processed",
          createdAt: new Date().toISOString().slice(0, 10)
        };
        state.pointTransactions = [newTx, ...(state.pointTransactions || [])];
        state.walletSummary = computeLocalWalletSummary(state.pointTransactions, state.user.points);
      }

      const submitBtn = document.getElementById("btnWithdrawSubmit");
      if (submitBtn) {
        const rect = submitBtn.getBoundingClientRect();
        triggerParticleBurst(rect.left + rect.width / 2, rect.top);
      }
      saveState();
      playSound("chime");
      renderAll();
      showToast(`💸 Withdrawal processed! -${pts} pts (₹${rs}) sent via ${method}.`);
    });
  }

  // ==================== PANCHAYAT ANALYTICS & CHARTS ====================
  function renderAnalytics() {
    const srv = state.analytics || null;
    const totalOutputKg = srv ? Number(srv.recoveryOutputKg) : state.processingLogs.reduce((sum, l) => sum + Number(l.outputKg), 0);
    const pendingComplaints = srv
      ? Number(srv.pendingComplaints)
      : state.complaints.filter(c => c.status !== "Cleaned").length;

    let totalsByBin = { Green: 980, Brown: 1120, Blue: 540, Red: 120, Black: 80 };
    if (srv && srv.totalsByBin) {
      totalsByBin = srv.totalsByBin;
    } else {
      state.requests.forEach(r => {
        totalsByBin[r.bin] = (totalsByBin[r.bin] || 0) + Number(r.weight);
      });
    }

    const grandTotal = srv ? Number(srv.totalWasteKg) : Object.values(totalsByBin).reduce((a, b) => a + b, 0);
    const segRate = srv ? Number(srv.segregationRate) : 84;

    document.getElementById("kpiTotalWaste").textContent = `${grandTotal.toLocaleString()} kg`;
    document.getElementById("heroTotalWaste").textContent = `${grandTotal.toLocaleString()} kg`;
    document.getElementById("kpiSegRate").textContent = `${segRate}%`;
    const heroSegEl = document.getElementById("heroSegRate");
    if (heroSegEl) heroSegEl.textContent = `${segRate}%`;
    document.getElementById("kpiRecovery").textContent = `${totalOutputKg.toLocaleString()} kg`;
    document.getElementById("heroCompost").textContent = `${totalOutputKg.toLocaleString()} kg`;
    document.getElementById("kpiComplaints").textContent = pendingComplaints;

    const svg = document.getElementById("wastePieSvg");
    const legend = document.getElementById("wastePieLegend");
    const radius = 80;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    svg.innerHTML = `<circle cx="110" cy="110" r="${radius}" fill="none" stroke="#eee" stroke-width="34" />`;
    legend.innerHTML = "";

    Object.entries(totalsByBin).forEach(([bin, val]) => {
      const pct = val / grandTotal;
      const dash = pct * circumference;
      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("cx", "110");
      circle.setAttribute("cy", "110");
      circle.setAttribute("r", radius);
      circle.setAttribute("fill", "none");
      circle.setAttribute("stroke", BIN_COLORS[bin]);
      circle.setAttribute("stroke-width", "34");
      circle.setAttribute("stroke-dasharray", `${dash} ${circumference - dash}`);
      circle.setAttribute("stroke-dashoffset", -offset);
      circle.setAttribute("transform", "rotate(-90 110 110)");
      svg.appendChild(circle);
      offset += dash;

      const loc = (window.GRAMSWACHH_LOCALES && window.GRAMSWACHH_LOCALES[state.lang]) || {};
      const binKeyMap = { Green: "binWet", Brown: "binAgri", Blue: "binDry", Red: "binHazard", Black: "binSanitary" };
      const localizedBin = (loc && loc[binKeyMap[bin]]) || bin;
      const row = document.createElement("div");
      row.className = "legend-row";
      row.innerHTML = `<span class="legend-dot" style="background:${BIN_COLORS[bin]}"></span><span><strong>${localizedBin}</strong>: ${val} kg (${Math.round(pct * 100)}%)</span>`;
      legend.appendChild(row);
    });

    // Ward Comparison Bar Graph
    const barChart = document.getElementById("wardBarChart");
    barChart.innerHTML = state.wards.map(w => `
      <div class="bar-row">
        <span>${w.name}</span>
        <div class="bar-track">
          <div class="bar-fill ${w.rate < 70 ? 'warn' : ''}" style="width:${w.rate}%"></div>
        </div>
        <span>${w.rate}%</span>
      </div>
    `).join("");
  }

  // ==================== DISPATCH & COMPLAINTS ====================
  let wardMapFilter = "";

  function renderDispatch() {
    const search = document.getElementById("dispatchSearch").value.trim().toLowerCase();
    const tbody = document.getElementById("dispatchTableBody");

    const filtered = state.requests.filter(r => {
      const matchesMap = !wardMapFilter || r.ward === wardMapFilter;
      const matchesSearch = !search ||
        r.ward.toLowerCase().includes(search) ||
        r.category.toLowerCase().includes(search) ||
        r.resident.toLowerCase().includes(search);
      return matchesMap && matchesSearch;
    });

    const loc = (window.GRAMSWACHH_LOCALES && window.GRAMSWACHH_LOCALES[state.lang]) || {};
    tbody.innerHTML = filtered.map(r => {
      const catObj = window.GRAMSWACHH_SEED.categories.find(c => c.names && c.names.en === r.category);
      const catLabel = (catObj && catObj.names && (catObj.names[state.lang] || catObj.names.en)) || r.category;
      const binKeyMap = { Green: "binWet", Brown: "binAgri", Blue: "binDry", Red: "binHazard", Black: "binSanitary" };
      const binLabel = (loc && loc[binKeyMap[r.bin]]) || r.bin;
      const statusLabel = r.status === 'Collected' ? (loc.statusCollected || "Collected") : (loc.statusPending || "Pending");
      return `
      <tr>
        <td><strong>${r.ward}</strong><br/><small>${r.house} · ${r.resident}</small></td>
        <td><span class="bin-tag tag-${r.bin}">${binLabel}</span> ${catLabel}</td>
        <td>${r.weight} kg</td>
        <td>${r.assignedTo}</td>
        <td><span class="status-pill ${r.status === 'Collected' ? 'status-collected' : 'status-pending'}">${statusLabel}</span></td>
      </tr>
    `; }).join("");

    // Complaints Panel with Broom Sweep Animation
    const cmpPanel = document.getElementById("complaintsPanel");
    const fallbackPhoto = (window.GRAMSWACHH_SEED && window.GRAMSWACHH_SEED.samplePhotos && window.GRAMSWACHH_SEED.samplePhotos.canal) || "";
    cmpPanel.innerHTML = state.complaints.map(c => {
      const photoSrc = resolveComplaintPhoto(c.photo, fallbackPhoto);
      return `
      <div class="complaint-card" id="card-${c.id}">
        <div class="complaint-thumb-box" data-view-photo="${c.id}" title="Click to view full photo evidence">
          <img src="${photoSrc}" alt="Dump site photo" />
          <span class="thumb-zoom-icon">🔍</span>
        </div>
        <div class="complaint-body">
          <strong>${c.id} · ${c.ward}</strong> — ${c.location}<br/>
          <span class="muted-text">${c.desc}</span>
        </div>
        <select data-cmp-id="${c.id}" aria-label="Complaint status">
          <option value="Open" ${c.status === "Open" ? "selected" : ""}>${loc.statusOpen || "Open"}</option>
          <option value="In Progress" ${c.status === "In Progress" ? "selected" : ""}>${loc.statusInProgress || "In Progress"}</option>
          <option value="Cleaned" ${c.status === "Cleaned" ? "selected" : ""}>${loc.statusCleaned || "Cleaned"}</option>
        </select>
      </div>
    `; }).join("");

    cmpPanel.querySelectorAll("[data-view-photo]").forEach(box => {
      box.addEventListener("click", () => {
        const cmp = state.complaints.find(x => x.id === box.dataset.viewPhoto);
        if (cmp) {
          openPhotoModal(resolveComplaintPhoto(cmp.photo, fallbackPhoto), `${cmp.id} Evidence — ${cmp.ward}`, `${cmp.location} (${cmp.desc})`);
        }
      });
    });

    cmpPanel.querySelectorAll("[data-cmp-id]").forEach(sel => {
      sel.addEventListener("change", async () => {
        const cmp = state.complaints.find(x => x.id === sel.dataset.cmpId);
        if (cmp) {
          const nextStatus = sel.value;
          try {
            const res = await apiRequest("update_complaint_status", { id: cmp.id, status: nextStatus });
            if (res.state) {
              state = { ...state, ...res.state, pendingSyncQueue: state.pendingSyncQueue };
            }
          } catch (err) {
            if (!err.isNetwork) {
              playSound("error");
              showToast(err.message);
              return;
            }
            enqueueOfflineAction("update_complaint_status", { id: cmp.id, status: nextStatus });
          }
          cmp.status = nextStatus;
          saveState();
          renderAnalytics();

          if (cmp.status === "Cleaned") {
            const card = document.getElementById(`card-${cmp.id}`);
            if (card) {
              const wipe = document.createElement("div");
              wipe.className = "broom-sweep-effect";
              card.appendChild(wipe);
              setTimeout(() => wipe.remove(), 600);
            }
            playSound("sweep");
            showToast(`🧹 ${cmp.id} marked CLEANED! Village area sanitized.`);
          } else {
            playSound("pop");
            showToast(`${cmp.id} status updated to "${cmp.status}"`);
          }
        }
      });
    });
  }

  document.getElementById("dispatchSearch").addEventListener("input", () => {
    wardMapFilter = "";
    renderDispatch();
  });

  document.querySelectorAll(".ward-zone").forEach(zone => {
    zone.addEventListener("click", () => {
      const w = zone.dataset.ward;
      wardMapFilter = wardMapFilter === w ? "" : w;
      renderDispatch();
      playSound("pop");
      showToast(wardMapFilter ? `Filtered dispatch table to ${w}` : "Showing all wards");
    });
  });

  document.getElementById("bulkAssignBtn").addEventListener("click", async () => {
    const ward = document.getElementById("bulkWard").value;
    const cat = document.getElementById("bulkCategory").value;
    const tractor = document.getElementById("bulkTractor").value;
    let count = 0;

    try {
      const res = await apiRequest("bulk_assign", { ward, category: cat, tractor });
      count = res.assignedCount || 0;
      if (res.state) {
        state = { ...state, ...res.state, pendingSyncQueue: state.pendingSyncQueue };
      }
    } catch (err) {
      if (!err.isNetwork) {
        playSound("error");
        showToast(err.message);
        return;
      }
      enqueueOfflineAction("bulk_assign", { ward, category: cat, tractor });
      state.requests.forEach(r => {
        if (r.ward === ward && (cat === "All" || r.category === cat) && r.status === "Pending") {
          r.assignedTo = tractor;
          count++;
        }
      });
    }

    saveState();
    renderAll();
    playSound("pop");
    showToast(count > 0 ? `Bulk assigned ${count} request(s) in ${ward} to ${tractor}.` : `No pending matching requests in ${ward}.`);
  });

  // ==================== RESOURCE RECOVERY LOG ====================
  function renderRecovery() {
    document.getElementById("compostBagsCount").textContent = state.compostBags;
    const loc = (window.GRAMSWACHH_LOCALES && window.GRAMSWACHH_LOCALES[state.lang]) || {};
    const stockLbl = document.querySelector(".stock-meter span");
    if (stockLbl && loc.stockAvailable) {
      stockLbl.innerHTML = `${loc.stockAvailable} <strong id="compostBagsCount">${state.compostBags}</strong> ${state.lang === 'kn' ? 'ಚೀಲಗಳು' : state.lang === 'hi' ? 'थैले' : 'bags'}`;
    }
    const tbody = document.getElementById("processingTableBody");
    tbody.innerHTML = state.processingLogs.map(log => `
      <tr>
        <td><strong>${log.facility}</strong></td>
        <td>${log.inputKg} kg</td>
        <td><strong>${log.outputKg} kg</strong></td>
        <td>${log.product}</td>
        <td>${log.date}</td>
      </tr>
    `).join("");
  }

  document.getElementById("processingForm").addEventListener("submit", async e => {
    e.preventDefault();
    const payload = {
      facility: document.getElementById("procFacility").value,
      inputKg: Number(document.getElementById("procInputKg").value),
      outputKg: Number(document.getElementById("procOutputKg").value),
      product: document.getElementById("procProduct").value.trim()
    };

    let entry;
    try {
      const res = await apiRequest("create_processing_log", payload);
      entry = res.log;
      if (res.state) {
        state = { ...state, ...res.state, pendingSyncQueue: state.pendingSyncQueue };
      } else {
        state.compostBags = res.compostBags ?? state.compostBags;
        state.processingLogs.unshift(entry);
      }
    } catch (err) {
      if (!err.isNetwork) {
        playSound("error");
        showToast(err.message);
        return;
      }
      enqueueOfflineAction("create_processing_log", payload);
      entry = { ...payload, date: new Date().toISOString().slice(0, 10) };
      if (entry.facility.includes("Compost")) {
        state.compostBags += Math.floor(entry.outputKg / 10);
      }
      state.processingLogs.unshift(entry);
    }

    saveState();
    playSound("chime");
    renderAll();
    showToast(`Logged ${entry.inputKg} kg -> ${entry.outputKg} kg (${entry.product})`);
  });

  // ==================== WASTE GUIDE CMS ====================
  function renderCms() {
    const tbody = document.getElementById("cmsTableBody");
    if (!tbody) return;

    // Safety: ensure guideItems is never empty
    if (!state.guideItems || !Array.isArray(state.guideItems) || state.guideItems.length === 0) {
      state.guideItems = [...window.GRAMSWACHH_SEED.guideItems];
      saveState();
    }

    const loc = (window.GRAMSWACHH_LOCALES && window.GRAMSWACHH_LOCALES[state.lang]) || {};
    const binKeyMap = { Green: "binWet", Brown: "binAgri", Blue: "binDry", Red: "binHazard", Black: "binSanitary" };
    const removeLabel = loc.btnRemove || "Remove";

    tbody.innerHTML = state.guideItems.map(item => {
      const itemName = getGuideItemName(item, state.lang);
      const nameEn = (item.names && item.names.en) || item.en || "";
      const subtitle = (nameEn && nameEn !== itemName) ? nameEn : "";
      const binLabel = (loc && loc[binKeyMap[item.bin]]) || item.bin;
      const instruction = getGuideItemInstruction(item, state.lang);

      return `
      <tr>
        <td style="font-size:1.45rem; text-align:center;">${item.icon || "♻️"}</td>
        <td>
          <strong>${itemName}</strong>
          ${subtitle ? `<br/><small class="muted-text">${subtitle}</small>` : ""}
        </td>
        <td><span class="bin-tag tag-${item.bin}">${binLabel}</span></td>
        <td style="font-size:0.8rem; color:var(--text-muted); max-width:280px;">${instruction}</td>
        <td>
          <button type="button" class="btn btn-outline btn-sm" data-del-guide="${item.id}" title="${removeLabel}">
            ${removeLabel}
          </button>
        </td>
      </tr>
      `;
    }).join("");

    tbody.querySelectorAll("[data-del-guide]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const delId = btn.dataset.delGuide;
        try {
          const res = await apiRequest("delete_guide_item", { id: delId });
          if (res.state && res.state.guideItems) {
            state.guideItems = res.state.guideItems;
          }
        } catch (err) {
          if (!err.isNetwork) {
            playSound("error");
            showToast(err.message);
            return;
          }
          enqueueOfflineAction("delete_guide_item", { id: delId });
          state.guideItems = state.guideItems.filter(g => g.id !== delId);
          if (state.guideItems.length === 0) {
            state.guideItems = [...window.GRAMSWACHH_SEED.guideItems];
          }
        }
        saveState();
        renderAll();
        playSound("pop");
        showToast("Item removed from Waste Guide.");
      });
    });

    const resetBtn = document.getElementById("btnResetGuide");
    if (resetBtn && !resetBtn.dataset.bound) {
      resetBtn.dataset.bound = "true";
      resetBtn.addEventListener("click", async () => {
        try {
          const res = await apiRequest("reset_guide", {});
          if (res.state && res.state.guideItems) {
            state.guideItems = res.state.guideItems;
          }
        } catch (err) {
          if (!err.isNetwork) {
            playSound("error");
            showToast(err.message);
            return;
          }
          enqueueOfflineAction("reset_guide", {});
          state.guideItems = [...window.GRAMSWACHH_SEED.guideItems];
        }
        saveState();
        renderAll();
        playSound("chime");
        showToast("Restored all 10 default rural waste guide items!");
      });
    }
  }

  document.getElementById("cmsAddForm").addEventListener("submit", async e => {
    e.preventDefault();
    const en = document.getElementById("cmsItemEn").value.trim();
    const hi = document.getElementById("cmsItemHi").value.trim();
    const bin = document.getElementById("cmsBin").value;
    const icon = document.getElementById("cmsIcon").value.trim() || "♻️";
    const instruction = document.getElementById("cmsInstruction").value.trim();

    let newItem;
    try {
      const res = await apiRequest("add_guide_item", { en, hi, bin, icon, instruction });
      newItem = res.item;
    } catch (err) {
      if (!err.isNetwork) {
        playSound("error");
        showToast(err.message);
        return;
      }
      enqueueOfflineAction("add_guide_item", { en, hi, bin, icon, instruction });
      newItem = {
        id: `g-${Date.now()}`,
        names: { en, hi, kn: hi, te: hi, ta: hi, mr: hi, bn: hi, gu: hi, pa: hi, ml: hi, or: hi },
        en,
        hi,
        bin,
        icon,
        instructions: { en: instruction, hi: instruction, kn: instruction, te: instruction, ta: instruction, mr: instruction, bn: instruction, gu: instruction, pa: instruction, ml: instruction, or: instruction },
        instruction
      };
    }

    state.guideItems.unshift(newItem);
    document.getElementById("cmsAddForm").reset();
    saveState();
    playSound("pop");
    renderAll();
    showToast(`Published "${newItem.en}" to Waste Guide!`);
  });

  document.getElementById("broadcastForm").addEventListener("submit", async e => {
    e.preventDefault();
    const msg = document.getElementById("broadcastMsg").value.trim();
    try {
      const res = await apiRequest("send_broadcast", { message: msg });
      if (res.state) {
        state = { ...state, ...res.state, pendingSyncQueue: state.pendingSyncQueue };
      } else {
        state.broadcasts = [{ id: Date.now(), message: msg, createdAt: "Just now" }, ...(state.broadcasts || [])];
      }
    } catch (err) {
      if (!err.isNetwork) {
        playSound("error");
        showToast(err.message);
        return;
      }
      enqueueOfflineAction("send_broadcast", { message: msg });
      state.broadcasts = [{ id: Date.now(), message: msg, createdAt: "Offline queued" }, ...(state.broadcasts || [])];
    }
    saveState();
    renderAll();
    playSound("chime");
    showToast(`📢 SMS & App Alert Broadcasted: "${msg.slice(0, 64)}..."`);
  });

  // ==================== INTERACTIVE WASTE SORTING SIMULATOR ====================
  const WASTE_STREAM_ITEMS = [
    { name: "Vegetable Peels", icon: "🥬", bin: "Green", cat: "Household Organic (Wet)", weight: 3 },
    { name: "Banana Skin", icon: "🍌", bin: "Green", cat: "Household Organic (Wet)", weight: 2 },
    { name: "Crop Husk", icon: "🌾", bin: "Brown", cat: "Agricultural & Livestock", weight: 8 },
    { name: "Cow Dung", icon: "🐄", bin: "Brown", cat: "Agricultural & Livestock", weight: 15 },
    { name: "Milk Pouch", icon: "🧴", bin: "Blue", cat: "Recyclable Dry Waste", weight: 1 },
    { name: "Steel Can", icon: "🥫", bin: "Blue", cat: "Recyclable Dry Waste", weight: 2 },
    { name: "Pesticide Bottle", icon: "🧪", bin: "Red", cat: "Hazardous & E-Waste", weight: 4 },
    { name: "Broken Bulb", icon: "💡", bin: "Red", cat: "Hazardous & E-Waste", weight: 1 },
    { name: "Expired Syringe", icon: "💉", bin: "Black", cat: "Sanitary & Biomedical", weight: 1 },
    { name: "Medical Bandage", icon: "🩹", bin: "Black", cat: "Sanitary & Biomedical", weight: 1 }
  ];

  function renderSortingStats() {
    const sc = document.getElementById("simScore");
    const st = document.getElementById("simStreak");
    const dv = document.getElementById("simDiverted");
    if (sc) sc.textContent = `${simScore} pts`;
    if (st) st.textContent = `🔥 ${simStreak}`;
    if (dv) dv.textContent = `${simDivertedKg} kg`;
  }

  function spawnConveyorItems() {
    const row = document.getElementById("conveyorItems");
    if (!row) return;
    const shuffled = [...WASTE_STREAM_ITEMS].sort(() => 0.5 - Math.random());
    shuffled.forEach(item => {
      const chip = document.createElement("div");
      chip.className = "conveyor-waste-item";
      chip.dataset.bin = item.bin;
      chip.dataset.cat = item.cat;
      chip.dataset.weight = item.weight;
      chip.innerHTML = `<span class="waste-ico">${item.icon}</span><span>${item.name}</span>`;
      chip.addEventListener("click", () => tossItemToBin(chip, item));
      row.appendChild(chip);
    });
  }

  function tossItemToBin(chipEl, item) {
    if (chipEl.dataset.tossing === "true") return;
    chipEl.dataset.tossing = "true";

    const targetBin = document.querySelector(`.sort-bin-target[data-target-bin="${item.bin}"]`);
    if (!targetBin) return;

    const chipRect = chipEl.getBoundingClientRect();
    const binRect = targetBin.getBoundingClientRect();

    // Spawn floating clone for arc animation
    const clone = document.createElement("div");
    clone.className = "tossing-waste-clone";
    clone.textContent = item.icon;
    clone.style.left = chipRect.left + chipRect.width / 2 + "px";
    clone.style.top = chipRect.top + "px";
    document.body.appendChild(clone);

    playSound("pop");

    // Fade and remove source item
    chipEl.style.opacity = "0.2";
    chipEl.style.pointerEvents = "none";

    requestAnimationFrame(() => {
      const destX = binRect.left + binRect.width / 2 - 16;
      const destY = binRect.top + 20;
      clone.style.transform = `translate(${destX - chipRect.left}px, ${destY - chipRect.top}px) scale(0.6) rotate(360deg)`;
      clone.style.opacity = "0.9";
    });

    setTimeout(() => {
      clone.remove();
      chipEl.remove();

      // Trigger Bin Gulp & Particle Burst
      targetBin.classList.add("is-gulping");
      setTimeout(() => targetBin.classList.remove("is-gulping"), 500);

      binCounts[item.bin]++;
      const counterEl = document.getElementById(`count-${item.bin}`);
      if (counterEl) counterEl.textContent = `${binCounts[item.bin]} items`;

      simScore += 20;
      simStreak += 1;
      simDivertedKg += item.weight;

      renderSortingStats();
      apiRequest("log_sorting", { deltaScore: 20, deltaDivertedKg: item.weight, bin: item.bin, itemName: item.name }).catch(err => {
        if (err.isNetwork) {
          enqueueOfflineAction("log_sorting", { deltaScore: 20, deltaDivertedKg: item.weight, bin: item.bin, itemName: item.name });
        }
      });

      triggerParticleBurst(binRect.left + binRect.width / 2, binRect.top + 20);
      playSound("chime");

      const loc = (window.GRAMSWACHH_LOCALES && window.GRAMSWACHH_LOCALES[state.lang]) || {};
      const locBin = loc["bin" + item.bin] || item.bin;
      const goodText = {
        en: `🎉 <strong>Great Sorting!</strong> Tossed <strong>${item.name}</strong> into <strong>${locBin} Bin</strong> (+20 pts). Sent to designated rural recovery facility!`,
        hi: `🎉 <strong>उत्कृष्ट छंटाई!</strong> <strong>${item.name}</strong> को <strong>${locBin} डिब्बे</strong> में डाला (+20 अंक)। ग्रामीण प्रसंस्करण इकाई को भेजा गया!`,
        kn: `🎉 <strong>ಅತ್ಯುತ್ತಮ ವಿಂಗಡಣೆ!</strong> <strong>${item.name}</strong> ಅನ್ನು <strong>${locBin} ತೊಟ್ಟಿಗೆ</strong> ಹಾಕಲಾಗಿದೆ (+20 ಅಂಕಗಳು). ಸೂಕ್ತ ಸಂಸ್ಕರಣಾ ಘಟಕಕ್ಕೆ ಕಳುಹಿಸಲಾಗಿದೆ!`,
        te: `🎉 <strong>గొప్ప వేరుచేత!</strong> <strong>${item.name}</strong> ను <strong>${locBin} డబ్బాలో</strong> వేశారు (+20 పాయింట్లు). గ్రామీణ ప్రాసెసింగ్ యూనిట్‌కు పంపబడింది!`
      }[state.lang] || `🎉 <strong>Great Sorting!</strong> Tossed <strong>${item.name}</strong> into <strong>${locBin} Bin</strong> (+20 pts). Sent to rural facility!`;
      document.getElementById("sortingFeedback").innerHTML = goodText;

      // Refill if conveyor gets low
      const remaining = document.querySelectorAll(".conveyor-waste-item");
      if (remaining.length <= 2) {
        spawnConveyorItems();
      }
    }, 550);
  }

  // Target Bins Error Shake if clicked directly without item
  document.querySelectorAll(".sort-bin-target").forEach(bin => {
    bin.addEventListener("click", () => {
      const firstItem = document.querySelector(".conveyor-waste-item");
      if (firstItem) {
        const itemBin = firstItem.dataset.bin;
        const targetBin = bin.dataset.targetBin;
        if (itemBin === targetBin) {
          const item = WASTE_STREAM_ITEMS.find(w => w.bin === itemBin && w.name === firstItem.querySelector("span:last-child").textContent);
          if (item) tossItemToBin(firstItem, item);
        } else {
          bin.classList.add("is-error");
          setTimeout(() => bin.classList.remove("is-error"), 500);
          playSound("error");
          document.getElementById("sortingFeedback").innerHTML =
            `⚠️ <strong>Sorting Check:</strong> First item on belt is <strong>${firstItem.textContent}</strong> (${itemBin} Bin). Try selecting its matching bin!`;
        }
      }
    });
  });

  const spawnBtn = document.getElementById("spawnMoreTrashBtn");
  if (spawnBtn) {
    spawnBtn.addEventListener("click", () => {
      spawnConveyorItems();
      playSound("pop");
      showToast("Fed 10 fresh rural waste items onto the motorized conveyor!");
    });
  }

  // ==================== SCROLL REVEAL ====================
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.05 });

  document.querySelectorAll(".reveal").forEach(el => observer.observe(el));

  function renderAll() {
    applyLocalization();
    configureAuthCardVisuals();
    updateAuthUI();
    renderLiveBroadcasts();
    renderSortingStats();
    renderClassification();
    renderVillagerAndCollector();
    renderAnalytics();
    renderDispatch();
    renderRecovery();
    renderCms();
  }

  renderAll();
  spawnConveyorItems();
  syncFromBackend(true);
  startContinuousSync();
})();
