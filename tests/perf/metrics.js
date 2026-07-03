const FULLLOAD_IGNORE_RE = new RegExp(
  process.env.FULLLOAD_IGNORE_REGEX
    || '(google-analytics|googletagmanager|doubleclick|hotjar|segment|amplitude|mixpanel|sentry|datadog|clarity|newrelic)',
  'i',
);
const FULLLOAD_ALLOW_RE = process.env.FULLLOAD_ALLOW_REGEX
  ? new RegExp(process.env.FULLLOAD_ALLOW_REGEX, 'i')
  : null;

const INP_EVENT_DURATION_THRESHOLD = Number(process.env.PERF_INP_EVENT_DURATION_THRESHOLD || 16);
const INP_MIN_VALID_MS = Number(process.env.PERF_INP_MIN_VALID_MS || 16);

export async function instalarObserverLcp(page) {
  page.__lastApiEnd = 0;
  page.__apiRequestsAtivos = 0;
  page.__lastApiTrackedAt = 0;

  page.on('requestfinished', async (request) => {
    try {
      const resourceType = request.resourceType();
      if (resourceType !== 'xhr' && resourceType !== 'fetch') return;
      const url = request.url();
      if (FULLLOAD_IGNORE_RE.test(url)) return;
      if (FULLLOAD_ALLOW_RE && !FULLLOAD_ALLOW_RE.test(url)) return;
      const timing = request.timing();
      const absEnd = timing.startTime + timing.responseEnd;
      if (absEnd > page.__lastApiEnd) {
        page.__lastApiEnd = absEnd;
      }
    } catch (_) {}
  });

  const markRequestStart = (request) => {
    try {
      const resourceType = request.resourceType();
      if (resourceType !== 'xhr' && resourceType !== 'fetch') return;
      const url = request.url();
      if (FULLLOAD_IGNORE_RE.test(url)) return;
      if (FULLLOAD_ALLOW_RE && !FULLLOAD_ALLOW_RE.test(url)) return;
      page.__lastApiTrackedAt = Date.now();
      page.__apiRequestsAtivos = (page.__apiRequestsAtivos || 0) + 1;
    } catch (_) {}
  };

  const markRequestEnd = (request) => {
    try {
      const resourceType = request.resourceType();
      if (resourceType !== 'xhr' && resourceType !== 'fetch') return;
      const url = request.url();
      if (FULLLOAD_IGNORE_RE.test(url)) return;
      if (FULLLOAD_ALLOW_RE && !FULLLOAD_ALLOW_RE.test(url)) return;
      page.__lastApiTrackedAt = Date.now();
      page.__apiRequestsAtivos = Math.max(0, (page.__apiRequestsAtivos || 0) - 1);
    } catch (_) {}
  };

  page.on('request', markRequestStart);
  page.on('requestfailed', markRequestEnd);
  page.on('requestfinished', markRequestEnd);

  await page.addInitScript((cfg) => {
    const eventDurationThreshold = Number(cfg?.eventDurationThreshold || 16);
    window.__perf = {
      lcp: 0,
      lastLcpAt: 0,
      observerStartedAt: performance.now(),
      cls: 0,
      inp: 0,
      inpPorInteracao: {},
      inpFallbackAmostras: [],
      lcpFinal: false,
      interacoes: 0,
      lcpElemento: null,
      lcpObserverOk: false,
      clsObserverOk: false,
      inpObserverOk: false,
    };

    const isSkeletonElement = (el) => {
      if (!el) return false;
      try {
        if (el.getAttribute('aria-hidden') === 'true') return true;
        if (el.getAttribute('role') === 'presentation') return true;
        const cls = (el.className || '').toLowerCase();
        if (/skeleton|placeholder|shimmer|loading|ghost/.test(cls)) return true;
        const style = window.getComputedStyle(el);
        if (style.opacity === '0') return true;
        if (style.visibility === 'hidden') return true;
      } catch (_) {}
      return false;
    };

    const isTinyElement = (entry) => {
      try {
        const size = Number(entry?.size || 0);
        if (size > 0 && size < 1200) return true;
        const rect = entry?.element?.getBoundingClientRect?.();
        if (!rect) return false;
        const area = Number((rect.width || 0) * (rect.height || 0));
        if (area > 0 && area < 1200) return true;
      } catch (_) {}
      return false;
    };

    const summarizeLcpElement = (entry) => {
      try {
        const el = entry?.element;
        if (!el) return null;
        const rect = el.getBoundingClientRect?.();
        const classText = String(el.className || '').trim();
        const classShort = classText
          ? classText.split(/\s+/).slice(0, 3).join('.')
          : '';
        return {
          tag: String(el.tagName || '').toLowerCase(),
          id: el.id || null,
          class: classShort || null,
          size: Number(entry?.size || 0),
          width: Number(rect?.width || 0),
          height: Number(rect?.height || 0),
        };
      } catch (_) {
        return null;
      }
    };

    try {
      new PerformanceObserver((list) => {
        window.__perf.lcpObserverOk = true;
        for (const entry of list.getEntries()) {
          if (isSkeletonElement(entry.element)) continue;
          if (isTinyElement(entry)) continue;
          if (entry.startTime > window.__perf.lcp) {
            window.__perf.lcp = entry.startTime;
            window.__perf.lastLcpAt = performance.now();
            window.__perf.lcpElemento = summarizeLcpElement(entry);
          }
        }
      }).observe({ type: 'largest-contentful-paint', buffered: true });

      addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
          window.__perf.lcpFinal = true;
        }
      }, { once: true, capture: true });

      addEventListener('pagehide', () => {
        window.__perf.lcpFinal = true;
      }, { once: true, capture: true });
    } catch (_) {}

    try {
      new PerformanceObserver((list) => {
        window.__perf.clsObserverOk = true;
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) {
            window.__perf.cls += entry.value;
          }
        }
      }).observe({ type: 'layout-shift', buffered: true });
    } catch (_) {}

    try {
      new PerformanceObserver((list) => {
        window.__perf.inpObserverOk = true;
        for (const entry of list.getEntries()) {
          const duration = Number(entry?.duration || 0);
          if (!Number.isFinite(duration) || duration <= 0) continue;

          const interactionId = Number(entry?.interactionId || 0);
          const eventName = String(entry?.name || 'event');
          const key = interactionId > 0
            ? String(interactionId)
            : `${eventName}-${Math.round(Number(entry?.startTime || 0))}`;

          const atual = Number(window.__perf.inpPorInteracao[key] || 0);
          if (duration > atual) window.__perf.inpPorInteracao[key] = duration;

          let piorInteracao = 0;
          for (const val of Object.values(window.__perf.inpPorInteracao)) {
            const n = Number(val || 0);
            if (n > piorInteracao) piorInteracao = n;
          }
          if (piorInteracao > window.__perf.inp) window.__perf.inp = piorInteracao;
        }
      }).observe({ type: 'event', buffered: true, durationThreshold: eventDurationThreshold });
    } catch (_) {}

    try {
      ['pointerdown', 'keydown', 'click', 'touchstart'].forEach((evt) => {
        addEventListener(evt, () => {
          window.__perf.interacoes = (window.__perf.interacoes || 0) + 1;
        }, { passive: true, capture: true });
      });
    } catch (_) {}

    // Fallback para ambientes onde Event Timing/INP não reporta entradas
    // Mede atraso aproximado de resposta visual após interação (2 rAFs).
    try {
      const markInpFallback = () => {
        const t0 = performance.now();
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            const delta = Math.max(0, performance.now() - t0);
            if (!Number.isFinite(delta) || delta <= 0) return;
            const arr = window.__perf.inpFallbackAmostras || [];
            arr.push(delta);
            if (arr.length > 100) arr.shift();
            window.__perf.inpFallbackAmostras = arr;
          });
        });
      };

      ['pointerdown', 'keydown', 'click', 'touchstart'].forEach((evt) => {
        addEventListener(evt, markInpFallback, { passive: true, capture: true });
      });
    } catch (_) {}
  }, { eventDurationThreshold: INP_EVENT_DURATION_THRESHOLD });
}

export async function lerMetricasNavegacao(page) {
  const maxWaitMs = Number(process.env.PERF_API_IDLE_MAX_WAIT_MS || 5000);
  const pollMs = Number(process.env.PERF_API_IDLE_POLL_MS || 100);
  const quietWindowMs = Number(process.env.PERF_API_QUIET_WINDOW_MS || 800);
  const lcpSettleMaxWaitMs = Number(process.env.PERF_LCP_SETTLE_MAX_WAIT_MS || 2500);
  const lcpQuietWindowMs = Number(process.env.PERF_LCP_QUIET_WINDOW_MS || 700);
  const lcpMinObserveMs = Number(process.env.PERF_LCP_MIN_OBSERVE_MS || 1200);
  const startedAt = Date.now();
  while ((Date.now() - startedAt) < maxWaitMs) {
    const apiAtivos = page.__apiRequestsAtivos || 0;
    const lastTrackedAt = page.__lastApiTrackedAt || 0;
    const quietFor = lastTrackedAt > 0 ? (Date.now() - lastTrackedAt) : quietWindowMs;
    if (apiAtivos <= 0 && quietFor >= quietWindowMs) break;
    await page.waitForTimeout(pollMs);
  }

  const lcpWaitStartedAt = Date.now();
  while ((Date.now() - lcpWaitStartedAt) < lcpSettleMaxWaitMs) {
    const lcpState = await page.evaluate(() => {
      const perf = window.__perf || {};
      const now = performance.now();
      const startedAt = Number(perf.observerStartedAt || 0);
      const lastLcpAt = Number(perf.lastLcpAt || 0);
      const observedFor = Math.max(0, now - startedAt);
      const quietFor = lastLcpAt > 0 ? Math.max(0, now - lastLcpAt) : observedFor;
      return {
        lcpFinal: Boolean(perf.lcpFinal),
        observedFor,
        quietFor,
      };
    }).catch(() => ({ lcpFinal: false, observedFor: lcpMinObserveMs, quietFor: lcpQuietWindowMs }));

    const hasObservedEnough = lcpState.observedFor >= lcpMinObserveMs;
    const hasSettled = lcpState.lcpFinal || lcpState.quietFor >= lcpQuietWindowMs;
    if (hasObservedEnough && hasSettled) break;
    await page.waitForTimeout(pollMs);
  }

  await page.waitForTimeout(300);

  return await page.evaluate(({ lastApiEndFromNode, inpMinValidMs }) => {
    const nav = performance.getEntriesByType('navigation')[0];
    const navStart = nav?.startTime ?? 0;
    const onLoadMs = nav ? nav.loadEventEnd - navStart : 0;

    const lastApiEndRelative = lastApiEndFromNode > 0
      ? lastApiEndFromNode - performance.timeOrigin
      : 0;

    const networkCompleteMs = Math.max(onLoadMs, lastApiEndRelative > 0 ? lastApiEndRelative : 0);
    const fullLoad = networkCompleteMs;

    const isSkeletonElement = (el) => {
      if (!el) return false;
      try {
        if (el.getAttribute('aria-hidden') === 'true') return true;
        if (el.getAttribute('role') === 'presentation') return true;
        const cls = (el.className || '').toLowerCase();
        if (/skeleton|placeholder|shimmer|loading|ghost/.test(cls)) return true;
        const style = window.getComputedStyle(el);
        if (style.opacity === '0') return true;
        if (style.visibility === 'hidden') return true;
      } catch (_) {}
      return false;
    };

    const isTinyElement = (entry) => {
      try {
        const size = Number(entry?.size || 0);
        if (size > 0 && size < 1200) return true;
        const rect = entry?.element?.getBoundingClientRect?.();
        if (!rect) return false;
        const area = Number((rect.width || 0) * (rect.height || 0));
        if (area > 0 && area < 1200) return true;
      } catch (_) {}
      return false;
    };

    const summarizeLcpElement = (entry) => {
      try {
        const el = entry?.element;
        if (!el) return null;
        const rect = el.getBoundingClientRect?.();
        const classText = String(el.className || '').trim();
        const classShort = classText
          ? classText.split(/\s+/).slice(0, 3).join('.')
          : '';
        return {
          tag: String(el.tagName || '').toLowerCase(),
          id: el.id || null,
          class: classShort || null,
          size: Number(entry?.size || 0),
          width: Number(rect?.width || 0),
          height: Number(rect?.height || 0),
        };
      } catch (_) {
        return null;
      }
    };

    let lcp = window.__perf?.lcp ?? 0;
    let lcpElemento = window.__perf?.lcpElemento ?? null;
    if (!(lcp > 0)) {
      try {
        const lcpEntries = performance.getEntriesByType('largest-contentful-paint');
        for (const entry of lcpEntries) {
          if (isSkeletonElement(entry.element)) continue;
          if (isTinyElement(entry)) continue;
          if (entry.startTime > lcp) {
            lcp = entry.startTime;
            lcpElemento = summarizeLcpElement(entry);
          }
        }
      } catch (_) {}
    }

    let cls = window.__perf?.cls ?? 0;
    if (!(cls > 0) && !window.__perf?.clsObserverOk) {
      try {
        let clsFromBuffer = 0;
        for (const entry of performance.getEntriesByType('layout-shift')) {
          if (!entry.hadRecentInput) clsFromBuffer += entry.value;
        }
        cls = clsFromBuffer;
      } catch (_) {}
    }

    let inp = window.__perf?.inp ?? 0;
    if (!(inp > 0) && !window.__perf?.inpObserverOk) {
      try {
        const porInteracao = {};
        const eventEntries = performance.getEntriesByType('event');
        for (const entry of eventEntries) {
          const duration = Number(entry?.duration || 0);
          if (!Number.isFinite(duration) || duration <= 0) continue;

          const interactionId = Number(entry?.interactionId || 0);
          const eventName = String(entry?.name || 'event');
          const key = interactionId > 0
            ? String(interactionId)
            : `${eventName}-${Math.round(Number(entry?.startTime || 0))}`;

          const atual = Number(porInteracao[key] || 0);
          if (duration > atual) porInteracao[key] = duration;
        }
        for (const val of Object.values(porInteracao)) {
          const n = Number(val || 0);
          if (n > inp) inp = n;
        }
      } catch (_) {}
    }

    if (!(inp > 0)) {
      const fallback = (window.__perf?.inpFallbackAmostras || [])
        .map((x) => Number(x || 0))
        .filter((x) => Number.isFinite(x) && x > 0);
      if (fallback.length) {
        inp = Math.max(...fallback);
      }
    }

    if (inp > 0 && inp < inpMinValidMs) {
      inp = 0;
    }

    const interacoes = Number(window.__perf?.interacoes || 0);
    const inpConfiavel = interacoes > 0 && (window.__perf?.inpObserverOk || inp > 0);

    return {
      lcp,
      fullLoad,
      onLoadMs,
      networkCompleteMs,
      cls,
      inp,
      lcpElemento,
      interacoes,
      inpConfiavel,
      lcpConfiavel: Boolean(window.__perf?.lcpObserverOk || lcp > 0),
      clsConfiavel: Boolean(window.__perf?.clsObserverOk),
      fullLoadConfiavel: Boolean(onLoadMs > 0 || networkCompleteMs > 0),
    };
  }, {
    lastApiEndFromNode: page.__lastApiEnd ?? 0,
    inpMinValidMs: INP_MIN_VALID_MS,
  });
}
