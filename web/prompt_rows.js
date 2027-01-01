// Prompt Rows T0xTools: families of 'code | text' rows in a cascade, each with run circles.
// Everything lives in the node's rows_state widget as JSON: { tag, families: [{ name, text, on: [codes] }] },
// so the saved workflow and the API both read it. Circles follow the code, not the line number.
import { app } from "../../scripts/app.js";

const CSS = `
.t0xt-pr { --acc: #e7e9ec; --on: #8fd694; --amber: #e5c07b; --blue: #7fb4ff; --dim: #5d646d; --muted: #a3a9b1; --line: #353a41;
  display: flex; flex-direction: column; gap: 12px; padding: 6px 4px 8px; color: #e7e9ec;
  font: 12px Inter, "Segoe UI", system-ui, sans-serif; box-sizing: border-box; }
.t0xt-pr * { box-sizing: border-box; }
.t0xt-pr-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.t0xt-pr-fills { display: flex; align-items: center; gap: 6px; padding: 3px 4px 3px 10px; border-radius: 8px; background: #1c1f23;
  border: 1px solid #3a3f46; color: var(--muted); font-size: 11.5px; }
.t0xt-pr-fills input { width: 96px; font: 600 12px "JetBrains Mono", Consolas, monospace; color: var(--amber); padding: 2px 8px;
  border-radius: 6px; background: #17191c; border: 1px solid var(--line); outline: none; }
.t0xt-pr-count { color: var(--muted); font-size: 11.5px; }
.t0xt-pr-fam { display: flex; flex-direction: column; gap: 6px; }
.t0xt-pr-head { display: flex; align-items: center; gap: 10px; }
.t0xt-pr-circle { flex: none; width: 20px; height: 20px; border-radius: 50%; border: 1.5px solid var(--dim); background: transparent;
  color: #16181b; padding: 0; font: 800 11px Inter, sans-serif; line-height: 1; display: flex; align-items: center; justify-content: center; cursor: pointer; }
.t0xt-pr-circle.on { background: var(--on); border-color: var(--on); }
.t0xt-pr-circle.part { background: transparent; border-color: #c9ced4; color: #c9ced4; }
.t0xt-pr-circle.small { width: 16px; height: 16px; font-size: 9px; }
.t0xt-pr-name { font: 600 14px Inter, sans-serif; color: #e7e9ec; background: transparent; border: 1px solid transparent; border-radius: 6px;
  padding: 1px 4px; outline: none; min-width: 60px; }
.t0xt-pr-name:focus { border-color: var(--line); background: #17191c; }
.t0xt-pr-fam.idle .t0xt-pr-name { color: var(--muted); }
.t0xt-pr-badge { font: 500 10.5px "JetBrains Mono", Consolas, monospace; padding: 1px 7px; border-radius: 999px; background: #2f343a; color: var(--muted); }
.t0xt-pr-badge.on { background: #2b2f35; color: var(--acc); }
.t0xt-pr-min { margin-left: auto; width: 24px; height: 24px; border: none; background: transparent; color: var(--muted); cursor: pointer; border-radius: 6px;
  display: flex; align-items: center; justify-content: center; padding: 0; }
.t0xt-pr-min:hover { background: #2b2f35; color: #e7e9ec; }
.t0xt-pr-del { border: none; background: transparent; color: var(--dim); cursor: pointer; font-size: 13px; padding: 2px 6px; border-radius: 6px; }
.t0xt-pr-del:hover { color: #e8a0a0; background: #2b2f35; }
.t0xt-pr-ask { display: flex; align-items: center; gap: 6px; font-weight: 600; }
.t0xt-pr-ask span { flex: 1; min-width: 0; display: flex; white-space: pre; }
.t0xt-pr-ask b { font-weight: 600; overflow: hidden; text-overflow: ellipsis; }
.t0xt-pr-ask button { flex: none; height: 24px; padding: 0 10px; border-radius: 6px; border: 1px solid #3a3f46; background: transparent; color: #e7e9ec;
  font: 600 12px Inter, sans-serif; cursor: pointer; }
.t0xt-pr-ask button:hover, .t0xt-pr-ask button:focus-visible { background: #2b2f35; border-color: #4a5058; outline: none; }
.t0xt-pr-ask .yes { color: #e8a0a0; }
.t0xt-pr-ask .yes:hover, .t0xt-pr-ask .yes:focus-visible { border-color: #e8a0a0; }
.t0xt-pr-box { background: #17191c; border: 1px solid var(--line); border-radius: 10px; padding: 6px 0;
  font: 12px/1.6 "JetBrains Mono", Consolas, monospace; }
.t0xt-pr-line { display: grid; grid-template-columns: 36px 24px minmax(0, 1fr); align-items: start; padding: 3px 12px 3px 0; }
.t0xt-pr-line.on { background: transparent; }
.t0xt-pr-n { color: var(--dim); text-align: right; padding-right: 8px; user-select: none; }
.t0xt-pr-g { display: flex; padding-top: 2px; }
.t0xt-pr-t { white-space: pre-wrap; word-break: break-word; cursor: text; color: #c9ced4; }
.t0xt-pr-t b { color: var(--blue); font-weight: 600; }
.t0xt-pr-t i { color: var(--dim); font-style: normal; }
.t0xt-pr-warn { color: var(--amber); font: 600 10px Inter, sans-serif; margin-left: 8px; }
.t0xt-pr-line.bad .t0xt-pr-t { color: #8b929b; }
.t0xt-pr-add { padding: 3px 12px 2px 60px; color: var(--dim); cursor: pointer; font: 12px "JetBrains Mono", Consolas, monospace; }
.t0xt-pr-add:hover { color: var(--acc); }
.t0xt-pr-edit { width: 100%; min-height: 80px; resize: vertical; background: #17191c; color: #e7e9ec; border: 1px solid var(--acc);
  border-radius: 10px; padding: 8px 12px; font: 12px/1.6 "JetBrains Mono", Consolas, monospace; outline: none; }
.t0xt-pr-newfam { border: 1px dashed #454b53; background: transparent; color: var(--muted); border-radius: 10px; padding: 8px;
  font: 600 12px Inter, sans-serif; cursor: pointer; }
.t0xt-pr-newfam:hover { color: var(--acc); border-color: var(--acc); }
.t0xt-pr-queue { display: flex; flex-direction: column; gap: 6px; padding-top: 10px; border-top: 1px solid var(--line); }
.t0xt-pr-qhead { display: flex; align-items: center; gap: 8px; }
.t0xt-pr-qhead span:first-child { font: 600 11px Inter, sans-serif; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); }
.t0xt-pr-pill { padding: 2px 9px; border-radius: 999px; background: var(--acc); color: #16181b; font: 700 11px Inter, sans-serif; }
.t0xt-pr-pill.none { background: #3a3f46; color: var(--muted); }
.t0xt-pr-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.t0xt-pr-chips span { font: 11.5px "JetBrains Mono", Consolas, monospace; padding: 3px 8px; border-radius: 6px; background: #2b2f35;
  border: 1px solid #3a3f46; color: #dfe3e7; }`;

const MIN_W = 420;
const TAG_LINE = /^\{\s*([A-Za-z0-9_]+)\s*\}$/;

function parseLines(text) {
    // every non-empty line, with what it is: a row, a tag line, or a line the node can't read
    const out = [];
    let next = 0;
    for (const raw of (text || "").replace(/\r\n/g, "\n").split("\n")) {
        const line = raw.trim(), end = next + raw.trimEnd().length; // where the line ends in the text box
        next += raw.length + 1;
        if (!line) continue;
        if (TAG_LINE.test(line)) continue;
        const bar = line.indexOf("|");
        if (bar < 0) { out.push({ bad: "no code |", text: line, end }); continue; }
        const code = line.slice(0, bar).trim(), body = line.slice(bar + 1).trim();
        if (!code || !body) { out.push({ bad: !code ? "no code" : "no text", text: line, end }); continue; }
        out.push({ code, body, end });
    }
    return out;
}

// Ticks are kept by code. When a ticked row's code is renamed, its tick moves to the new one: the code on the same line, or,
// when lines were added or removed in the same edit, the new row with the same text. A code that was already there is another row.
function moveTicks(before, after, on) {
    const rowsOf = (t) => t.replace(/\r\n/g, "\n").split("\n").map((l) => parseLines(l)[0] || {});
    const a = rowsOf(before), b = rowsOf(after), old = new Set(a.map((r) => r.code)), now = new Set(b.map((r) => r.code));
    return [...new Set(on.map((c) => {
        const i = a.findIndex((r) => r.code === c);
        if (now.has(c) || i < 0) return c;
        const row = a.length === b.length ? b[i] : b.find((r) => r.code && !old.has(r.code) && r.body === a[i].body);
        return row?.code && !old.has(row.code) ? row.code : c;
    }))];
}

function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
}

// The panel's own content height: from the top of the first child to the bottom of the last, plus the panel's padding.
// Never the panel's scroll height: Comfy stretches the panel to the node, so that would always ask for more than it has
// and the node would grow every frame.
function contentHeight(root) {
    const kids = root.children;
    if (!kids.length) return 40;
    const first = kids[0], last = kids[kids.length - 1];
    const cs = getComputedStyle(root);
    return Math.ceil(last.offsetTop + last.offsetHeight - first.offsetTop + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom));
}

function build(node) {
    const widget = node.widgets.find((w) => w.name === "rows_state");
    widget.hidden = true;
    widget.computeSize = () => [0, -4];
    const root = el("div", "t0xt-pr");
    // only the ticked rows go into the queued job, so hiding a family or editing an unticked row never makes the sampler run again
    widget.serializeValue = () => {
        const s = read();
        const families = s.families.map((f) => {
            const rows = parseLines(f.text).filter((r) => r.code && (f.on || []).includes(r.code));
            return { name: f.name || "", text: rows.map((r) => `${r.code} | ${r.body}`).join("\n"), on: rows.map((r) => r.code) };
        });
        return JSON.stringify({ tag: s.tag, families: families.filter((f) => f.on.length) });
    };
    // a click that ends an edit (the text box loses focus) must still land: the panel is redrawn after the click
    let pressing = false, redrawAfter = false;
    root.addEventListener("pointerdown", () => { pressing = true; }, true);
    window.addEventListener("pointerup", () => {
        if (!pressing) return;
        pressing = false;
        if (redrawAfter) setTimeout(() => { if (redrawAfter) { redrawAfter = false; render(); } }, 0);
    });

    const read = () => {
        try {
            const s = JSON.parse(widget.value || "{}");
            return { tag: s.tag || "pose", families: Array.isArray(s.families) ? s.families : [] };
        } catch { return { tag: "pose", families: [] }; }
    };
    const save = (s) => { widget.value = JSON.stringify(s); node.setDirtyCanvas(true, true); };
    // ComfyUI can show the panel far too narrow for a moment, before it has its real width (a new or copied node with Nodes 2.0
    // off). Text measured then takes thousands of pixels, so the last good height stands until the real width is there.
    let width = 0, good = 40;
    const ready = () => width > 0 && root.clientWidth === width && width > node.size[0] - 80;
    const height = () => (ready() ? (good = contentHeight(root)) : good);
    const fit = () => requestAnimationFrame(() => {
        if (root.offsetParent === null || !ready()) return;  // hidden (off screen, zoomed out) or not laid out yet: nothing to measure
        const h = node.computeSize()[1];
        if (h - node.size[1] > 2) node.setSize([Math.max(node.size[0], MIN_W), h]);  // grows when the content needs room, never shrinks: the height is the user's
        node.setDirtyCanvas(true, true);
    });
    new ResizeObserver(() => {
        if (root.clientWidth !== width) requestAnimationFrame(() => { width = root.clientWidth; if (width) fit(); });
    }).observe(root);
    let editing = null; // { fam, caret }
    let asking = null; // the family whose header asks whether to delete it
    let keepIt = null; // puts that header back, without a redraw, so the click that does it still lands
    root.addEventListener("pointerdown", (e) => { if (asking !== null && !e.target.closest?.(".t0xt-pr-ask")) keepIt?.(); }, true);

    const render = () => {
        const s = read();
        root.replaceChildren();

        // header: the node's tag, typed once
        const top = el("div", "t0xt-pr-top");
        const fills = el("label", "t0xt-pr-fills", "fills");
        const tag = Object.assign(el("input"), { value: "{" + s.tag + "}", title: "The {placeholder} these rows fill in a template" });
        // saved as you type, so a run started from the box uses what is in it; the panel redraws when you leave
        tag.oninput = () => { const t = read(); t.tag = tag.value.replace(/[{}\s]/g, "") || "pose"; save(t); };
        tag.onchange = () => { const t = read(); t.tag = tag.value.replace(/[{}\s]/g, "") || "pose"; save(t); render(); };
        fills.append(tag);
        const allRows = s.families.reduce((a, f) => a + parseLines(f.text).filter((r) => r.code).length, 0);
        top.append(fills, el("span", "t0xt-pr-count", `${s.families.length} families · ${allRows} rows`));
        root.append(top);

        // codes used more than once in the whole node
        const seen = {}, dup = new Set();
        s.families.forEach((f) => parseLines(f.text).forEach((r) => { if (r.code) { if (seen[r.code]) dup.add(r.code); seen[r.code] = 1; } }));

        const queue = [];
        s.families.forEach((f, fi) => {
            f.on = Array.isArray(f.on) ? f.on : [];
            const rows = parseLines(f.text);
            const codes = rows.filter((r) => r.code).map((r) => r.code);
            const k = codes.filter((c) => f.on.includes(c)).length;
            const state = k === 0 ? "none" : (k === codes.length ? "all" : "some");

            const fam = el("div", "t0xt-pr-fam" + (k ? "" : " idle"));
            const head = el("div", "t0xt-pr-head");
            const circle = el("button", "t0xt-pr-circle" + (state === "all" ? " on" : state === "some" ? " part" : ""), state === "all" ? "✓" : (state === "some" ? "–" : ""));
            circle.title = "Run the whole family";
            circle.onclick = () => { const t = read(); t.families[fi].on = state === "all" ? [] : codes.slice(); save(t); render(); };
            const name = Object.assign(el("input", "t0xt-pr-name"), { value: f.name || "", size: Math.max(6, (f.name || "").length + 1) });
            name.oninput = () => { const t = read(); t.families[fi].name = name.value.trim() || "Family"; save(t); };
            name.onchange = () => { const t = read(); t.families[fi].name = name.value.trim() || "Family"; save(t); render(); };
            const badge = el("span", "t0xt-pr-badge" + (k ? " on" : ""), `${k}/${codes.length}`);
            const del = el("button", "t0xt-pr-del", "✕");
            del.title = "Remove this family";
            del.onclick = () => {
                const t = read();
                if (parseLines(t.families[fi].text).length) asking = fi; // counted now: the rows may have been typed since the last redraw
                else { t.families.splice(fi, 1); save(t); }
                render();
            };
            // minimise: the family keeps its header (circle, name, count) and hides its box; its ticked rows still run
            const min = el("button", "t0xt-pr-min");
            min.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(${f.min ? -90 : 0}deg)"><path d="M6 9l6 6 6-6"/></svg>`;
            min.title = f.min ? "Show the rows" : "Hide the rows";
            min.onclick = () => { const t = read(); t.families[fi].min = !t.families[fi].min; if (editing?.fam === fi) editing = null; save(t); render(); };
            head.append(circle, name, badge, min, del);
            if (asking === fi) {
                const ask = el("div", "t0xt-pr-ask"), q = el("span", "", 'Delete "');
                q.append(el("b", "", f.name || "Family"), `" and its ${rows.length} ${rows.length === 1 ? "row" : "rows"}?`);
                const yes = el("button", "yes", "Delete"), no = el("button", "", "Keep");
                keepIt = () => { asking = keepIt = null; ask.replaceWith(head); };
                no.onclick = keepIt;
                yes.onclick = () => { asking = keepIt = null; const t = read(); t.families.splice(fi, 1); save(t); render(); };
                ask.onkeydown = (e) => { if (e.key === "Escape") { e.stopPropagation(); keepIt(); } };
                ask.append(q, yes, no);
                fam.append(ask);
                setTimeout(() => no.focus({ preventScroll: true }), 0);
            } else fam.append(head);

            if (f.min && !(editing && editing.fam === fi)) {
                rows.forEach((r) => { if (r.code && f.on.includes(r.code)) queue.push(r.code); });
            } else if (editing && editing.fam === fi) {
                // edit mode: the family's raw text
                const ta = Object.assign(el("textarea", "t0xt-pr-edit"), { value: f.text || "", spellcheck: false });
                ta.rows = Math.max(3, (f.text || "").split("\n").length + 1);
                const wasText = f.text || "", wasOn = [...f.on];  // as they were when the box opened
                const done = () => {
                    const t = read(); let text = ta.value;
                    const first = text.split("\n").find((l) => l.trim());
                    const m = first && first.trim().match(TAG_LINE);
                    if (m) { t.tag = m[1]; text = text.replace(first, "").replace(/^\n+/, ""); } // a pasted {tag} line becomes the node's tag
                    t.families[fi].text = text.replace(/\n{3,}/g, "\n\n").trimEnd();
                    const live = parseLines(t.families[fi].text).filter((r) => r.code).map((r) => r.code);
                    t.families[fi].on = moveTicks(wasText, ta.value, wasOn).filter((c) => live.includes(c));
                    editing = null; save(t);
                    if (pressing) redrawAfter = true; else render();
                };
                ta.oninput = () => { const t = read(); t.families[fi].text = ta.value; t.families[fi].on = moveTicks(wasText, ta.value, wasOn); save(t); };
                ta.onblur = done;
                ta.onkeydown = (e) => { if (e.key === "Escape") ta.blur(); };
                fam.append(ta);
                setTimeout(() => { const c = editing ? editing.caret : null; if (c != null) ta.setSelectionRange(c, c); ta.focus(); }, 0);
            } else {
                // view mode: one line per row, each with its circle
                const box = el("div", "t0xt-pr-box");
                rows.forEach((r, ri) => {
                    const on = r.code && f.on.includes(r.code);
                    const line = el("div", "t0xt-pr-line" + (on ? " on" : "") + (r.bad ? " bad" : ""));
                    line.append(el("span", "t0xt-pr-n", String(ri + 1)));
                    const g = el("span", "t0xt-pr-g");
                    if (r.code) {
                        const c = el("button", "t0xt-pr-circle small" + (on ? " on" : ""), on ? "✓" : "");
                        c.title = "Run " + r.code;
                        c.onclick = () => {
                            const t = read(); const list = t.families[fi].on || [];
                            t.families[fi].on = on ? list.filter((x) => x !== r.code) : list.concat(r.code);
                            save(t); render();
                        };
                        g.append(c);
                    }
                    line.append(g);
                    const txt = el("span", "t0xt-pr-t");
                    if (r.code) { txt.append(el("b", "", r.code), el("i", "", " | "), document.createTextNode(r.body)); }
                    else txt.append(document.createTextNode(r.text));
                    const warn = r.bad || (dup.has(r.code) ? "code used twice" : /[\\/:*?"<>]/.test(r.code || "") ? "code has a character file names can't use" : "");
                    if (warn) txt.append(el("span", "t0xt-pr-warn", "⚠ " + warn));
                    txt.onclick = () => { editing = { fam: fi, caret: r.end }; render(); }; // the cursor goes to the line you clicked
                    line.append(txt);
                    box.append(line);
                    if (on) queue.push(r.code);
                });
                const add = el("div", "t0xt-pr-add", "+ row");
                add.onclick = () => {
                    const t = read(); const text = (t.families[fi].text || "").trimEnd();
                    t.families[fi].text = (text ? text + "\n" : "") + " | ";
                    editing = { fam: fi, caret: t.families[fi].text.length - 3 };
                    save(t); render();
                };
                box.append(add);
                fam.append(box);
            }
            root.append(fam);
        });

        const newFam = el("button", "t0xt-pr-newfam", "+ family");
        newFam.onclick = () => {
            const t = read(); t.families.push({ name: "New family", text: "", on: [] });
            editing = { fam: t.families.length - 1, caret: 0 };
            save(t); render();
        };
        root.append(newFam);

        const q = el("div", "t0xt-pr-queue");
        const qh = el("div", "t0xt-pr-qhead");
        qh.append(el("span", "", "Queue"), el("span", "t0xt-pr-pill" + (queue.length ? "" : " none"), `${queue.length} prompts`));
        const chips = el("div", "t0xt-pr-chips");
        queue.forEach((c, i) => chips.append(el("span", "", String(i + 1).padStart(3, "0") + "_" + c)));
        q.append(qh, chips);
        root.append(q);

        redrawAfter = false;
        fit();
    };

    const panel = node.addDOMWidget("rows_panel", "t0xt_prompt_rows", root, { serialize: false, getMinHeight: height });
    panel.serialize = false;  // keeps the panel out of the saved workflow too
    node.t0xtRender = render;
    render();
}

app.registerExtension({
    name: "T0xTools.PromptRows",
    setup() {
        const style = document.createElement("style");
        style.textContent = CSS;
        document.head.append(style);
    },
    async beforeRegisterNodeDef(nodeType, nodeData) {
        if (nodeData.name !== "T0xTools_PromptRows") return;
        const created = nodeType.prototype.onNodeCreated;
        nodeType.prototype.onNodeCreated = function () {
            created?.apply(this, arguments);
            build(this);
        };
        const resized = nodeType.prototype.onResize;
        nodeType.prototype.onResize = function (size) {
            if (size[0] < MIN_W) size[0] = MIN_W;
            return resized?.apply(this, arguments);
        };
        const configured = nodeType.prototype.onConfigure;
        nodeType.prototype.onConfigure = function () {
            configured?.apply(this, arguments);
            this.t0xtRender?.();
        };
    },
});
