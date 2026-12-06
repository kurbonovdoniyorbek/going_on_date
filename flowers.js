// =====================================================================
//  Particle flowers 🌹 — a 3D point-cloud bouquet that slowly sways and
//  dissolves from one flower into the next. No libraries, just <canvas>.
//
//  Usage: <div class="flower-stage"><canvas class="flower-canvas"></canvas>
//         <span class="flower-label"></span></div>
//  Every .flower-canvas on the page is started automatically.
// =====================================================================
(function () {
    "use strict";

    const TAU = Math.PI * 2;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isSmall = Math.min(window.innerWidth, window.innerHeight) < 500;
    const N = isSmall ? 5200 : 7000;          // particles per bouquet
    const HOLD = 3.0;                          // seconds each bouquet stays
    const MORPH = 1.8;                         // seconds the dissolve takes

    // ---------- tiny helpers ----------
    function rng(seed) {                       // seeded random → same bouquets every visit
        let s = seed >>> 0;
        return () => {
            s = (s + 0x6D2B79F5) >>> 0;
            let t = s;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }
    const lerp = (a, b, t) => a + (b - a) * t;
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const mix = (c1, c2, t) => [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
    const jitter = (c, rnd, amt) => { const k = 1 + (rnd() - 0.5) * amt; return [c[0] * k, c[1] * k, c[2] * k]; };
    const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    // a point = [x, y, z, r, g, b, size]
    const P = (x, y, z, c, s = 1) => [x, y, z, c[0], c[1], c[2], s];

    // ---------- flower heads (built in local space, facing +y) ----------
    function rose(m, R, rnd, pal) {
        const out = [], L = 7;
        for (let i = 0; i < m; i++) {
            const layer = Math.floor(Math.pow(rnd(), 0.7) * L);               // 0 = bud centre, 6 = outer petals
            const t = layer / L;
            const Rl = R * (0.12 + 0.88 * (layer + 1) / L);
            const pc = 3 + (layer >> 1);                                      // petals in this ring
            const u = rnd(), pIdx = Math.floor(rnd() * pc);
            const phi = (pIdx + u) * TAU / pc + layer * 1.1;
            const edge = Math.sin(Math.PI * u);                               // 0 at petal seams, 1 mid-petal
            const band = Math.pow(rnd(), 0.8) * 0.34;                         // petal body reaches inward
            const rho = Rl * (0.8 + 0.2 * edge) * (1 - band);
            const y = R * 0.62 * Math.pow(1 - t * 0.85, 1.1) + R * 0.08 * edge - R * 0.15 * band + (rnd() - 0.5) * 0.03 * R;
            let c = mix(pal.deep, pal.light, clamp(t * 0.75 + (1 - band) * 0.15));
            c = mix(c, pal.light, Math.pow(edge, 1.5) * 0.45);                               // lit petal rims
            if (edge < 0.22) c = [c[0] * 0.4, c[1] * 0.4, c[2] * 0.4];     // shadowed seams
            out.push(P(Math.cos(phi) * rho, y, Math.sin(phi) * rho, jitter(c, rnd, 0.2)));
        }
        return out;
    }

    function lily(m, R, rnd) {
        const out = [];
        const petalN = Math.floor(m * 0.82);
        for (let i = 0; i < petalN; i++) {
            const k = i % 6;
            const a = k * TAU / 6 + (rnd() - 0.5) * 0.05;
            const s = Math.pow(rnd(), 0.85);
            const w = rnd() * 2 - 1;
            const width = Math.sin(Math.PI * clamp(s * 0.92 + 0.05)) * 0.3;
            const lat = w * width * R;
            const rad = R * s * 1.15;
            const y = R * (0.5 * s - 0.8 * s * s) + R * 0.1 * w * w * s + (k % 2 ? 0.04 * R : 0);
            let c;
            if (s < 0.22) c = [225, 215, 70];
            else c = mix([250, 40, 95], [200, 15, 65], clamp((s - 0.3) / 0.7));
            if (Math.abs(w) > 0.82) c = mix(c, [255, 185, 205], 0.65);          // pale edges
            if (Math.abs(w) < 0.07 && s > 0.15) c = mix(c, [255, 225, 120], 0.7); // mid-rib
            if (rnd() < 0.06 && s > 0.2) c = [90, 5, 35];                       // speckles
            out.push(P(Math.cos(a) * rad - Math.sin(a) * lat, y, Math.sin(a) * rad + Math.cos(a) * lat, jitter(c, rnd, 0.18)));
        }
        while (out.length < m) {                                                // stamens
            const a = Math.floor(rnd() * 6) * TAU / 6 + 0.3;
            const t = rnd();
            const r = R * 0.62 * t;
            const y = R * (0.15 + 0.5 * Math.sin(t * 2.2));
            const tip = t > 0.88;
            out.push(P(Math.cos(a) * r, y, Math.sin(a) * r, tip ? [255, 140, 20] : [215, 225, 120], tip ? 1.5 : 0.8));
        }
        return out;
    }

    function sunflower(m, R, rnd, pal) {                                        // also daisies, via palette
        pal = pal || {};
        const d1 = pal.d1 || [55, 28, 10], d2 = pal.d2 || [185, 115, 20];
        const p1 = pal.p1 || [255, 195, 15], p2 = pal.p2 || [255, 140, 0];
        const PN = pal.n || 20, PW = pal.w || 0.13, discF = pal.disc || 0.42, DR = pal.dr || 0.36;
        const out = [];
        const discN = Math.floor(m * discF);
        for (let i = 0; i < discN; i++) {                                       // seed head (phyllotaxis)
            const r = DR * R * Math.sqrt(i / discN);
            const a = i * 2.39996;
            const c = mix(d1, d2, Math.pow(r / (DR * R), 1.6));
            out.push(P(Math.cos(a) * r, 0.05 * R * (1 - r / ((DR + 0.04) * R)), Math.sin(a) * r, jitter(c, rnd, 0.3)));
        }
        while (out.length < m) {                                                // petals, two rows
            const row = rnd() < 0.55 ? 0 : 1;
            const k = Math.floor(rnd() * PN);
            const a = (k + row * 0.5) * TAU / PN + (rnd() - 0.5) * 0.04;
            const s = rnd();
            const r = R * (DR - 0.02 + (1.02 - DR) * s);
            const w = (rnd() * 2 - 1) * Math.sin(Math.PI * clamp(s * 0.95 + 0.04)) * PW * R * 1.9;
            const y = -0.1 * R * s * s + row * -0.03 * R;
            const c = mix(p1, p2, rnd() * 0.5 + s * 0.3);
            out.push(P(Math.cos(a) * r - Math.sin(a) * w, y, Math.sin(a) * r + Math.cos(a) * w, jitter(c, rnd, 0.15)));
        }
        return out;
    }

    function tulip(m, R, rnd, pal) {                                            // cup of 6 petals with pointed tips
        const out = [];
        for (let i = 0; i < m; i++) {
            const k = Math.floor(rnd() * 6), s = rnd(), w = rnd() * 2 - 1;
            const ang = k * TAU / 6 + w * (TAU / 12) * 1.05 * (1 - 0.65 * s * s * s);
            const r = R * (0.35 + 0.55 * Math.sin(s * Math.PI * 0.9)) * (k % 2 ? 0.92 : 1);
            let c = mix(pal.a, pal.b, s);
            if (Math.abs(w) < 0.14) c = mix(c, pal.b, 0.5);                     // lighter mid-rib
            if (Math.abs(w) > 0.88) c = [c[0] * 0.6, c[1] * 0.6, c[2] * 0.6];   // shadowed seams
            out.push(P(Math.cos(ang) * r, R * 1.25 * s, Math.sin(ang) * r, jitter(c, rnd, 0.18)));
        }
        return out;
    }

    function hydrangea(m, R, rnd, pal) {
        const F = 52, fl = [];
        for (let k = 0; k < F; k++) {                                           // floret centres on a sphere
            const y = 1 - 2 * (k + 0.5) / F, r = Math.sqrt(1 - y * y), a = k * 2.39996;
            fl.push({ n: [Math.cos(a) * r, y, Math.sin(a) * r], c: mix(pal.a, pal.b, rnd()) });
        }
        const out = [];
        for (let i = 0; i < m; i++) {
            const f = fl[i % F], n = f.n;
            let t1 = [n[2], 0, -n[0]];
            const l = Math.hypot(t1[0], t1[2]) || 1; t1 = [t1[0] / l, 0, t1[2] / l];
            const t2 = [n[1] * t1[2], n[2] * t1[0] - n[0] * t1[2], -n[1] * t1[0]];
            const a = rnd() * TAU, d = 0.16 * (0.3 + 0.7 * Math.abs(Math.cos(2 * a))) * (0.5 + rnd() * 0.5);
            const ox = (Math.cos(a) * t1[0] + Math.sin(a) * t2[0]) * d;
            const oy = (Math.cos(a) * t1[1] + Math.sin(a) * t2[1]) * d;
            const oz = (Math.cos(a) * t1[2] + Math.sin(a) * t2[2]) * d;
            const rr = R * (0.97 + rnd() * 0.05);
            const centre = d < 0.03;
            out.push(P(n[0] * rr + ox * R, n[1] * rr + oy * R, n[2] * rr + oz * R,
                centre ? [235, 240, 150] : jitter(f.c, rnd, 0.22)));
        }
        return out;
    }

    function spike(m, R, rnd) {                                                 // one lavender spike, tip at origin
        const out = [];
        for (let i = 0; i < m; i++) {
            const t = Math.pow(rnd(), 0.9);                                     // 0 = tip, 1 = bottom of spike
            const y = -t * R * 1.3;
            const rad = 0.05 * R * (1 - t * 0.5) * (0.4 + rnd() * 0.6) * 2.2;
            const a = rnd() * TAU + t * 14;                                     // whorls
            const c = mix([175, 125, 255], [105, 70, 205], t * 0.8 + rnd() * 0.3);
            out.push(P(Math.cos(a) * rad, y, Math.sin(a) * rad, jitter(c, rnd, 0.2)));
        }
        return out;
    }

    const HEADS = { rose, lily, sunflower, hydrangea, spike, tulip };

    // ---------- stems & leaves ----------
    const GREEN_A = [30, 120, 55], GREEN_B = [110, 200, 90];

    function stem(base, top, bend, m, rnd) {
        const ctrl = [(base[0] + top[0]) / 2 + bend[0], (base[1] + top[1]) / 2, (base[2] + top[2]) / 2 + bend[1]];
        const out = [];
        for (let i = 0; i < m; i++) {
            const t = rnd(), u = 1 - t;
            const x = u * u * base[0] + 2 * u * t * ctrl[0] + t * t * top[0];
            const y = u * u * base[1] + 2 * u * t * ctrl[1] + t * t * top[1];
            const z = u * u * base[2] + 2 * u * t * ctrl[2] + t * t * top[2];
            out.push(P(x + (rnd() - 0.5) * 0.02, y, z + (rnd() - 0.5) * 0.02, jitter(mix(GREEN_A, GREEN_B, rnd() * 0.5), rnd, 0.2), 0.85));
        }
        return out;
    }

    function leaf(origin, ang, len, m, rnd) {
        const out = [];
        for (let i = 0; i < m; i++) {
            const s = rnd(), w = rnd() * 2 - 1;
            const width = Math.sin(Math.PI * s) * 0.24 * len;
            const rad = len * s, lat = w * width;
            const y = len * (0.22 * s - 0.28 * s * s) + 0.05 * len * w * w;
            const c = mix(GREEN_A, GREEN_B, clamp(Math.abs(w) * 0.7 + rnd() * 0.3));
            out.push(P(origin[0] + Math.cos(ang) * rad - Math.sin(ang) * lat, origin[1] + y,
                origin[2] + Math.sin(ang) * rad + Math.cos(ang) * lat, jitter(c, rnd, 0.2), 0.95));
        }
        return out;
    }

    // ---------- bouquet recipes ----------
    const BASE = [0, -1.22, 0];
    const redPal = { deep: [115, 6, 24], light: [255, 105, 130] };
    const pinkPal = { deep: [190, 40, 80], light: [255, 190, 205] };
    const wine = { deep: [80, 4, 22], light: [225, 50, 80] };

    const BOUQUETS = [
        { name: "Roses for you 🌹", seed: 11, leaves: 4, leafLen: 0.55, heads: [
            { t: "rose", pos: [-0.55, 0.3, 0.0], R: 0.44, lean: [1.0, 0.3], pal: redPal },
            { t: "rose", pos: [0.52, 0.42, -0.05], R: 0.42, lean: [0.95, -0.3], pal: pinkPal },
            { t: "rose", pos: [0.0, -0.1, 0.3], R: 0.42, lean: [1.15, 0.0], pal: wine },
            { t: "rose", pos: [-0.02, 0.62, -0.2], R: 0.32, lean: [0.85, 0.1], pal: redPal },
        ] },
        { name: "Lilies, because you’re rare ✨", seed: 22, leaves: 3, leafLen: 0.6, heads: [
            { t: "lily", pos: [-0.38, 0.5, 0.0], R: 0.62, lean: [0.85, 0.35] },
            { t: "lily", pos: [0.4, 0.28, 0.12], R: 0.66, lean: [0.9, -0.4] },
            { t: "lily", pos: [-0.05, -0.12, 0.36], R: 0.55, lean: [1.05, 0.05] },
        ] },
        { name: "Sunflowers for your smile ☀️", seed: 33, leaves: 4, leafLen: 0.62, heads: [
            { t: "sunflower", pos: [-0.36, 0.32, 0.05], R: 0.6, lean: [1.1, 0.25] },
            { t: "sunflower", pos: [0.4, 0.46, -0.08], R: 0.54, lean: [1.0, -0.3] },
            { t: "sunflower", pos: [0.02, -0.04, 0.3], R: 0.46, lean: [1.25, 0.0] },
        ] },
        { name: "Hydrangeas, soft like you 💙", seed: 44, leaves: 5, leafLen: 0.7, heads: [
            { t: "hydrangea", pos: [-0.36, 0.34, 0.06], R: 0.46, pal: { a: [95, 170, 245], b: [60, 125, 235] } },
            { t: "hydrangea", pos: [0.38, 0.4, -0.04], R: 0.44, pal: { a: [235, 120, 190], b: [200, 90, 175] } },
            { t: "hydrangea", pos: [0.0, -0.02, 0.28], R: 0.4, pal: { a: [150, 120, 235], b: [105, 100, 225] } },
        ] },
        { name: "Tulips, fresh like spring 🌷", seed: 66, leaves: 4, leafLen: 0.8, heads: [
            { t: "tulip", pos: [-0.62, 0.3, 0.0], R: 0.36, lean: [0.15, 0.2], pal: { a: [150, 8, 30], b: [255, 70, 90] } },
            { t: "tulip", pos: [-0.3, 0.55, -0.1], R: 0.36, lean: [0.1, 0.08], pal: { a: [220, 60, 130], b: [255, 170, 205] } },
            { t: "tulip", pos: [0.05, 0.4, 0.15], R: 0.38, lean: [0.2, 0.0], pal: { a: [255, 140, 10], b: [255, 230, 90] } },
            { t: "tulip", pos: [0.38, 0.58, -0.08], R: 0.36, lean: [0.1, -0.1], pal: { a: [110, 40, 170], b: [215, 135, 240] } },
            { t: "tulip", pos: [0.68, 0.26, 0.05], R: 0.36, lean: [0.15, -0.25], pal: { a: [225, 50, 70], b: [255, 150, 150] } },
        ] },
        { name: "Daisies, just because 🌼", seed: 77, leaves: 3, leafLen: 0.6, heads: [
            [[-0.6, 0.25, 0.0], 0.34, [1.1, 0.25]], [[-0.2, 0.5, -0.1], 0.32, [1.0, 0.1]],
            [[0.25, 0.4, 0.05], 0.34, [1.1, -0.2]], [[0.62, 0.18, 0.0], 0.32, [1.0, -0.35]],
            [[-0.3, 0.02, 0.3], 0.33, [1.2, 0.15]], [[0.2, -0.04, 0.32], 0.33, [1.2, -0.1]],
        ].map(([pos, R, lean]) => ({ t: "sunflower", pos, R, lean,
            pal: { d1: [240, 165, 10], d2: [255, 215, 60], p1: [255, 255, 255], p2: [255, 215, 235], n: 26, w: 0.075, disc: 0.3, dr: 0.22 } })) },
        { name: "Lavender evenings 💜", seed: 55, leaves: 0, leafLen: 0, heads:
            [-0.72, -0.5, -0.3, -0.1, 0.1, 0.3, 0.5, 0.72, 0.0].map((x, i) => ({
                t: "spike", pos: [x * 1.05, 0.62 - Math.abs(x) * 0.55 + (i === 8 ? 0.2 : 0), (i % 3 - 1) * 0.14],
                R: 0.5, lean: [0, -x * 0.35],
            })) },
    ];

    function buildBouquet(def) {
        const rnd = rng(def.seed);
        const pts = [];
        const stemBudget = Math.floor(N * (def.heads[0].t === "spike" ? 0.34 : 0.15));
        const leafBudget = def.leaves ? Math.floor(N * 0.1) : 0;
        const headBudget = N - stemBudget - leafBudget;
        const weight = def.heads.map(h => (h.t === "spike" ? h.R : h.R * h.R));
        const wSum = weight.reduce((a, b) => a + b, 0);

        def.heads.forEach((h, i) => {
            const m = Math.floor(headBudget * weight[i] / wSum);
            const local = HEADS[h.t](m, h.R, rnd, h.pal);
            const yaw = rnd() * TAU, [rx, rz] = h.lean || [0, 0];
            const cy = Math.cos(yaw), sy = Math.sin(yaw);
            const cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz);
            local.forEach(p => {
                let x = p[0] * cy + p[2] * sy, y = p[1], z = -p[0] * sy + p[2] * cy;     // spin
                let y2 = y * cx - z * sx, z2 = y * sx + z * cx; y = y2; z = z2;            // lean toward viewer
                let x2 = x * cz - y * sz; y2 = x * sz + y * cz; x = x2; y = y2;            // lean sideways
                p[0] = x + h.pos[0]; p[1] = y + h.pos[1]; p[2] = z + h.pos[2];
                pts.push(p);
            });
            const top = h.t === "spike" ? [h.pos[0], h.pos[1] - h.R * 1.25, h.pos[2]] : [h.pos[0], h.pos[1] - 0.04, h.pos[2]];
            const bend = [(rnd() - 0.5) * 0.4 + h.pos[0] * 0.25, (rnd() - 0.5) * 0.3];
            pts.push(...stem(BASE, top, bend, Math.floor(stemBudget / def.heads.length), rnd));
        });

        for (let i = 0; i < def.leaves; i++) {
            const side = i % 2 ? 1 : -1;
            const t = 0.18 + 0.12 * i;
            const origin = [side * 0.1 * (i + 1), lerp(BASE[1], 0, t), (rnd() - 0.5) * 0.2];
            const ang = (side > 0 ? 0 : Math.PI) + (rnd() - 0.5) * 0.7;
            pts.push(...leaf(origin, ang, def.leafLen * (0.8 + rnd() * 0.4), Math.floor(leafBudget / def.leaves), rnd));
        }

        while (pts.length < N) pts.push(pts[Math.floor(rnd() * pts.length)].slice());
        pts.length = N;
        // sort bottom→top so each flower part dissolves into a matching part of the next one
        pts.sort((a, b) => a[1] - b[1] + (a[0] - b[0]) * 0.05);

        const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N);
        pts.forEach((p, i) => {
            pos[i * 3] = p[0]; pos[i * 3 + 1] = p[1]; pos[i * 3 + 2] = p[2];
            col[i * 3] = p[3]; col[i * 3 + 1] = p[4]; col[i * 3 + 2] = p[5];
            size[i] = p[6];
        });
        return { name: def.name, pos, col, size };
    }

    // ---------- shared data (built once, used by every stage on the page) ----------
    const NB = BOUQUETS.length;
    const BUILT = [];
    const getSet = i => BUILT[i] || (BUILT[i] = buildBouquet(BOUQUETS[i]));

    const delay = new Float32Array(N), scatter = new Float32Array(N * 3);
    (function () {
        const rnd = rng(99);
        for (let i = 0; i < N; i++) {
            delay[i] = rnd() * 0.38;
            const a = rnd() * TAU, b = Math.acos(2 * rnd() - 1), r = 0.4 + rnd() * 0.9;
            scatter[i * 3] = Math.sin(b) * Math.cos(a) * r;
            scatter[i * 3 + 1] = Math.cos(b) * r * 0.8 + 0.25;                  // drift upward as it dissolves
            scatter[i * 3 + 2] = Math.sin(b) * Math.sin(a) * r;
        }
    })();

    // Every page load starts on the NEXT flower (so a refresh never shows the same one twice)
    let requested = 0;
    try {
        const v = sessionStorage.getItem("flowerIdx");
        requested = v === null ? 0 : (parseInt(v, 10) + 1) % NB;
        sessionStorage.setItem("flowerIdx", String(requested));
    } catch (e) { /* storage blocked: start at 0 */ }
    const START = requested;
    const stages = [];

    // Public API: Flowers.show(i) · Flowers.next() · Flowers.index() · Flowers.count
    const API = window.Flowers = {
        count: NB,
        index: () => requested,
        show(i) {
            requested = ((i % NB) + NB) % NB;
            try { sessionStorage.setItem("flowerIdx", String(requested)); } catch (e) { /* ignore */ }
            stages.forEach(s => s.show(requested));
        },
        next() { API.show(requested + 1); },
    };

    // ---------- the animated stage ----------
    function Stage(canvas) {
        const ctx = canvas.getContext("2d");
        const label = canvas.parentElement.querySelector(".flower-label");
        const zs = new Float32Array(N), sxA = new Float32Array(N), syA = new Float32Array(N);
        const szA = new Float32Array(N), cr = new Float32Array(N), cg = new Float32Array(N), cb = new Float32Array(N);
        const order = new Uint16Array(N).map((_, i) => i);

        let w = 0, h = 0, dpr = 1;
        function resize() {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = canvas.clientWidth; h = canvas.clientHeight;
            canvas.width = Math.max(1, Math.round(w * dpr));
            canvas.height = Math.max(1, Math.round(h * dpr));
        }

        let cur = START, next = START, pending = null, clock = 0, last = 0, morphing = false, swapped = false;
        if (label) label.textContent = getSet(cur).name;

        function startMorph(to) {
            next = to; morphing = true; swapped = false; clock = HOLD;
            if (label) label.classList.add("swap");
        }

        function show(i) {
            if (reduceMotion) { cur = next = i; if (label) label.textContent = getSet(i).name; draw(0); return; }
            if (morphing) { pending = i; return; }
            if (i !== cur) startMorph(i);
        }

        function draw(time) {
            if (!w || !h) return;
            const A = getSet(cur), B = getSet(next);
            const T = morphing ? clamp((clock - HOLD) / MORPH) : 0;
            const yaw = reduceMotion ? 0.25 : Math.sin(time * 0.45) * 0.55;
            const tilt = 0.12 + (reduceMotion ? 0 : Math.sin(time * 0.3) * 0.04);
            const cyaw = Math.cos(yaw), syaw = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
            const S = Math.min(h / 2.8, w / 2.25);
            const cx = w / 2, cy = h * 0.53;
            const cam = 3.4;

            for (let i = 0; i < N; i++) {
                let x, y, z, r, g, b, s;
                const i3 = i * 3;
                if (morphing) {
                    const lt = clamp((T - delay[i]) / 0.62), e = ease(lt), arc = Math.sin(Math.PI * e);
                    x = lerp(A.pos[i3], B.pos[i3], e) + scatter[i3] * arc * 0.55;
                    y = lerp(A.pos[i3 + 1], B.pos[i3 + 1], e) + scatter[i3 + 1] * arc * 0.55;
                    z = lerp(A.pos[i3 + 2], B.pos[i3 + 2], e) + scatter[i3 + 2] * arc * 0.55;
                    r = lerp(A.col[i3], B.col[i3], e); g = lerp(A.col[i3 + 1], B.col[i3 + 1], e); b = lerp(A.col[i3 + 2], B.col[i3 + 2], e);
                    s = lerp(A.size[i], B.size[i], e) * (1 + arc * 0.35);
                } else {
                    x = A.pos[i3]; y = A.pos[i3 + 1]; z = A.pos[i3 + 2];
                    r = A.col[i3]; g = A.col[i3 + 1]; b = A.col[i3 + 2]; s = A.size[i];
                    if (!reduceMotion) { y += Math.sin(time * 1.3 + x * 3) * 0.008 * (y + 1.3); }  // tiny breathing sway
                }
                const x1 = x * cyaw + z * syaw, z1 = -x * syaw + z * cyaw;      // rotate around the vertical axis
                const y2 = y * ct - z1 * st, z2 = y * st + z1 * ct;             // slight downward tilt
                const persp = cam / (cam - z2);
                zs[i] = z2;
                sxA[i] = cx + x1 * persp * S;
                syA[i] = cy - y2 * persp * S;
                const shade = clamp(0.72 + z2 * 0.32, 0.5, 1.15);
                cr[i] = Math.min(255, r * shade); cg[i] = Math.min(255, g * shade); cb[i] = Math.min(255, b * shade);
                szA[i] = s * persp * (S / 150) * 3.0 + 0.9;
            }
            order.sort((i, j) => zs[i] - zs[j]);                                 // far → near

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);
            for (let k = 0; k < N; k++) {
                const i = order[k], sz = szA[i];
                ctx.fillStyle = `rgb(${cr[i] | 0},${cg[i] | 0},${cb[i] | 0})`;
                ctx.fillRect(sxA[i] - sz / 2, syA[i] - sz / 2, sz, sz);
            }
        }

        const me = { show };
        stages.push(me);

        function frame(now) {
            if (!canvas.isConnected) { stages.splice(stages.indexOf(me), 1); return; }   // e.g. login screen removed
            const t = now / 1000, dt = Math.min(0.05, last ? t - last : 0);
            last = t;
            clock += dt;
            if (!morphing && clock > HOLD) {                                     // time for the next flower
                if (cur === requested) API.next(); else show(requested);
            }
            if (morphing) {
                const T = (clock - HOLD) / MORPH;
                if (!swapped && T > 0.45) { swapped = true; if (label) { label.textContent = getSet(next).name; label.classList.remove("swap"); } }
                if (T >= 1) {
                    cur = next; clock = 0; morphing = false;
                    if (pending !== null) { const p = pending; pending = null; if (p !== cur) startMorph(p); }
                }
            }
            draw(t);
            requestAnimationFrame(frame);
        }

        resize();
        if ("ResizeObserver" in window) new ResizeObserver(() => { resize(); if (reduceMotion) draw(0); }).observe(canvas);
        else window.addEventListener("resize", () => { resize(); if (reduceMotion) draw(0); });

        if (reduceMotion) draw(0);
        else requestAnimationFrame(frame);
    }

    document.querySelectorAll(".flower-canvas").forEach(Stage);

    // build the other bouquets quietly in the background so no dissolve ever stutters
    let warm = 0;
    (function warmUp() { if (warm < NB) { getSet(warm++); setTimeout(warmUp, 60); } })();
})();
