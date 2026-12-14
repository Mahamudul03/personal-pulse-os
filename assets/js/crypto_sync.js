/**
 * WebCrypto PBKDF2-SHA256 + AES-256-GCM Encrypted Vault & Free Cloud Sync Engine
 * Supports:
 * 1. Client-side Owner Vault decryption (assets/data/vault.enc.json)
 * 2. Encrypted Private GitHub Gist Sync across Mobile & Desktop globally (0 cost)
 * 3. Optional GitHub Models AI / Proxy config stored strictly in localStorage
 * 4. Optional Supabase Auth (for multi-user signup & email verification)
 */
window.PulseSync = (function () {
  const LS_GIST_CFG = "pulse_os_gist_cfg_v1";
  const LS_AI_CFG = "pulse_os_ai_cfg_v1";
  const LS_SUPA_CFG = "pulse_os_supa_cfg_v1";
  const LS_LOCAL_VAULT_PREFIX = "pulse_os_enc_cache_v2_";
  const SS_CREDS = "pulse_os_tab_creds_v2";

  function b64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function bytesToB64(bytes) {
    const arr = new Uint8Array(bytes);
    let bin = "";
    const chunk = 0x8000;
    for (let i = 0; i < arr.length; i += chunk) {
      bin += String.fromCharCode(...arr.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function compositeSecret(email, passphrase) {
    return `${String(email || "").trim().toLowerCase()}\n${passphrase || ""}`;
  }

  async function deriveAesKey(email, passphrase, saltBytes, iterations, usages) {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      enc.encode(compositeSecret(email, passphrase)),
      "PBKDF2",
      false,
      ["deriveKey"]
    );
    return crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: saltBytes,
        iterations,
        hash: "SHA-256",
      },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      usages
    );
  }

  async function decryptEnvelope(envelope, email, passphrase) {
    const salt = b64ToBytes(envelope.salt_b64);
    const iv = b64ToBytes(envelope.iv_b64);
    const cipherBytes = b64ToBytes(envelope.ciphertext_b64);
    const key = await deriveAesKey(email, passphrase, salt, envelope.iterations || 310000, ["decrypt"]);
    const plainBuf = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipherBytes);
    return JSON.parse(new TextDecoder().decode(plainBuf));
  }

  async function encryptEnvelope(dataObj, email, passphrase) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const iterations = 310000;
    const key = await deriveAesKey(email, passphrase, salt, iterations, ["encrypt"]);
    const encoded = new TextEncoder().encode(JSON.stringify(dataObj));
    const cipherBuf = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded);
    return {
      version: 2,
      app: "personal-pulse-os",
      kdf: "PBKDF2-SHA256",
      iterations,
      cipher: "AES-GCM",
      updatedAt: new Date().toISOString(),
      salt_b64: bytesToB64(salt),
      iv_b64: bytesToB64(iv),
      ciphertext_b64: bytesToB64(cipherBuf),
    };
  }

  function getGistConfig() {
    try {
      return JSON.parse(localStorage.getItem(LS_GIST_CFG) || "null") || { pat: "", gistId: "" };
    } catch (_) {
      return { pat: "", gistId: "" };
    }
  }

  function saveGistConfig(cfg) {
    localStorage.setItem(LS_GIST_CFG, JSON.stringify({ pat: (cfg.pat || "").trim(), gistId: (cfg.gistId || "").trim() }));
  }

  function getAiConfig() {
    try {
      return (
        JSON.parse(localStorage.getItem(LS_AI_CFG) || "null") || {
          endpoint: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
          model: "gemini-2.5-flash",
          token: "",
        }
      );
    } catch (_) {
      return {
        endpoint: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
        model: "gemini-2.5-flash",
        token: "",
      };
    }
  }

  function saveAiConfig(cfg) {
    localStorage.setItem(
      LS_AI_CFG,
      JSON.stringify({
        endpoint: (cfg.endpoint || "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions").trim(),
        model: (cfg.model || "gemini-2.5-flash").trim(),
        token: (cfg.token || "").trim(),
      })
    );
  }

  function getSupaConfig() {
    try {
      return JSON.parse(localStorage.getItem(LS_SUPA_CFG) || "null") || { url: "", anonKey: "" };
    } catch (_) {
      return { url: "", anonKey: "" };
    }
  }

  function saveSupaConfig(cfg) {
    localStorage.setItem(LS_SUPA_CFG, JSON.stringify({ url: (cfg.url || "").trim(), anonKey: (cfg.anonKey || "").trim() }));
  }

  async function pullGistEnvelope() {
    const { pat, gistId } = getGistConfig();
    if (!pat || !gistId) return null;
    const resp = await fetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
      headers: {
        Authorization: `Bearer ${pat}`,
        Accept: "application/vnd.github+json",
      },
    });
    if (!resp.ok) throw new Error(`Gist pull HTTP ${resp.status}`);
    const data = await resp.json();
    const rawContent = data?.files?.["vault.enc.json"]?.content;
    if (!rawContent) return null;
    return JSON.parse(rawContent);
  }

  async function pushGistEnvelope(envelope) {
    const cfg = getGistConfig();
    if (!cfg.pat) return { synced: false, reason: "missing_pat" };
    const body = {
      description: "Personal Pulse OS — AES-256-GCM Encrypted Private Vault",
      public: false,
      files: {
        "vault.enc.json": {
          content: JSON.stringify(envelope, null, 2),
        },
      },
    };
    const isUpdate = Boolean(cfg.gistId);
    const url = isUpdate ? `https://api.github.com/gists/${encodeURIComponent(cfg.gistId)}` : "https://api.github.com/gists";
    const resp = await fetch(url, {
      method: isUpdate ? "PATCH" : "POST",
      headers: {
        Authorization: `Bearer ${cfg.pat}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!resp.ok) throw new Error(`Gist sync failed (${resp.status})`);
    const resJson = await resp.json();
    if (resJson.id && resJson.id !== cfg.gistId) {
      saveGistConfig({ pat: cfg.pat, gistId: resJson.id });
    }
    return { synced: true, gistId: resJson.id };
  }

  function localCacheKey(email) {
    return `${LS_LOCAL_VAULT_PREFIX}${String(email || "").trim().toLowerCase()}`;
  }

  async function loadAndUnlock(email, passphrase) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const candidates = [];

    // 1. Try Private GitHub Gist if configured (cross-device latest state)
    try {
      const gistEnv = await pullGistEnvelope();
      if (gistEnv) candidates.push({ source: "gist", env: gistEnv });
    } catch (_) {
      // Ignore network/Gist errors when unlocking offline or unconfigured
    }

    // 2. Local encrypted browser cache (latest edits on this browser)
    try {
      const localRaw = localStorage.getItem(localCacheKey(cleanEmail));
      if (localRaw) candidates.push({ source: "local", env: JSON.parse(localRaw) });
    } catch (_) {
      // Ignore malformed cache
    }

    // 3. Hosted static encrypted vault (assets/data/vault.enc.json)
    const staticResp = await fetch(`assets/data/vault.enc.json?t=${Date.now()}`);
    if (staticResp.ok) {
      candidates.push({ source: "hosted", env: await staticResp.json() });
    }

    // Pick newest candidate that successfully decrypts with this email+passphrase
    candidates.sort((a, b) => String(b.env.updatedAt || "").localeCompare(String(a.env.updatedAt || "")));

    for (const c of candidates) {
      try {
        const data = await decryptEnvelope(c.env, cleanEmail, passphrase);
        return { source: c.source, data };
      } catch (_) {
        // Continue checking fallback candidates
      }
    }
    throw new Error("Invalid email or passphrase.");
  }

  async function persistVault(vaultData, email, passphrase) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const envelope = await encryptEnvelope(vaultData, cleanEmail, passphrase);
    localStorage.setItem(localCacheKey(cleanEmail), JSON.stringify(envelope));
    const gistCfg = getGistConfig();
    if (gistCfg.pat) {
      try {
        return await pushGistEnvelope(envelope);
      } catch (err) {
        return { synced: false, error: err.message };
      }
    }
    return { synced: false, localOnly: true };
  }

  async function signUpSupabase(url, anonKey, email, password) {
    const base = String(url || "").replace(/\/+$/, "");
    const resp = await fetch(`${base}/auth/v1/signup`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.msg || data.error_description || "Supabase signup failed");
    return data;
  }

  function saveTabSessionCreds(email, passphrase) {
    sessionStorage.setItem(SS_CREDS, JSON.stringify({ email, passphrase }));
  }

  function loadTabSessionCreds() {
    try {
      return JSON.parse(sessionStorage.getItem(SS_CREDS) || "null");
    } catch (_) {
      return null;
    }
  }

  function clearTabSessionCreds() {
    sessionStorage.removeItem(SS_CREDS);
  }

  return {
    encryptEnvelope,
    decryptEnvelope,
    loadAndUnlock,
    persistVault,
    getGistConfig,
    saveGistConfig,
    getAiConfig,
    saveAiConfig,
    getSupaConfig,
    saveSupaConfig,
    signUpSupabase,
    saveTabSessionCreds,
    loadTabSessionCreds,
    clearTabSessionCreds,
  };
})();
