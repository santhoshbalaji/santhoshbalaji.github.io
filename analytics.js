// Counts visits in our own counter (Umami, run by the site's owner). No cookies, no page title, no visitor id.
// The Privacy page describes exactly what is sent and kept here: change both together.
(() => {
  const isProduction = window.location.hostname === "santhoshbalaji.cloud";
  const privacySignalEnabled =
    navigator.globalPrivacyControl === true ||
    navigator.doNotTrack === "1" ||
    window.doNotTrack === "1" ||
    navigator.msDoNotTrack === "1";
  // Automated browsers aren't visitors.
  if (!isProduction || privacySignalEnabled || navigator.webdriver) return;

  // The page's own address: /about, /about.html and links with extra text after "?" count as one page.
  const canonical = document.querySelector('link[rel="canonical"]')?.href;
  if (!canonical) return;

  // One note in the browser: the day of the last visit and whether there was an earlier one. Only "new" or "back" is sent.
  const seenBefore = () => {
    try {
      const KEY = "last-visit";
      const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
      const [day, seen] = (localStorage.getItem(KEY) ?? "").split(" ");
      const now = !day ? "new" : day === today ? seen : "back";
      localStorage.setItem(KEY, `${today} ${now}`);
      return now === "new" || now === "back" ? now : undefined;
    } catch {
      return undefined; // storage blocked: count the visit and say nothing about earlier ones
    }
  };

  // Only the other website's name, never the page there.
  let referrer;
  try {
    const from = new URL(document.referrer);
    if (/^https?:$/.test(from.protocol) && from.hostname !== window.location.hostname) referrer = `${from.origin}/`;
  } catch { /* opened directly */ }

  const page = new URL(canonical).pathname;
  const tag = seenBefore();
  const send = (type, details) =>
    fetch("https://stats.nammatn.in/api/send", {
      method: "POST",
      // Plain text on purpose: for "application/json" browsers send an extra permission request before every message.
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({
        type,
        payload: {
          website: "3844b12d-5282-4a8a-9987-3c5b1ebdf7ab",
          hostname: "santhoshbalaji.cloud",
          url: page,
          language: navigator.language,
          screen: `${screen.width}x${screen.height}`,
          tag,
          ...details,
        },
      }),
      credentials: "omit",
      referrerPolicy: "no-referrer",
      keepalive: true,
    }).catch(() => {}); // the page works the same without the counter

  // Links we share carry our own short labels (?utm_source=youtube&utm_campaign=video-name). Nothing else after "?" is read.
  const asked = new URLSearchParams(window.location.search);
  const labels = new URLSearchParams();
  for (const key of ["utm_source", "utm_medium", "utm_campaign"]) {
    const value = asked.get(key);
    if (value && /^[a-z0-9_-]{1,40}$/.test(value)) labels.set(key, value);
  }
  send("event", { url: labels.size ? `${page}?${labels}` : page, referrer });

  // The few actions we count. Never the contact form or the email link: a message has a name and a time,
  // so counting it would show whose visit it was.
  const ACTIONS = {
    "https://nammatn.in/": "Open NammaTN",
    "https://tarkso.com/": "Open Tarkso",
    "https://tarkso.com/field": "Open Tarkso Field",
    "https://fimra.cloud/": "Visit Open FIMRA",
    "https://oriv.dev/": "Open Oriv",
    "https://www.youtube.com/@santhoshbala_s": "Open YouTube",
    "https://x.com/SanthoshBala_S": "Open X",
    "https://linkedin.com/in/santhoshbalajis": "Open LinkedIn",
    "https://github.com/santhoshbalaji": "Open GitHub",
  };
  document.addEventListener("click", (event) => {
    const name = ACTIONS[event.target.closest?.("a[href]")?.href];
    if (name) send("event", { name });
  });

  // Page speed, sent once when the page is left or hidden. A page opened in a background tab has no useful timing.
  if (document.visibilityState !== "visible" || !window.PerformanceObserver) return;
  const speed = {};
  const watch = (type, each, options) => {
    try {
      new PerformanceObserver((list) => list.getEntries().forEach(each)).observe({ type, buffered: true, ...options });
    } catch { /* this browser doesn't measure it */ }
  };
  watch("paint", (e) => { if (e.name === "first-contentful-paint") speed.fcp = Math.round(e.startTime); });
  watch("largest-contentful-paint", (e) => { speed.lcp = Math.round(e.startTime); });
  watch("event", (e) => { if (e.interactionId) speed.inp = Math.max(speed.inp ?? 0, Math.round(e.duration)); }, { durationThreshold: 40 });
  // Layout shift counts the worst burst: shifts less than 1 s apart, 5 s at most.
  let burst = 0, first = 0, last = 0;
  watch("layout-shift", (e) => {
    if (e.hadRecentInput) return;
    if (!burst || e.startTime - last > 1000 || e.startTime - first > 5000) { burst = 0; first = e.startTime; }
    last = e.startTime;
    burst += e.value;
    speed.cls = Math.max(speed.cls ?? 0, Math.round(burst * 1e4) / 1e4);
  });
  const sendSpeed = () => {
    if (document.visibilityState !== "hidden") return;
    document.removeEventListener("visibilitychange", sendSpeed);
    if (speed.fcp === undefined) return;
    const ttfb = performance.getEntriesByType("navigation")[0]?.responseStart;
    send("performance", { ...speed, cls: speed.cls ?? 0, ttfb: ttfb && Math.round(ttfb) });
  };
  document.addEventListener("visibilitychange", sendSpeed);
})();
