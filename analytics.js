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

  fetch("https://stats.nammatn.in/api/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "event",
      payload: {
        website: "3844b12d-5282-4a8a-9987-3c5b1ebdf7ab",
        hostname: "santhoshbalaji.cloud",
        url: new URL(canonical).pathname,
        referrer,
        language: navigator.language,
        screen: `${screen.width}x${screen.height}`,
        tag: seenBefore(),
      },
    }),
    credentials: "omit",
    referrerPolicy: "no-referrer",
    keepalive: true,
  }).catch(() => {}); // the page works the same without the counter
})();
