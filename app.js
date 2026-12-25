{
const $ = s => document.querySelector(s), main = $("#main"), KEY = "ecpr-course-1";
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const still = matchMedia("(prefers-reduced-motion: reduce)");
let S = {cases: {}, draft: {}, ai: true, clock: true}, sample = null, busy = false, V = null, raf = 0, tick = 0;

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const prog = id => S.cases[id] ||= {i: 0, r: {}, done: false};
const rec = (id, i) => prog(id).r[i] ||= {tries: [], met: [], first: [], harm: [], own: [], shown: false, note: ""};
const title = c => c.exam ? "Final case" : "Module " + c.id.toUpperCase(), tag = c => c.tag || c.id.toUpperCase();
const crits = s => s.c.map((c, i) => c.crit ? i : -1).filter(i => i >= 0);

/* ---------- monitor and circuit ---------- */
function vitals(c, i) {
  let v = {...c.v};
  for (let k = 0; k <= i; k++) {
    const s = c.stages[k]; Object.assign(v, s.v);
    if (k < i) Object.assign(v, s.v2);
  }
  const r = prog(c.id).r[i], s = c.stages[i];
  if (r?.late && !r.shown) Object.assign(v, s.late.v);
  if (r?.shown) Object.assign(v, s.v2);
  else if (r?.live?.length) Object.assign(v, s.h[r.live[0]].v);
  else if (c.id !== "c" || i < 3) v.lvd = Math.min(v.lvd || 1, 1);   // do not give away the echo
  return v;
}
function circuit(v) {
  const lv = v.lvd || 1, mix = v.mix, stop = mix == null ? 0 : Math.round(mix * 100);
  const sp = (4.6 / Math.max(v.flow, .8)).toFixed(2);
  const tube = (d, col, dash, cls = "") => `<g class="${cls}"><path d="${d}" fill="none" stroke="#0b0c0d" stroke-width="15" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="10" stroke-linejoin="round"/><path class="run" d="${d}" fill="none" stroke="${dash}" stroke-width="3"/></g>`;
  return `<svg viewBox="0 0 600 262" style="--sp:${sp}s" role="img" aria-label="Patient on femoral VA ECMO. The drainage line runs from the groin to the pump and oxygenator, and the return line runs back to the femoral artery${v.vav ? ", with a second return line to the neck" : ""}${v.shake ? ". The drainage line is shaking" : ""}.">
<defs><linearGradient id="ao" x1="185" x2="400" y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="${Math.max(0, stop - 8)}%" stop-color="${mix == null ? "#e4313f" : "#5a6fc4"}"/><stop offset="${stop}%" stop-color="#e4313f"/></linearGradient></defs>
<g fill="#474d54"><circle cx="58" cy="92" r="28"/><rect x="82" y="80" width="30" height="24"/><rect x="100" y="48" width="236" height="88" rx="30"/><rect x="306" y="52" width="270" height="36" rx="17"/><rect x="306" y="96" width="270" height="36" rx="17"/><rect x="118" y="22" width="190" height="21" rx="10"/><rect x="118" y="141" width="190" height="21" rx="10"/></g>
<g fill="#5d646c"><ellipse cx="172" cy="70" rx="46" ry="16"/><ellipse cx="172" cy="116" rx="46" ry="16"/></g>
<path d="M96 88 H150 Q172 86 186 82" fill="none" stroke="${mix == null ? "#e4313f" : mix > .2 ? "#5a6fc4" : "#e4313f"}" stroke-width="6"/>
<path d="M186 82 H400" fill="none" stroke="url(#ao)" stroke-width="9"/><path d="M182 106 H400" fill="none" stroke="#7a2036" stroke-width="10"/>
<ellipse cx="182" cy="100" rx="17" ry="15" fill="#8d2a40"/><ellipse cx="166" cy="96" rx="${17 * lv ** 2}" ry="${14 * lv ** 2}" fill="${lv > 1.2 ? "#d9485a" : "#b03a4c"}" stroke="#f3b9c0" stroke-width="2"/>
${tube("M190 106 H396 V212 H318", "#7a2036", "#d07a8d", v.shake ? "shake" : "")}
${tube("M214 212 H200 V246 H492 V72 H372", "#d92536", "#ffc2c6")}
${v.vav ? tube("M160 212 H92 V100 H140", "#d92536", "#ffc2c6") : ""}
<circle cx="300" cy="212" r="24" fill="#c9ced3"/><circle cx="300" cy="212" r="15" fill="#7a2036"/><path d="M300 200v24M288 212h24" stroke="#e8c5cc" stroke-width="3"/>
<path d="M276 212 H236" stroke="#7a2036" stroke-width="10"/><rect x="160" y="190" width="78" height="44" rx="6" fill="#c9ced3"/><path d="M168 226 L230 198 V226Z" fill="#d92536"/><path d="M168 226 V198 H230Z" fill="#7a2036"/>
<text x="408" y="182">Drainage</text><text x="503" y="182">Return</text><text x="282" y="183">Pump</text><text x="150" y="183">Oxygenator</text>
${mix == null ? "" : `<text x="196" y="68" style="fill:#c9d3ff">${mix > .2 ? "Native blood" : "ECMO blood to the arch"}</text>${mix > .2 && mix < .7 ? `<text x="318" y="42" style="fill:#ffb3b8">ECMO blood</text>` : ""}`}
</svg>`;
}
function device(v) {
  V = v;
  const n = (cls, l, x, big) => `<div class="${cls} ${big || ""}"><small>${l}</small><b>${x}</b></div>`;
  const t = (l, x) => `<div><small>${l}</small><b>${x}</b></div>`;
  const neg = x => String(x).replace("-", "−");
  return `<section class="dev" aria-label="Bedside monitor and ECMO console"><div class="scr"><canvas id="wave" aria-hidden="true"></canvas><div class="vit">
${n("hr", "Heart rate", v.hr)}${n("art", `Art line, MAP ${v.map}`, `${v.sys}/${v.dia}`, "big")}${n("sp", `SpO2, ${v.probe}`, v.sat + "%")}${n("nir", "EtCO2", v.et)}</div></div>
${circuit(v)}<div class="con">${t("Flow L/min", v.flow.toFixed(1))}${t("RPM", v.rpm.toLocaleString("en-US"))}${t("Venous mmHg", neg(v.pv))}${t("Return mmHg", v.pr)}${t("Sweep L/min", v.sweep)}${t("Blender FiO2", v.fd + "%")}</div>${v.drug ? `<p class="drug">${v.drug}</p>` : ""}</section>`;
}
function wave() {
  cancelAnimationFrame(raf);
  const cv = $("#wave"); if (!cv) return;
  const x = cv.getContext("2d"), ecg = p => { const g = (c, w, a) => a * Math.exp(-(((p - c) / w) ** 2)); return g(.12, .025, .12) + g(.195, .012, -.12) + g(.225, .016, 1) + g(.258, .014, -.25) + g(.45, .045, .25); };
  const art = p => { const q = (p + .72) % 1; return q < .16 ? Math.sin(q / .16 * Math.PI / 2) : Math.exp(-(q - .16) * 2.6) * (1 + .13 * Math.exp(-(((q - .42) / .035) ** 2))) - .11 * (q - .16) / .84; };
  const draw = ms => {
    const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
    if (!w) { raf = requestAnimationFrame(draw); return; }
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
    const beat = 60 / V.hr, pps = 75, head = still.matches ? 0 : ms / 1000;
    const line = (col, f) => { x.beginPath(); x.strokeStyle = col; x.lineWidth = 2; x.lineJoin = "round"; for (let i = 0; i <= w; i += .5) { const p = (((head + i / pps) % beat) + beat) % beat / beat; x[i ? "lineTo" : "moveTo"](i, f(p)); } x.stroke(); };
    const lo = 20, hi = 130, y = m => h * .97 - (m - lo) / (hi - lo) * h * .52;
    line("#7ee08a", p => h * .3 - ecg(p) * h * .2);
    line("#ff7a80", p => y(V.dia + (V.sys - V.dia) * art(p)));
    x.fillStyle = "#b9c0c6"; x.font = "500 14px 'Barlow Semi Condensed',sans-serif";
    x.fillText("ECG", 10, 18); x.fillText("Art line", 10, h * .42);
    if (!still.matches) raf = requestAnimationFrame(draw);
  };
  raf = requestAnimationFrame(draw);
}

/* ---------- pages ---------- */
function tally(c) {
  let first = 0, second = 0, missed = [], total = 0, harm = 0;
  c.stages.forEach((s, i) => { const r = prog(c.id).r[i]; for (const k of crits(s)) { total++; if (r?.first.includes(k)) first++; else if (r?.met.includes(k) || r?.own.includes(k)) second++; else missed.push([s.t, s.c[k].label]); } harm += r?.harm.length || 0; });
  return {first, second, missed, total, harm};
}
function nav(id) {
  $("#nav").innerHTML = CASES.map(c => `<a href="#case-${c.id}" aria-label="${title(c)}"${c.id === id ? ' aria-current="page"' : ""}>${tag(c)}</a>`).join("");
}
function home() {
  nav();
  const next = CASES.find(c => !prog(c.id).done) || CASES[0], begun = Object.keys(prog(next.id).r).length;
  main.innerHTML = `<section class="hero band"><div><h1>The cannulas are in. Now keep the patient alive.</h1>
<p>Seven patients on femoral VA ECMO after ECPR. In each one, something goes wrong. Type your diagnosis, what you would check, and what you would do. The monitor responds.</p>
<a class="btn" href="#case-${next.id}">${begun ? "Continue" : "Start"} ${title(next).replace("Final", "the final")}</a></div>${device(CASES[0].v)}</section>
<section class="band"><h2>Choose a patient</h2><p style="margin-top:10px">You see only what the bedside team sees. The diagnosis appears once you finish the module. Leave the final case until last: it is timed, gives no hints, and can go wrong in any of these ways.</p><div style="margin-top:22px">
${CASES.map(c => { const p = prog(c.id), t = tally(c), n = Object.values(p.r).length; return `<a class="case" href="#case-${c.id}"><span class="let${c.exam ? " fin" : ""}">${tag(c)}</span><div><h3>${c.call}</h3><p>${p.done ? c.name : c.who.split(". ").slice(0, 2).join(". ") + "."}</p></div><span class="st">${p.done ? `Done: ${t.first + t.second} of ${t.total} critical points` : n ? `Stage ${p.i + 1} of ${c.stages.length}` : `${c.hour}<br>${c.stages.length} stages${c.exam ? ", timed, no hints" : ""}`}</span></a>`; }).join("")}</div></section>
<section class="band cpe"><h2>Every alarm: circuit, patient, echo</h2><p style="margin-top:10px">Use the same three-place check every time, and repeat it after each change. Fixing one problem can cause the next.</p><div class="g">
<div><h3>Circuit</h3><ul><li>Flow against RPM</li><li>Venous and return pressures</li><li>Lines from groin to pump and back</li><li>Oxygenator, sweep and blender</li><li>Distal perfusion cannula</li></ul></div>
<div><h3>Patient</h3><ul><li>MAP and pulse pressure</li><li>Right hand SpO2 and right radial gas</li><li>Bleeding, chest, abdomen</li><li>Both legs, with a Doppler</li><li>Pupils, wakefulness, lactate</li></ul></div>
<div><h3>Echo</h3><ul><li>Does the aortic valve open?</li><li>LV size, smoke, thrombus</li><li>Pericardium</li><li>Drainage cannula tip and IVC</li><li>Mitral and aortic regurgitation</li></ul></div></div></section>
<section class="band"><div class="two"><div><h2>How it works</h2><ul style="margin-top:14px"><li>Commit to an answer before you see any feedback.</li><li>In “check” stages you get results for what you asked for.</li><li>If you miss a critical point you get a hint and one more try.</li><li>Unsafe moves change the monitor.</li><li>Progress is saved in this browser only.</li></ul>${Object.keys(S.cases).some(k => Object.keys(S.cases[k].r).length) ? `<button class="plain mini" id="wipe" style="margin-top:12px">Clear all my progress</button>` : ""}</div>
<div><h2>Sources</h2><ul style="margin-top:14px">
<li><a href="https://elso.org/Portals/0/files/pdf/Extracorporeal_Cardiopulmonary_Resuscitation_in.1.pdf">ELSO guideline: ECPR in adults</a></li>
<li><a href="https://link.springer.com/article/10.1186/s13054-024-05082-z">ELSO guideline: neurological care on adult ECMO, 2024</a></li>
<li><a href="https://www.acep.org/criticalcare/newsroom/newsroom-articles/december-2025/immediate-post-ecpr-management-strategies-for-the-emergency-physician">ACEP Critical Care Section: post-ECPR management, 2025</a></li>
<li><a href="https://jtd.amegroups.org/article/view/27719/html">Cevasco et al: LV distension and venting on VA ECMO, 2019</a></li>
<li><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC12415751">Harlequin syndrome in VA ECMO and ECPELLA: review</a></li>
<li><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6668078">Bonicolini et al: limb ischemia on femoral VA ECMO, 2019</a></li>
<li><a href="https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12653765/">Dimberg et al: chest tube bleeding on ECMO, 2025</a></li>
<li><a href="https://emcrit.org/ibcc/ecmo/">Internet Book of Critical Care: ECMO</a></li></ul></div></div></section>`;
  let sure = 0;
  $("#wipe")?.addEventListener("click", e => { if (!sure++) { e.target.textContent = "Click again to clear everything"; return; } S.cases = {}; S.draft = {}; save(); home(); });
  wave();
}
const tri = (s, r) => s.cpe ? `<div class="tri">${[["C", "Circuit"], ["P", "Patient"], ["E", "Echo"]].map(([k, n]) => { const on = r.met.some(m => s.c[m].at === k); return `<span class="${on ? "on" : ""}">${n}: ${on ? "checked" : "not yet"}</span>`; }).join("")}</div>` : "";
const mine = r => r.tries.map((t, i) => `<div class="mine"><b>${i ? "You added" : "Your answer"}</b>${esc(t)}</div>`).join("");
const place = c => c.at ? {C: "Circuit. ", P: "Patient. ", E: "Echo. "}[c.at] : "";
const harms = (s, list) => list.map(h => `<div class="harm"><h3>${s.h[h].label}</h3><p>${s.h[h].msg}</p></div>`).join("");
function feedback(c, i) {
  const s = c.stages[i], r = rec(c.id, i), li = (k, cls, txt, btn = "") => `<li class="${cls}">${esc(s.c[k].label)}${txt}${btn}</li>`;
  const found = k => s.c[k].find ? `<span class="find">${place(s.c[k])}${s.c[k].find}</span>` : "";
  const note = r.note ? `<p><b>Claude’s comment:</b> ${esc(r.note)}</p>` : "";
  if (!r.shown) {
    const miss = crits(s).filter(k => !r.met.includes(k));
    return `<div class="fb">${mine(r)}${harms(s, r.live || [])}${tri(s, r)}${note}
${r.met.length ? `<h3>${s.cpe ? "Results for what you asked" : "What you have so far"}</h3><ul class="pts">${r.met.map(k => li(k, "ok", found(k))).join("")}</ul>` : ""}
<h3 style="margin-top:20px">${miss.length === 1 ? "One critical point is" : miss.length + " critical points are"} missing</h3><ul class="pts">${miss.map(k => `<li>${s.c[k].hint}</li>`).join("")}</ul></div>`;
  }
  const got = s.c.map((_, k) => k).filter(k => r.met.includes(k) || r.own.includes(k)), mc = crits(s).filter(k => !got.includes(k)), mx = s.c.map((_, k) => k).filter(k => !s.c[k].crit && !got.includes(k));
  return `<div class="fb">${mine(r)}${harms(s, r.live || [])}${tri(s, r)}${note}
${got.length ? `<h3>You covered</h3><ul class="pts">${got.map(k => li(k, "ok", (r.own.includes(k) ? "<span>Marked by you</span>" : "") + found(k))).join("")}</ul>` : ""}
${mc.length ? `<h3 style="margin-top:22px">Critical points you missed</h3><ul class="pts">${mc.map(k => li(k, "", found(k), r.tries.length ? `<button class="plain mini own" data-k="${k}" style="margin-top:6px">I did cover this</button>` : "")).join("")}</ul>` : ""}
${mx.length ? `<h3 style="margin-top:22px">Also worth saying</h3><ul class="pts">${mx.map(k => li(k, "opt", found(k))).join("")}</ul>` : ""}
<div class="ans"><h3>A strong answer</h3><p>${s.a}</p></div>${s.then ? `<p class="ev">${s.then}</p>` : ""}</div>`;
}
function play(c, focus) {
  nav(c.id);
  const p = prog(c.id); if (p.done) return debrief(c, focus);
  const i = p.i, s = c.stages[i], r = rec(c.id, i), last = i === c.stages.length - 1, dk = c.id + i;
  main.innerHTML = `<div class="play band">${device(vitals(c, i))}<section>
<div class="seg" role="img" aria-label="Stage ${i + 1} of ${c.stages.length}">${c.stages.map((_, k) => `<i class="${k < i ? "d" : k === i ? "n" : ""}"></i>`).join("")}</div>
<p class="meta">${title(c)}, stage ${i + 1} of ${c.stages.length}. ${s.kind}.</p><h1 id="h" tabindex="-1" style="font-size:clamp(30px,3.6vw,42px);outline:0">${i ? s.t : c.call}</h1>
${i ? "" : `<p class="ev"><b>${c.hour}.</b> ${c.who}</p>`}${c.exam && !r.go && !r.shown ? `<p class="ev">This case is timed and gives no hints. You answer each stage once. If you run over, he gets worse, but you can still answer. The clock pauses when you leave the page.</p><div class="row"><button id="begin">${i ? "Start the clock" : "Take over his care"}</button></div></section></div>` : `${c.exam && !r.shown ? `<div class="clock"><b id="clk" role="timer">${left(s, r)}</b><button type="button" class="plain mini" id="noclk">${S.clock ? "Turn the clock off" : "Turn the clock on"}</button></div>` : ""}<p class="ev">${s.ev}</p><div id="late" role="alert">${r.late && !r.shown ? lateBox(s) : ""}</div><p class="ask">${s.q}</p>
<div id="fb" aria-live="polite">${r.tries.length || r.shown ? feedback(c, i) : ""}</div>
${r.shown ? `<div class="row"><button id="next">${last ? "Finish and review" : "Continue"}</button></div>` : `<form id="f"><label for="answer">${r.tries.length ? "Add to or correct your answer" : "Your answer"}</label><textarea id="answer" spellcheck="true" autocomplete="off">${esc(S.draft[dk] || "")}</textarea><p class="msg" id="msg" role="alert"></p>
<div class="row act"><button id="go">${r.tries.length ? "Commit final answer" : "Commit answer"}</button>${r.tries.length ? `<button type="button" class="plain" id="show">Show me the answer</button>` : ""}</div></form>`}
<div id="how"></div>
${i ? `<div style="margin-top:28px"><details><summary>Patient background</summary><p>${c.who}</p></details>${c.stages.slice(0, i).map((q, k) => `<details><summary>Stage ${k + 1}: ${q.t}</summary><p>${q.ev}</p>${mine(rec(c.id, k))}<div class="ans"><h3>A strong answer</h3><p>${q.a}</p></div>${q.then ? `<p>${q.then}</p>` : ""}</details>`).join("")}</div>` : ""}
</section></div>`}`;
  wave(); how(c); clock(c, i);
  $("#begin")?.addEventListener("click", () => { r.go = true; save(); play(c, true); });
  $("#noclk")?.addEventListener("click", () => { S.clock = !S.clock; save(); $("#noclk").textContent = S.clock ? "Turn the clock off" : "Turn the clock on"; $("#clk").textContent = left(s, r); });
  const a = $("#answer");
  a?.addEventListener("input", () => { S.draft[dk] = a.value; save(); });
  a?.addEventListener("keydown", e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); $("#f").requestSubmit(); } });
  $("#f")?.addEventListener("submit", e => { e.preventDefault(); commit(c, i, a.value.trim(), dk); });
  $("#show")?.addEventListener("click", () => { if (busy) return; r.shown = true; r.live = []; save(); play(c); toFb(); });
  $("#next")?.addEventListener("click", () => { if (last) p.done = true; else { p.i++; if (c.exam) rec(c.id, p.i).go = true; } save(); play(c, true); });
  main.querySelectorAll(".own").forEach(b => b.addEventListener("click", () => { r.own.push(+b.dataset.k); save(); const y = scrollY; play(c); scrollTo(0, y); }));
  if (focus) { scrollTo(0, 0); $("#h").focus({preventScroll: true}); }
}
const lateBox = s => `<div class="harm"><h3>You have run out of time</h3><p>${s.late.msg} You can still answer.</p></div>`;
const left = (s, r) => { if (!S.clock) return "Clock off"; const n = s.limit - (r.el || 0); return n > 0 ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")} left` : "Over time"; };
function clock(c, i) {   // counts only while the case is open and on screen
  clearInterval(tick);
  const s = c.stages[i], r = rec(c.id, i);
  if (!c.exam || r.shown || !r.go) return;
  tick = setInterval(() => {
    const el = $("#clk"); if (!el) return clearInterval(tick);
    if (!S.clock || busy || document.hidden) return;
    r.el = (r.el || 0) + 1; el.textContent = left(s, r); el.classList.toggle("low", s.limit - r.el <= 30);
    if (r.el % 5 === 0) save();
    if (r.el >= s.limit && !r.late && s.late) { r.late = true; save(); $("#late").innerHTML = lateBox(s); $(".dev").outerHTML = device(vitals(c, i)); wave(); }
  }, 1000);
}
const toFb = () => $("#fb")?.scrollIntoView({behavior: still.matches ? "auto" : "smooth", block: "start"});
function how(c) {
  const el = $("#how"); if (!el) return;
  el.innerHTML = `<p class="meta" style="margin:16px 0 0;font-size:16px">${sample ? (S.ai ? "Claude marks your answers, using your Claude account." : "Answers are marked by matching key terms.") + ` <button class="plain mini" id="ai">${S.ai ? "Use key terms instead" : "Let Claude mark"}</button>` : "Answers are marked by matching key terms. If it misses something you said, you can credit yourself."}</p>`;
  $("#ai")?.addEventListener("click", () => { if (busy) return; S.ai = !S.ai; save(); how(c); });
}
async function commit(c, i, text, dk) {
  if (busy) return;
  const s = c.stages[i], r = rec(c.id, i);
  if (text.length < 12) { $("#msg").textContent = "Commit to a fuller answer first. A best guess is fine."; $("#answer").focus(); return; }
  busy = true; const go = $("#go"); go.disabled = true; go.textContent = "Marking your answer…"; $("#answer").readOnly = true;
  const all = [...r.tries, text].join("\n");
  let m = Mark.local(s, all, text);
  if (sample && S.ai) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 30000);
    try { m = await Mark.claude(sample, c, s, all, text, ac.signal); }
    catch (e) { if (e?.code === "not_granted") S.ai = false; }
    clearTimeout(t);
  }
  busy = false;
  r.tries.push(text); r.met = [...new Set([...r.met, ...m.met])].sort((a, b) => a - b);
  if (r.tries.length === 1) r.first = [...r.met];
  r.live = m.harm; r.harm = [...new Set([...r.harm, ...m.harm])]; r.note = m.note || "";
  r.shown = c.exam || r.tries.length >= 2 || crits(s).every(k => r.met.includes(k));
  delete S.draft[dk]; save();
  if (location.hash === "#case-" + c.id) { play(c); toFb(); }
}
function debrief(c, focus) {
  const t = tally(c), k = CASES.indexOf(c), n = CASES[k + 1], pc = x => (x / t.total * 100) + "%";
  main.innerHTML = `<section class="band"><div class="wrap"><p class="meta">${title(c)} complete</p><h1 id="h" tabindex="-1" style="outline:0">${c.name}</h1>
<div class="bar" role="img" aria-label="${t.first} reached first time, ${t.second} after a hint or marked by you, ${t.missed.length} missed"><i class="b1" style="width:${pc(t.first)}"></i><i class="b2" style="width:${pc(t.second)}"></i><i class="b3" style="width:${pc(t.missed.length)}"></i></div>
<div class="leg"><span><b>${t.first}</b> critical points ${c.exam ? "reached" : "first time"}</span><span><b>${t.second}</b> ${c.exam ? "marked by you" : "after a hint or self-marked"}</span><span><b>${t.missed.length}</b> missed</span><span><b>${t.harm}</b> unsafe ${t.harm === 1 ? "move" : "moves"}</span>${c.exam && S.clock ? `<span><b>${c.stages.filter((s, j) => { const q = prog(c.id).r[j]; return q && (q.el || 0) < s.limit; }).length} of ${c.stages.length}</b> stages answered in time</span>` : ""}</div>
<h2>Take these with you</h2><ul class="keys" style="margin:14px 0 30px">${c.keys.map(x => `<li>${x}</li>`).join("")}<li>Check the circuit, the patient and the echo every time. Fixing one problem can cause another.</li></ul>
${t.missed.length ? `<h2>Review what you missed</h2><ul class="pts" style="margin:14px 0 30px">${t.missed.map(([a, b]) => `<li>${esc(b)}<span>${a}</span></li>`).join("")}</ul>` : ""}
<div class="row">${n ? `<a class="btn" href="#case-${n.id}">Go to ${title(n).replace("Final", "the final")}</a>` : `<a class="btn" href="#home">Back to all modules</a>`}<button class="plain" id="again">Repeat this ${c.exam ? "case" : "module"}</button></div>
<div style="margin-top:32px">${c.stages.map((q, j) => `<details><summary>Stage ${j + 1}: ${q.t}</summary><p>${q.ev}</p><p><b>${q.q}</b></p>${mine(rec(c.id, j))}<div class="ans"><h3>A strong answer</h3><p>${q.a}</p></div></details>`).join("")}</div></div></section>`;
  $("#again").addEventListener("click", () => { delete S.cases[c.id]; for (const d in S.draft) if (d[0] === c.id) delete S.draft[d]; save(); play(c, true); });
  if (focus) { scrollTo(0, 0); $("#h").focus({preventScroll: true}); }
}
function route(focus) {
  if (busy) return;
  cancelAnimationFrame(raf); clearInterval(tick);
  const c = CASES.find(c => location.hash === "#case-" + c.id);
  if (c) play(c, focus); else { home(); if (focus) scrollTo(0, 0); }
}
function start(data) {
  try { const s = data?.cases ? data : JSON.parse(localStorage.getItem(KEY)); if (s?.cases) S = {...S, ...s, draft: s.draft || {}}; } catch {}
  route();
  addEventListener("hashchange", () => route(true));
  still.addEventListener("change", wave);
  window.claude?.use?.("sample").then(x => { sample = x; const c = CASES.find(c => location.hash === "#case-" + c.id); if (x && c) how(c); }).catch(() => {});
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => S);
if (hot?.ready) hot.ready(start); else start(hot?.data);
}
