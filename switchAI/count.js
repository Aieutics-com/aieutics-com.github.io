/* Counts visits, starts and finishes in GoatCounter. Only the name is sent, never an answer.
   Same method as src/lib/count.ts in the other diagnostics. GoatCounter's own script is not used on purpose. */
const Count = (() => {
  const ENDPOINT = "https://aieutics-diagnostics.goatcounter.com/count", TOOL = "ai-switch";
  const skip = () => location.protocol === "file:" || navigator.webdriver === true ||
    /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0)/.test(location.hostname);
  const send = q => {
    if (skip()) return;
    q.rnd = Math.random().toString(36).slice(2, 7);
    fetch(`${ENDPOINT}?${new URLSearchParams(q)}`, { mode: "no-cors", credentials: "omit", referrerPolicy: "no-referrer", keepalive: true }).catch(() => {});
  };
  let running = false;
  return {
    game(x) { send({ p: `${x}-${TOOL}-game`, e: "true" }); },
    visit() { send({ p: "/switchAI/" }); },
    start() { if (running) return; running = true; send({ p: `start-${TOOL}`, e: "true" }); },
    finish() { if (!running) return; running = false; send({ p: `finish-${TOOL}`, e: "true" }); }
  };
})();
