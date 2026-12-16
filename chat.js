// Chat assistant. Uses live AI where the page is allowed to ask Claude, otherwise built-in quick answers.
window.startChat = function (cfg) {
  const css = document.createElement("style");
  css.textContent = `
  .cb{position:fixed;right:calc(16px + env(safe-area-inset-right,0px));bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:20;border:0;border-radius:99px;padding:13px 18px;background:${cfg.color};color:#fff;font:700 .95rem system-ui,sans-serif;cursor:pointer;box-shadow:0 8px 24px #0004}
  .cp{position:fixed;z-index:21;right:calc(16px + env(safe-area-inset-right,0px));bottom:calc(84px + env(safe-area-inset-bottom,0px));width:min(370px,calc(100% - 32px));height:min(520px,calc(100% - 120px));display:flex;flex-direction:column;background:#fff;color:#14162b;border:1px solid #d5dbe6;border-radius:18px;overflow:hidden;box-shadow:0 18px 50px #0005;font:14px/1.5 system-ui,sans-serif}
  .cp header{position:static;display:flex;justify-content:space-between;align-items:center;gap:8px;padding:12px 16px;background:${cfg.color};color:#fff;border:0}
  .cp header small{display:block;opacity:.85}.cp header button{background:none;border:0;color:#fff;font-size:1.3rem;cursor:pointer}
  .cl{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:8px}
  .cm{max-width:85%;padding:8px 12px;border-radius:14px;background:#eef1f6;white-space:pre-wrap;overflow-wrap:anywhere;align-self:flex-start}
  .cm.me{align-self:flex-end;background:${cfg.color};color:#fff}
  .cs{display:flex;gap:6px;overflow-x:auto;padding:0 14px 8px;flex:none}.cs button{white-space:nowrap;border:1px solid #d5dbe6;background:#fff;color:#14162b;border-radius:99px;padding:5px 12px;cursor:pointer;font:inherit}
  .cp form{display:flex;gap:8px;padding:10px;border-top:1px solid #d5dbe6;background:#fff;border-radius:0;margin:0}
  .cp form input{flex:1;min-width:0;width:auto;font:16px system-ui,sans-serif;padding:10px 12px;border:1px solid #d5dbe6;border-radius:10px;background:#fff;color:#14162b}
  .cp form button{border:0;border-radius:10px;padding:0 16px;background:${cfg.color};color:#fff;font-weight:700;cursor:pointer}
  @media (min-width:761px){.cb.wide,.cp.wide{bottom:20px}}`;
  document.head.append(css);
  const make = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  const wide = cfg.wide ? " wide" : "";
  const open = make("button", "cb" + wide, "🤖 AI assistant"); open.type = "button";
  const panel = make("div", "cp" + wide); panel.hidden = true;
  panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", cfg.title);
  panel.innerHTML = '<header><div><b></b><small></small></div><button type="button" aria-label="Close chat">×</button></header><div class="cl" aria-live="polite"></div><div class="cs"></div><form><input aria-label="Your message" placeholder="Type a message" maxlength="400"><button>Send</button></form>';
  panel.querySelector("b").textContent = cfg.title;
  const status = panel.querySelector("small"), log = panel.querySelector(".cl"), form = panel.querySelector("form"), input = form.querySelector("input");
  const say = (text, me) => { const m = make("div", "cm" + (me ? " me" : ""), text); log.append(m); log.scrollTop = log.scrollHeight; return m; };
  let ai = null, busy = false; const turns = [];
  const label = () => status.textContent = ai ? "AI assistant · can make mistakes" : "Quick answers";
  label();
  if (window.claude && window.claude.use) window.claude.use("sample").then(s => { ai = s; label(); }).catch(() => {});
  async function send(q) {
    if (busy || !q.trim()) return;
    busy = true; say(q, true); const bubble = say("Thinking…");
    let answer = "";
    if (ai) {
      try {
        const opts = { modelTier: "quick", cache: false, onText: ({ text }) => { bubble.textContent = text; log.scrollTop = log.scrollHeight; } };
        if (cfg.tools) { const l = await ai.limits().catch(() => null); if (l && l.tools) opts.tools = cfg.tools; }
        const res = await ai([{ role: "user", content: cfg.rules() }, ...turns.slice(-8), { role: "user", content: q }], opts);
        answer = res.text;
      } catch (e) {
        if (["not_granted", "sampling_disabled", "not_declared", "capability_disabled"].includes(e.code)) { ai = null; label(); }
        else answer = "I couldn't answer just now. Please try again in a moment.";
      }
    }
    if (!answer) answer = cfg.fallback(q.toLowerCase());
    else turns.push({ role: "user", content: q }, { role: "assistant", content: answer });
    bubble.textContent = answer; log.scrollTop = log.scrollHeight; busy = false;
  }
  cfg.suggestions.forEach(t => { const b = make("button", "", t); b.type = "button"; b.onclick = () => send(t); panel.querySelector(".cs").append(b); });
  form.addEventListener("submit", e => { e.preventDefault(); e.stopPropagation(); if (busy) return; const q = input.value; input.value = ""; send(q); });
  open.onclick = () => { panel.hidden = false; open.hidden = true; if (!log.children.length) say(cfg.greeting); input.focus(); };
  panel.querySelector("header button").onclick = () => { panel.hidden = true; open.hidden = false; };
  document.body.append(open, panel);
};
