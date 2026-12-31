// Resolution Picker (T0xTools). Batch sits beside the Simple/Pro switch. Simple: a shape and a named size (the short side, 240p to 4K). Pro: Resolution,
// Ratio or Megapixels, rounded to 8/16/32/64. The panel works the size out and keeps everything, w and h included,
// in the res_state widget; the Python side reads w and h back. Typed sizes apply on Enter or click-away, never per keystroke.
import { app } from "../../scripts/app.js";

const CSS = `
.t0xt-rp { --acc: #e7e9ec; --muted: #a3a9b1; --line: #353a41; --field: #1c1f23; display: flex; flex-direction: column; gap: 12px; padding: 6px 4px 8px;
  color: #e7e9ec; font: 12px Inter, "Segoe UI", system-ui, sans-serif; box-sizing: border-box; }
.t0xt-rp * { box-sizing: border-box; }
.t0xt-rp button { cursor: pointer; }
.t0xt-rp-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.t0xt-rp-headline { display: grid; grid-template-columns: minmax(0, 1fr) 64px; gap: 12px; align-items: center; }
.t0xt-rp-headline > div:first-child { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.t0xt-rp-headline b { font: 600 var(--headsize, 22px) "JetBrains Mono", Consolas, monospace; color: #e7e9ec; white-space: nowrap; }
.t0xt-rp-headline small { font-size: 12px; color: var(--muted); overflow-wrap: anywhere; }
.t0xt-rp-thumb { width: 64px; height: 64px; display: flex; align-items: center; justify-content: center; background: #17191c; border: 1px solid var(--line); border-radius: 8px; }
.t0xt-rp-mode { display: flex; border: 1px solid #3a3f46; border-radius: 999px; overflow: hidden; background: var(--field); }
.t0xt-rp-mode button { height: 24px; padding: 0 11px; border: none; border-radius: 999px; background: transparent; color: var(--muted); font: 600 11.5px Inter, sans-serif; }
.t0xt-rp-mode button.on { background: var(--acc); color: #16181b; }
.t0xt-rp-h { font: 600 11px Inter, sans-serif; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); }
.t0xt-rp-sec { display: flex; flex-direction: column; gap: 8px; }
.t0xt-rp-shapes { display: grid; gap: 6px; grid-template-columns: repeat(var(--cols, 6), minmax(0, 1fr)); }
.t0xt-rp-shape { height: 34px; min-width: 0; overflow: hidden; border-radius: 8px; border: 1px solid var(--line); background: var(--field); padding: 0;
  font: 500 12.5px "JetBrains Mono", Consolas, monospace; color: var(--muted); white-space: nowrap; }
.t0xt-rp-shape.on { background: #1c1f23; border-color: var(--acc); color: #fff; }
.t0xt-rp-sizes { display: grid; gap: 6px; grid-template-columns: repeat(var(--cols, 6), minmax(0, 1fr)); }
.t0xt-rp-q { height: 42px; min-width: 0; overflow: hidden; border-radius: 8px; border: 1px solid var(--line); background: var(--field); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; padding: 0; }
.t0xt-rp-q b { font: 600 12px Inter, sans-serif; color: #e7e9ec; white-space: nowrap; }
.t0xt-rp-q small { font: 10px Inter, sans-serif; color: #7d848d; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.t0xt-rp-q.on { border-color: var(--acc); }
.t0xt-rp-q.on b { color: #fff; } .t0xt-rp-q.on small { color: #c9ced4; }
.t0xt-rp-frame { max-width: 100%; border-radius: 4px; border: 1.5px solid #c9ced4; background: transparent; }
.t0xt-rp-info { padding: 9px 12px; border-radius: 8px; background: var(--field); border: 1px solid var(--line); color: #c4c9cf; line-height: 1.5; }
.t0xt-rp-tabs { display: grid; grid-template-columns: repeat(var(--tabcols, 3), minmax(0, 1fr)); gap: 6px; }
.t0xt-rp-tabs button { height: 38px; border-radius: 9px; border: 1px solid var(--line); background: var(--field); color: #c4c9cf; font: 600 12px Inter, sans-serif; padding: 0 10px; white-space: nowrap; }
.t0xt-rp-tabs button.on { background: var(--acc); border-color: var(--acc); color: #16181b; }
.t0xt-rp-panel { display: flex; flex-direction: column; gap: 12px; padding: 14px; background: #17191c; border: 1px solid var(--line); border-radius: 10px; }
.t0xt-rp input { min-width: 0; width: 100%; height: 34px; background: var(--field); border: 1px solid var(--line); border-radius: 7px; color: var(--acc); text-align: center;
  font: 600 14px "JetBrains Mono", Consolas, monospace; outline: none; }
.t0xt-rp input:focus { border-color: var(--acc); }
.t0xt-rp-swap { height: 34px; border-radius: 7px; border: 1px solid var(--line); background: var(--field); color: var(--muted); font-size: 15px; padding: 0; }
.t0xt-rp-swap:hover { color: #e7e9ec; }
.t0xt-rp-ratio { display: grid; grid-template-columns: auto minmax(0, 1fr) 34px minmax(0, 1fr); gap: 8px; align-items: center; }
.t0xt-rp-wh { display: grid; grid-template-columns: minmax(0, 1fr) 34px minmax(0, 1fr); gap: 8px; align-items: end; }
.t0xt-rp-wh label { display: flex; flex-direction: column; gap: 5px; align-items: center; }
.t0xt-rp-chips { display: grid; gap: 6px; grid-template-columns: repeat(var(--cols, 6), minmax(0, 1fr)); }
.t0xt-rp-chip { height: 34px; min-width: 0; overflow: hidden; border-radius: 7px; border: 1px solid var(--line); background: var(--field); color: #e7e9ec; font: 500 12px "JetBrains Mono", Consolas, monospace; padding: 0; }
.t0xt-rp-chip.on { border-color: var(--acc); color: #fff; }
.t0xt-rp-snap { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.t0xt-rp-snap > div { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.t0xt-rp-snap .t0xt-rp-chip { height: 26px; min-width: 34px; font-size: 11.5px; }
.t0xt-rp-read { font: 500 12px "JetBrains Mono", Consolas, monospace; color: var(--muted); }
.t0xt-rp-read em { color: var(--acc); font-style: normal; }
.t0xt-rp-preview { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 6px 0 2px; }
.t0xt-rp-preview span { font: 600 14px "JetBrains Mono", Consolas, monospace; color: var(--acc); }
.t0xt-rp-batch { display: flex; align-items: center; border: 1px solid #3a3f46; border-radius: 999px; background: var(--field); height: 26px; overflow: hidden; }
.t0xt-rp-batch span { padding: 0 4px 0 11px; font: 600 11.5px Inter, sans-serif; color: var(--muted); }
.t0xt-rp-batch button { width: 24px; height: 24px; border: none; background: transparent; color: var(--muted); font: 600 14px Inter, sans-serif; padding: 0; }
.t0xt-rp-batch button:hover { color: #e7e9ec; }
.t0xt-rp .t0xt-rp-batch input { width: 30px; height: 24px; border: none; background: transparent; font-size: 12.5px; padding: 0; }
.t0xt-rp-batch.many { border-color: var(--acc); }
.t0xt-rp-batch.many span { color: #e7e9ec; }`;

// narrowest the node may be: the Simple/Pro pill beside the size, and three chips per row
const MIN_W = 270;
const MAX = 16384;
// 12 shapes and 6 sizes, so rows of 6, 3 or 2 always come out even
const RATIOS = ["1:1", "4:5", "3:4", "2:3", "9:16", "9:21", "2:1", "5:4", "4:3", "3:2", "16:9", "21:9"];
const TABS = [["res", "Resolution"], ["ratio", "Ratio"], ["mp", "Megapixels"]];
const SIZES = [["240p", 240, "tiny"], ["360p", 360, "small"], ["720p", 720, "HD"], ["1080p", 1080, "Full HD"], ["2K", 1440, "QHD"], ["4K", 2160, "UHD"]];
const DEFAULTS = { batch: 1, pro: false, kept: false, tab: "res", r: "9:16", q: "1080p", W: 1024, H: 1024, cw: "4", ch: "3", long: 1536, mp: 2, mpCustom: null, mpSize: null, snap: 16 };

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const num = (s, d) => { const v = parseFloat(String(s).replace(",", ".")); return isFinite(v) && v > 0 ? v : d; };
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const pair = (r) => r.split(":").map(Number);

// width and height for a state; Simple always rounds with the node's snap too
function sizeOf(st) {
    const sn = st.snap || 16, rs = (v) => Math.max(sn, 16, Math.round(v / sn) * sn);  // 16 is the smallest side the node takes
    let w, h;
    if (!st.pro && !st.kept) {
        const [a, b] = pair(st.r), s = (SIZES.find((x) => x[0] === st.q) || SIZES[3])[1];
        [w, h] = a >= b ? [rs(s * a / b), rs(s)] : [rs(s), rs(s * b / a)];
    } else if (st.tab === "res") { w = rs(st.W); h = rs(st.H); }
    else if (st.tab === "ratio") {
        const a = num(st.cw, 1), b = num(st.ch, 1);
        [w, h] = a >= b ? [rs(st.long), rs(st.long * b / a)] : [rs(st.long * a / b), rs(st.long)];
    } else if (st.mpSize) {
        [w, h] = st.mpSize.map(rs);
    } else {
        const [a, b] = st.mpCustom || pair(st.r), s = Math.sqrt(st.mp * 1048576 / (a * b));
        w = rs(a * s); h = rs(b * s);
    }
    if (!isFinite(w) || w < 16) w = 1024;
    if (!isFinite(h) || h < 16) h = 1024;
    return [Math.min(w, MAX), Math.min(h, MAX)];  // the node clamps to the same limit, so what you see is what you get
}
const ratioText = (w, h) => { const g = gcd(w, h), a = w / g, b = h / g; return a <= 32 && b <= 32 ? `${a}:${b}` : (w >= h ? `${(w / h).toFixed(2)}:1` : `1:${(h / w).toFixed(2)}`); };

// what a Pro tab opens with: the size you already have, in that tab's own terms, so looking at a tab changes nothing.
// The ratio typed before or a usual shape is shown when it gives exactly this size, otherwise the size's own ratio.
function openTab(st, tab, w, h) {
    if (tab === "res") return { tab, W: w, H: h };
    const long = Math.max(w, h), g = gcd(w, h);
    const gives = (cw, ch) => { const [a, b] = sizeOf({ ...st, pro: true, tab: "ratio", cw, ch, long }); return a === w && b === h; };
    const shape = [st.r, ...RATIOS].find((r) => gives(...pair(r)));
    if (tab === "ratio") {
        const [cw, ch] = gives(st.cw, st.ch) ? [st.cw, st.ch] : shape ? shape.split(":") : [String(w / g), String(h / g)];
        return { tab, cw, ch, long };
    }
    return { tab, mpSize: [w, h], mp: Math.round(w * h / 1048576 * 100) / 100, ...(shape ? { r: shape, mpCustom: null } : { mpCustom: [w / g, h / g] }) };
}

// back to Simple: the shape and size that give exactly what you have, the ones you left Simple with first; without a match the size is custom
function toSimple(st, w, h) {
    for (const [r, q] of [[st.simpleR || st.r, st.q], ...RATIOS.flatMap((r) => SIZES.map(([q]) => [r, q]))]) {
        const [a, b] = sizeOf({ ...st, pro: false, kept: false, r, q });
        if (a === w && b === h) return { pro: false, kept: false, r, q };
    }
    return { pro: false, kept: true };
}

function contentHeight(root) {
    const kids = root.children;
    if (!kids.length) return 40;
    const first = kids[0], last = kids[kids.length - 1], cs = getComputedStyle(root);
    return Math.ceil(last.offsetTop + last.offsetHeight - first.offsetTop + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom));
}

// counts mouse presses, so a node can tell one drag of its corner from the next
let presses = 0;
window.addEventListener("pointerdown", () => { presses++; }, true);

function build(node) {
    const widget = node.widgets.find((w) => w.name === "res_state");
    widget.hidden = true;
    widget.computeSize = () => [0, -4];
    const root = el("div", "t0xt-rp");

    const read = () => { try { return { ...DEFAULTS, ...JSON.parse(widget.value || "{}") }; } catch { return { ...DEFAULTS }; } };
    const save = (st) => { const [w, h] = sizeOf(st); widget.value = JSON.stringify({ ...st, w, h }); node.setDirtyCanvas(true, true); };
    // only the size and batch go into the queued job, so switching tabs or modes at the same size never makes the sampler run again
    widget.serializeValue = () => { const st = read(), [w, h] = sizeOf(st); return JSON.stringify({ w, h, batch: st.batch }); };
    const change = (patch) => { const st = { ...read(), ...patch }; save(st); render(true); };
    // Simple and each Pro menu have their own height: what the content needs, or the height you dragged the node to in that mode.
    // lastH is the height the node had, startH the one a drag began with.
    let heights = {}, lastH = node.size[1], startH = lastH, press = 0, own = false;
    const mode = () => { const st = read(); return st.pro ? st.tab : "simple"; };
    const fit = (back) => requestAnimationFrame(() => {
        if (root.offsetParent === null || !contentHeight(root)) return;  // hidden (off screen, zoomed out): nothing to measure
        const h = node.computeSize()[1], w = Math.max(node.size[0], MIN_W);
        const want = Math.max(h, back ? heights[mode()] || 0 : node.size[1]);  // only a click in the panel gives room back, never a drag
        if (Math.abs(want - node.size[1]) > 2 || w !== node.size[0]) { own = true; try { node.setSize([w, want]); } finally { own = false; } }
        node.setDirtyCanvas(true, true);
    });

    // a field you can type in freely; Enter or click-away applies it, Escape restores it
    const field = (value, apply, label) => {
        const f = Object.assign(el("input"), { type: "text", value: String(value), spellcheck: false });
        f.setAttribute("aria-label", label);
        f.setAttribute("inputmode", "decimal");
        let cancelled = false;
        f.onkeydown = (e) => { if (e.key === "Enter") f.blur(); if (e.key === "Escape") { cancelled = true; f.value = String(value); f.blur(); } };
        f.onblur = () => { if (cancelled) { cancelled = false; return; } if (f.value.trim() !== String(value)) apply(f.value.trim()); };
        f.onfocus = () => f.select();
        return f;
    };

    const shapeGrid = (st, onPick, highlightOff) => {
        const g = el("div", "t0xt-rp-shapes");
        for (const r of RATIOS) {
            const btn = el("button", "t0xt-rp-shape" + (r === st.r && !highlightOff ? " on" : ""), r);
            btn.onclick = () => onPick(r);
            g.append(btn);
        }
        return g;
    };

    let labelW = 0;
    const tabLabelW = () => {
        if (!labelW) {
            const cx = document.createElement("canvas").getContext("2d");
            cx.font = "600 12px Inter, sans-serif";
            labelW = Math.ceil(Math.max(...TABS.map(([, t]) => cx.measureText(t).width)));
        }
        return labelW;
    };
    const columns = () => {
        if (!root.clientWidth) return;  // not on the canvas yet: keep the last count (6 at first)
        const inner = root.clientWidth - 8, need = (n) => n * 74 + (n - 1) * 6;
        root.style.setProperty("--cols", inner >= need(6) ? 6 : inner >= need(3) ? 3 : 2);
        root.style.setProperty("--tabcols", inner >= 3 * (tabLabelW() + 22) + 12 ? 3 : 1);  // label + 2x10 padding + border
        root.style.setProperty("--headsize", inner < 300 ? "17px" : inner < 410 ? "19px" : "22px");
    };

    const render = (back) => {
        const st = read(), [w, h] = sizeOf(st), mp = w * h / 1048576;
        root.replaceChildren();
        columns();

        const top = el("div", "t0xt-rp-top");
        const mode = el("div", "t0xt-rp-mode");
        for (const [v, label] of [[false, "Simple"], [true, "Pro"]]) {
            const b = el("button", st.pro === v ? "on" : "", label);
            b.onclick = () => { if (st.pro !== v) change(v ? { pro: true, tab: "res", W: w, H: h, mpSize: null, simpleR: st.r } : toSimple(st, w, h)); };  // Pro opens on the size you have
            mode.append(b);
        }
        // Batch: how many pictures one run makes, in both modes
        const bt = el("div", "t0xt-rp-batch" + (st.batch > 1 ? " many" : "")); bt.title = "How many pictures one run makes";
        const minus = el("button", "", "−"), plus = el("button", "", "+");
        minus.onclick = () => change({ batch: Math.max(1, st.batch - 1) });
        plus.onclick = () => change({ batch: Math.min(64, st.batch + 1) });
        bt.append(el("span", "", "Batch"), minus, field(st.batch, (v) => change({ batch: Math.max(1, Math.min(64, Math.round(num(v, st.batch)))) }), "Batch"), plus);
        top.append(mode, bt);
        root.append(top);

        if (!st.pro) {
            const head = el("div", "t0xt-rp-headline"), txt = el("div"), thumb = el("div", "t0xt-rp-thumb"), fr = el("div", "t0xt-rp-frame"), sc = 46 / Math.max(w, h);
            txt.append(el("b", "", `${w} × ${h}`), el("small", "", `${mp.toFixed(1)} MP · ${ratioText(w, h)} · ${st.kept ? "custom" : st.q}${st.batch > 1 ? ` · ${st.batch} pictures` : ""}`));
            fr.style.width = Math.max(6, Math.round(w * sc)) + "px"; fr.style.height = Math.max(6, Math.round(h * sc)) + "px";
            thumb.append(fr);
            head.append(txt, thumb);
            root.append(head);
            if (st.kept) root.append(el("div", "t0xt-rp-info", `Keeping your custom size from Pro (${w} × ${h}). Pick a shape and a size to replace it, or switch to Pro to edit it.`));
            const sh = el("div", "t0xt-rp-sec"); sh.append(el("div", "t0xt-rp-h", "Shape"), shapeGrid(st, (r) => change({ r, kept: false }), st.kept));
            const sz = el("div", "t0xt-rp-sec"), grid = el("div", "t0xt-rp-sizes");
            for (const [label, , hint] of SIZES) {
                const b = el("button", "t0xt-rp-q" + (label === st.q && !st.kept ? " on" : ""));
                b.append(el("b", "", label), el("small", "", hint));
                b.onclick = () => change({ q: label, kept: false });
                grid.append(b);
            }
            sz.append(el("div", "t0xt-rp-h", "Size"), grid);
            root.append(sh, sz);
        } else {
            const tabs = el("div", "t0xt-rp-tabs");
            for (const [v, label] of TABS) {
                const b = el("button", st.tab === v ? "on" : "", label);
                b.onclick = () => { if (st.tab !== v) change(openTab(st, v, w, h)); };
                tabs.append(b);
            }
            root.append(tabs);
            const panel = el("div", "t0xt-rp-panel");

            if (st.tab === "ratio") {
                const row = el("div", "t0xt-rp-ratio");
                const swapR = el("button", "t0xt-rp-swap", "⇄"); swapR.title = "Swap the ratio";
                swapR.onclick = () => change({ cw: st.ch, ch: st.cw });
                row.append(el("span", "t0xt-rp-h", "Ratio"), field(st.cw, (v) => change({ cw: String(num(v, 1)) }), "Ratio width"), swapR,
                    field(st.ch, (v) => change({ ch: String(num(v, 1)) }), "Ratio height"));
                const longs = el("div", "t0xt-rp-sec"), chips = el("div", "t0xt-rp-chips");
                                for (const v of [512, 768, 1024, 1280, 1536, 2048]) {
                    const c = el("button", "t0xt-rp-chip" + (v === st.long ? " on" : ""), String(v));
                    c.onclick = () => change({ long: v });
                    chips.append(c);
                }
                const lab = el("span", "", "Long side"); lab.style.color = "#7d848d"; lab.style.fontSize = "11px";
                longs.append(lab, chips);
                panel.append(row, longs);
            } else if (st.tab === "mp") {
                const chips = el("div", "t0xt-rp-chips");
                                for (const v of [0.5, 1, 1.5, 2, 3, 4]) {
                    const c = el("button", "t0xt-rp-chip" + (v === st.mp ? " on" : ""), String(v));
                    c.onclick = () => change({ mp: v, mpSize: null });
                    chips.append(c);
                }
                const mpBox = field(Math.round(st.mp * 100) / 100, (v) => change({ mp: num(v, st.mp), mpSize: null }), "Megapixels");
                mpBox.style.gridColumn = "1 / -1";
                chips.append(mpBox);
                panel.append(shapeGrid(st, (r) => change({ r, mpCustom: null, mpSize: null }), !!st.mpCustom), chips);
            }

            // the swap button: Resolution swaps the numbers; Ratio and Megapixels flip the shape
            const typed = (W2, H2) => {
                if (st.tab === "res") return change({ W: W2, H: H2 });
                if (st.tab === "ratio") return change({ cw: st.ch, ch: st.cw });
                const [a, b] = st.mpCustom || pair(st.r), flipped = `${b}:${a}`;
                change(RATIOS.includes(flipped) ? { r: flipped, mpCustom: null, mpSize: st.mpSize && [st.mpSize[1], st.mpSize[0]] }
                    : { mpCustom: [b, a], mpSize: st.mpSize && [st.mpSize[1], st.mpSize[0]] });
            };
            const wh = el("div", "t0xt-rp-wh");
            const lw = el("label"), lh = el("label");
            // Megapixels and Ratio keep their shape: the other side follows; Resolution takes both numbers
            const keepShape = st.tab !== "res";
            const [ka, kb] = st.tab === "ratio" ? [num(st.cw, 1), num(st.ch, 1)] : (st.mpCustom || pair(st.r));
            const apply = (W2, H2) => st.tab === "ratio" ? change({ long: Math.max(W2, H2) })
                : change({ mpSize: [W2, H2], mp: Math.round(W2 * H2 / 1048576 * 100) / 100 });
            const fw = field(w, (v) => { const n = num(v, 0); if (n < 16) return render(); if (!keepShape) return typed(n, h); apply(n, n * kb / ka); }, "Width");
            const fh = field(h, (v) => { const n = num(v, 0); if (n < 16) return render(); if (!keepShape) return typed(w, n); apply(n * ka / kb, n); }, "Height");
            if (keepShape) {
                // the other side updates as you type, keeping the chosen shape
                fw.oninput = () => { const n = num(fw.value, 0); if (n >= 16) fh.value = String(Math.round(n * kb / ka)); };
                fh.oninput = () => { const n = num(fh.value, 0); if (n >= 16) fw.value = String(Math.round(n * ka / kb)); };
            }
            lw.append(el("span", "t0xt-rp-h", "Width"), fw);
            lh.append(el("span", "t0xt-rp-h", "Height"), fh);
            const swap = el("button", "t0xt-rp-swap", "⇄"); swap.title = "Swap width and height";
            swap.onclick = () => typed(h, w);
            wh.append(lw, swap, lh);
            panel.append(wh);


            const snap = el("div", "t0xt-rp-snap"), sl = el("div");
            const rt = el("span", "", "Round to"); rt.style.color = "#7d848d"; rt.style.fontSize = "11px";
            sl.append(rt);
            for (const v of [8, 16, 32, 64]) {
                const c = el("button", "t0xt-rp-chip" + (v === (st.snap || 16) ? " on" : ""), String(v));
                c.title = { 8: "SD 1.5 / SDXL", 16: "Flux, Krea, Qwen, SD3 and most current models", 32: "stricter", 64: "SDXL training sizes" }[v];
                c.onclick = () => change({ snap: v });
                sl.append(c);
            }
            const rd = el("span", "t0xt-rp-read"); rd.append(el("em", "", ratioText(w, h)), document.createTextNode(` · ${mp.toFixed(2)} MP`));
            snap.append(sl, rd);
            panel.append(snap);

            const pv = el("div", "t0xt-rp-preview"), fr = el("div", "t0xt-rp-frame"), bs = 170 / Math.max(w, h);
            fr.style.width = Math.max(10, Math.round(w * bs)) + "px"; fr.style.height = Math.max(10, Math.round(h * bs)) + "px";
            pv.append(fr, el("span", "", `${w} × ${h}`));
            panel.append(pv);
            root.append(panel);
        }
        fit(back === true);
    };

    const resized = node.onResize;
    node.onResize = function (size) {
        if (size[0] < MIN_W) size[0] = MIN_W;
        if (!own) {
            if (press !== presses) { press = presses; startH = lastH; }
            // another height than before the drag: you chose it. Dragging only the width reports the old height again
            if (Math.abs(size[1] - startH) > 2 && Math.abs(size[1] - lastH) > 2) {
                if (size[1] > node.computeSize()[1] + 2) heights[mode()] = Math.round(size[1]);
                else if (size[1] < lastH) heights[mode()] = 0;  // as short as it goes. Growing to just what is needed is ComfyUI's doing
            }
        }
        lastH = size[1];
        const r = resized?.apply(this, arguments);
        requestAnimationFrame(() => { const before = root.style.getPropertyValue("--cols"); columns(); if (root.style.getPropertyValue("--cols") !== before) render(); else fit(); });
        return r;
    };
    const panel = node.addDOMWidget("res_panel", "t0xt_res_panel", root, { serialize: false, getMinHeight: () => contentHeight(root) });
    panel.serialize = false;  // keeps the panel out of the saved workflow too
    // on load: store the size this version works out, so the panel and the node can never disagree
    node.t0xtRender = () => { save(read()); render(); };
    // the heights are saved with the workflow, unless the node's own size already says it all
    const serialized = node.onSerialize;
    node.onSerialize = function (o) {
        serialized?.apply(this, arguments);
        o.properties = { ...o.properties };
        delete o.properties.t0xt_heights;
        if (JSON.stringify(heights) !== JSON.stringify({ [mode()]: Math.round(node.size[1]) })) o.properties.t0xt_heights = { ...heights };
    };
    node.t0xtLoaded = () => { heights = { ...(node.properties?.t0xt_heights ?? { [mode()]: Math.round(node.size[1]) }) }; lastH = startH = node.size[1]; press = presses; };
    save(read());
    render();
    requestAnimationFrame(() => render(true));  // again once the panel has a width, for the right column count and height
}

app.registerExtension({
    name: "T0xTools.ResolutionPicker",
    setup() {
        const style = document.createElement("style");
        style.textContent = CSS;
        document.head.append(style);
    },
    async beforeRegisterNodeDef(nodeType, nodeData) {
        if (nodeData.name !== "T0xTools_ResolutionPicker") return;
        const created = nodeType.prototype.onNodeCreated;
        nodeType.prototype.onNodeCreated = function () {
            created?.apply(this, arguments);
            build(this);
        };
        const configured = nodeType.prototype.onConfigure;
        nodeType.prototype.onConfigure = function () {
            configured?.apply(this, arguments);
            this.t0xtLoaded?.();
            this.t0xtRender?.();
        };
    },
});
