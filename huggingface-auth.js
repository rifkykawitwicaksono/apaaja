/* Hugging Face OAuth PKCE — browser-only, no Client Secret.
   Access token is kept in sessionStorage for this tab only.
   OAuth app must be configured as a public app (no client secret).
*/
(() => {
  "use strict";

  const CLIENT_ID = "7f3ea610-2fb2-4200-a47c-e6032915c7bb";
  const TOKEN_KEY = "hf_studio_access_token";
  const USER_KEY = "hf_studio_user";
  const STATE_KEY = "hf_studio_oauth_state";
  const VERIFIER_KEY = "hf_studio_pkce_verifier";

  const redirectUri = (() => {
    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";
    return url.origin + url.pathname;
  })();

  let accessToken = sessionStorage.getItem(TOKEN_KEY) || "";
  let currentUser = null;
  try { currentUser = JSON.parse(sessionStorage.getItem(USER_KEY) || "null"); } catch {}

  const css = `
    #hf-auth-panel{margin:14px auto 18px;max-width:1180px;padding:14px 18px;border:1px solid rgba(150,130,255,.28);border-radius:14px;background:rgba(30,24,55,.92);color:#f5f1ff;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}
    #hf-auth-panel .hf-auth-copy{min-width:220px;flex:1}
    #hf-auth-panel .hf-auth-title{font-weight:700;margin:0 0 4px}
    #hf-auth-panel .hf-auth-status{font-size:13px;opacity:.82;margin:0}
    #hf-auth-panel .hf-auth-actions{display:flex;gap:8px;flex-wrap:wrap}
    #hf-auth-panel button{border:0;border-radius:9px;padding:10px 14px;font-weight:700;cursor:pointer}
    #hf-login-btn{background:#ffd166;color:#241b37}
    #hf-logout-btn{background:#51466f;color:#fff}
    #hf-auth-error{width:100%;margin:0;color:#ffb4b4;font-size:13px}
    @media(max-width:560px){#hf-auth-panel{margin:10px;padding:12px}#hf-auth-panel .hf-auth-actions{width:100%}#hf-auth-panel button{flex:1}}
  `;
  function addStyles() {
    if (document.getElementById("hf-auth-style")) return;
    const style = document.createElement("style");
    style.id = "hf-auth-style";
    style.textContent = css;
    document.head.appendChild(style);
  }

  function renderPanel(message = "") {
    let panel = document.getElementById("hf-auth-panel");
    if (!panel) {
      panel = document.createElement("section");
      panel.id = "hf-auth-panel";
      const header = document.querySelector("header");
      if (header) header.insertAdjacentElement("afterend", panel);
      else document.body.prepend(panel);
    }
    const loggedIn = Boolean(accessToken && currentUser);
    const username = currentUser?.preferred_username || currentUser?.name || "Pengguna Hugging Face";
    panel.innerHTML = `
      <div class="hf-auth-copy">
        <p class="hf-auth-title">Akun Hugging Face</p>
        <p class="hf-auth-status">${loggedIn ? "Terhubung sebagai " + escapeText(username) : "Login diperlukan untuk fitur yang membutuhkan akun Hugging Face."}</p>
      </div>
      <div class="hf-auth-actions">
        ${loggedIn
          ? '<button type="button" id="hf-logout-btn">Keluar</button>'
          : '<button type="button" id="hf-login-btn">Login dengan Hugging Face</button>'}
      </div>
      <p id="hf-auth-error" role="status">${escapeText(message)}</p>
    `;
    document.getElementById("hf-login-btn")?.addEventListener("click", login);
    document.getElementById("hf-logout-btn")?.addEventListener("click", logout);
  }

  function escapeText(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
    })[char]);
  }

  function randomBase64Url(byteLength = 32) {
    const bytes = crypto.getRandomValues(new Uint8Array(byteLength));
    let binary = "";
    bytes.forEach(byte => binary += String.fromCharCode(byte));
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  async function createChallenge(verifier) {
    const data = new TextEncoder().encode(verifier);
    const digest = await crypto.subtle.digest("SHA-256", data);
    let binary = "";
    new Uint8Array(digest).forEach(byte => binary += String.fromCharCode(byte));
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  async function login() {
    try {
      const state = randomBase64Url();
      const verifier = randomBase64Url(48);
      const challenge = await createChallenge(verifier);
      sessionStorage.setItem(STATE_KEY, state);
      sessionStorage.setItem(VERIFIER_KEY, verifier);

      const params = new URLSearchParams({
        response_type: "code",
        client_id: CLIENT_ID,
        redirect_uri: redirectUri,
        scope: "openid profile inference-api",
        state,
        code_challenge: challenge,
        code_challenge_method: "S256"
      });
      window.location.assign("https://huggingface.co/oauth/authorize?" + params.toString());
    } catch (error) {
      renderPanel("Tidak dapat memulai login: " + (error?.message || "kesalahan browser"));
    }
  }

  async function handleCallback() {
    const url = new URL(window.location.href);
    const code = url.searchParams.get("code");
    const returnedState = url.searchParams.get("state");
    const oauthError = url.searchParams.get("error");
    if (!code && !oauthError) return;

    if (oauthError) {
      cleanCallbackUrl();
      renderPanel("Login dibatalkan atau ditolak: " + (url.searchParams.get("error_description") || oauthError));
      return;
    }

    const expectedState = sessionStorage.getItem(STATE_KEY);
    const verifier = sessionStorage.getItem(VERIFIER_KEY);
    sessionStorage.removeItem(STATE_KEY);
    sessionStorage.removeItem(VERIFIER_KEY);

    if (!expectedState || returnedState !== expectedState || !verifier) {
      cleanCallbackUrl();
      renderPanel("Verifikasi OAuth gagal. Silakan coba login kembali.");
      return;
    }

    try {
      const body = new URLSearchParams({
        grant_type: "authorization_code",
        client_id: CLIENT_ID,
        code,
        redirect_uri: redirectUri,
        code_verifier: verifier
      });
      const response = await fetch("https://huggingface.co/oauth/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body
      });
      const data = await response.json();
      if (!response.ok || !data.access_token) {
        throw new Error(data.error_description || data.error || "Pertukaran kode OAuth gagal.");
      }

      accessToken = data.access_token;
      sessionStorage.setItem(TOKEN_KEY, accessToken);
      const userResponse = await fetch("https://huggingface.co/oauth/userinfo", {
        headers: { Authorization: "Bearer " + accessToken }
      });
      if (!userResponse.ok) throw new Error("Token diterima, tetapi profil Hugging Face tidak dapat dibaca.");
      currentUser = await userResponse.json();
      sessionStorage.setItem(USER_KEY, JSON.stringify(currentUser));
      cleanCallbackUrl();
      renderPanel();
    } catch (error) {
      accessToken = "";
      currentUser = null;
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(USER_KEY);
      cleanCallbackUrl();
      renderPanel("Login gagal: " + (error?.message || "periksa pengaturan OAuth dan Redirect URL."));
      console.error("Hugging Face OAuth:", error);
    }
  }

  function cleanCallbackUrl() {
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete("code");
    cleanUrl.searchParams.delete("state");
    cleanUrl.searchParams.delete("error");
    cleanUrl.searchParams.delete("error_description");
    window.history.replaceState({}, document.title, cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
  }

  function logout() {
    accessToken = "";
    currentUser = null;
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    renderPanel("Kamu sudah keluar dari akun Hugging Face.");
  }

  window.HFStudioAuth = {
    getAccessToken: () => accessToken || sessionStorage.getItem(TOKEN_KEY) || "",
    getUser: () => currentUser,
    isLoggedIn: () => Boolean(accessToken || sessionStorage.getItem(TOKEN_KEY)),
    logout
  };

  document.addEventListener("DOMContentLoaded", async () => {
    addStyles();
    renderPanel();
    await handleCallback();
  });
})();
