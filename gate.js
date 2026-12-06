// =====================================================================
//  Login gate 🔐 — the page stays hidden until the right login + password.
//
//  ⚠️ This is a simple "keep casual visitors out" lock, NOT real security:
//  GitHub Pages is a static site, so everything (including this file) is
//  downloadable. The password is stored only as a SHA-256 hash, not as text.
//
//  To change the login/password: open the site, press F12 → Console, run
//      hashLogin("newlogin", "newpassword")
//  and paste the result into HASH below. (Login is not case-sensitive.)
// =====================================================================
(function () {
    "use strict";
    const HASH = "a5b400cee55a9492fd552abe1ece1af4d22afc336be95f9e5fa154dae721c957"; // hello / 12345
    const KEY = "dateAuth";

    async function sha256(text) {
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
        return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
    }
    const hashLogin = (login, pass) => sha256(`${String(login).trim().toLowerCase()}:${pass}`);
    window.hashLogin = async (l, p) => { const h = await hashLogin(l, p); console.log(h); return h; };

    const remembered = () => { try { return localStorage.getItem(KEY) === HASH; } catch (e) { return false; } };
    if (remembered()) return;

    document.documentElement.classList.add("locked");

    const gate = document.createElement("div");
    gate.id = "gate";
    gate.innerHTML = `
        <main class="card gate-card">
            <div class="flower-stage" role="img" aria-label="An animated bouquet of flowers">
                <canvas class="flower-canvas"></canvas>
                <span class="flower-label"></span>
            </div>
            <h1>Only for you 💌</h1>
            <p class="hint">Enter the login and password I gave you</p>
            <form id="gateForm" autocomplete="on">
                <input class="gate-input" id="gateLogin" name="username" type="text" placeholder="Login"
                       autocomplete="username" autocapitalize="none" spellcheck="false" required>
                <input class="gate-input" id="gatePass" name="password" type="password" placeholder="Password"
                       autocomplete="current-password" required>
                <button type="submit" class="btn yes-button gate-btn">Enter 💖</button>
                <p class="gate-error" id="gateErr" role="alert"></p>
            </form>
        </main>`;
    (document.body || document.documentElement).prepend(gate);

    const form = gate.querySelector("#gateForm");
    const err = gate.querySelector("#gateErr");
    form.addEventListener("submit", async e => {
        e.preventDefault();
        err.textContent = "";
        if (!(window.crypto && crypto.subtle)) { err.textContent = "Please open this page over https 🙈"; return; }
        const h = await hashLogin(gate.querySelector("#gateLogin").value, gate.querySelector("#gatePass").value);
        if (h === HASH) {
            try { localStorage.setItem(KEY, HASH); } catch (e2) { /* ignore */ }
            document.documentElement.classList.remove("locked");
            gate.remove();
            window.dispatchEvent(new Event("resize"));
        } else {
            err.textContent = "Wrong login or password 🙈";
            gate.querySelector(".gate-card").animate?.([{ transform: "translateX(-8px)" }, { transform: "translateX(8px)" }, { transform: "none" }], 260);
            gate.querySelector("#gatePass").value = "";
        }
    });
})();
