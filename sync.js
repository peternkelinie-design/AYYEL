/*
  sync.js — accounts + sync (Supabase).

  The app still saves everything on this device first (localStorage + IndexedDB),
  so it keeps working with no internet. When you are signed in, this file:
    1. uploads your tasks, notes and note pictures to your account,
    2. downloads what you changed on your other devices,
    3. does it again whenever something changes or the internet comes back.

  The first time you sign in, everything already on this device is uploaded
  to your account, so nothing is lost.

  Safe to share: the address and the "publishable" key below are meant to be
  public. The database lock (RLS) is what keeps each account private.
*/

(function () {
    "use strict";

    const SUPABASE_URL = "https://enonamzwyysxprsazweb.supabase.co";
    const SUPABASE_KEY = "sb_publishable_j0RRWNc8k9PmC4d6eOQlhA_b3p4yjG1";
    const IMAGE_BUCKET = "note-images";
    const SYNC_KEY = "ayyel-sync";      // what was last synced, per account
    const PULL_MARGIN_MS = 5000;        // re-read a few seconds back, to never miss a row

    if (!window.supabase || typeof window.supabase.createClient !== "function") {
        console.warn("Supabase library missing: sync is off.");
        return;
    }

    const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });

    let user = null;

    // For the reminders (script.js): the signed-in session, or null.
    window.ayyelSession = async function () {
        const { data } = await sb.auth.getSession();
        return data ? data.session : null;
    };
    let syncing = false;
    let syncAgain = false;
    let syncTimer = null;
    let lastSyncedAt = null;
    let lastError = "";


    // ---------- Small helpers ----------

    // A short fingerprint of an item, to know if it changed since the last sync.
    function fingerprint(item) {
        const text = JSON.stringify(item);
        let hash = 2166136261;
        for (let i = 0; i < text.length; i++) {
            hash ^= text.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }
        return (hash >>> 0).toString(36) + "." + text.length;
    }

    function emptyState(uid) {
        return {
            uid: uid,
            tasks: { hashes: {}, pulledAt: null },
            notes: { hashes: {}, pulledAt: null },
            checklist: { hashes: {}, pulledAt: null },
            uploadedImages: {}
        };
    }

    function loadState(uid) {
        try {
            const saved = JSON.parse(localStorage.getItem(SYNC_KEY) || "null");
            if (saved && saved.uid === uid && saved.tasks && saved.notes) {
                saved.uploadedImages = saved.uploadedImages || {};
                saved.checklist = saved.checklist || { hashes: {}, pulledAt: null };
                return saved;
            }
        } catch (error) { /* broken: start fresh */ }
        // A new account on this device: start fresh, so everything here gets uploaded.
        return emptyState(uid);
    }

    function saveState(state) {
        try {
            localStorage.setItem(SYNC_KEY, JSON.stringify(state));
        } catch (error) {
            console.warn("Could not save sync state:", error);
        }
    }

    function dataUrlToBlob(dataUrl) {
        const parts = dataUrl.split(",");
        const mime = (parts[0].match(/data:([^;]+)/) || [])[1] || "image/jpeg";
        const bytes = atob(parts[1]);
        const array = new Uint8Array(bytes.length);
        for (let i = 0; i < bytes.length; i++) array[i] = bytes.charCodeAt(i);
        return new Blob([array], { type: mime });
    }

    function blobToDataUrl(blob) {
        return new Promise(function (resolve, reject) {
            const reader = new FileReader();
            reader.onload = function () { resolve(reader.result); };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    }

    function imagePath(id) {
        return user.id + "/" + id.replace(/[^a-zA-Z0-9_-]/g, "_") + ".jpg";
    }


    // ---------- One table: download changes, then upload changes ----------
    // "kind" is "tasks" or "notes". Returns true if the list on this device changed.
    async function syncTable(kind, state) {
        const tableState = state[kind];
        const live = function () { return kind === "tasks" ? tasks : kind === "notes" ? notes : checklist; };

        // 1. Download what changed on the server since last time.
        //    (Only collected here; applied below in one go, so nothing you
        //     type while this is downloading can be overwritten.)
        const rowsById = {};
        let newest = tableState.pulledAt;
        let from = 0;
        const PAGE = 500;
        while (true) {
            let query = sb.from(kind)
                .select("id, data, deleted, updated_at")
                .order("updated_at", { ascending: true })
                .range(from, from + PAGE - 1);
            if (tableState.pulledAt) {
                query = query.gt("updated_at", new Date(new Date(tableState.pulledAt).getTime() - PULL_MARGIN_MS).toISOString());
            }
            const { data: rows, error } = await query;
            if (error) throw error;
            rows.forEach(function (row) {
                rowsById[row.id] = row;
                if (!newest || row.updated_at > newest) newest = row.updated_at;
            });
            if (rows.length < PAGE) break;
            from += PAGE;
        }

        // 2. Apply the downloaded changes to the list on this device.
        const list = live();
        let changed = false;
        Object.keys(rowsById).forEach(function (id) {
            const row = rowsById[id];
            const index = list.findIndex(function (item) { return String(item.id) === id; });
            const local = index === -1 ? null : list[index];
            const knownHash = tableState.hashes[id];
            const localChanged = local !== null && fingerprint(local) !== knownHash;

            if (row.deleted) {
                // Deleted on another device. Kept only if you edited it here meanwhile.
                if (!localChanged) {
                    if (local) { list.splice(index, 1); changed = true; }
                    delete tableState.hashes[id];
                }
            } else if (!local) {
                // New from another device (unless you just deleted it here).
                if (knownHash === undefined) {
                    list.push(row.data);
                    tableState.hashes[id] = fingerprint(row.data);
                    changed = true;
                }
            } else if (!localChanged) {
                // Here and untouched: take the server's copy.
                if (fingerprint(row.data) !== knownHash) {
                    list[index] = row.data;
                    changed = true;
                }
                tableState.hashes[id] = fingerprint(row.data);
            } else if (fingerprint(row.data) === fingerprint(local)) {
                tableState.hashes[id] = fingerprint(local);   // already the same
            }
            // else: you changed it here too → your copy wins and is uploaded below.
        });
        tableState.pulledAt = newest;
        if (changed) {
            // Save right away, so this device and the sync notes never disagree.
            if (kind === "tasks") originalSaveTasks();
            else if (kind === "notes") originalSaveNotes();
            else originalSaveChecklist();
        }

        // 3. Upload what changed on this device.
        const upserts = [];
        const seen = {};
        list.forEach(function (item) {
            const id = String(item.id);
            seen[id] = true;
            const hash = fingerprint(item);
            if (tableState.hashes[id] !== hash) {
                upserts.push({ row: { id: id, user_id: user.id, data: JSON.parse(JSON.stringify(item)), deleted: false }, hash: hash });
            }
        });
        Object.keys(tableState.hashes).forEach(function (id) {
            if (!seen[id]) {
                // Deleted on this device: tell the other devices.
                upserts.push({ row: { id: id, user_id: user.id, data: {}, deleted: true }, hash: null });
            }
        });

        for (let i = 0; i < upserts.length; i += 200) {
            const batch = upserts.slice(i, i + 200);
            const { error } = await sb.from(kind).upsert(batch.map(function (u) { return u.row; }), { onConflict: "user_id,id" });
            if (error) throw error;
            batch.forEach(function (u) {
                if (u.hash === null) delete tableState.hashes[u.row.id];
                else tableState.hashes[u.row.id] = u.hash;
            });
        }

        return changed;
    }


    // ---------- Note pictures ----------
    async function syncImages(state) {
        const ids = [];
        notes.forEach(function (note) {
            imageIdsIn(note.html || "").forEach(function (id) {
                if (ids.indexOf(id) === -1) ids.push(id);
            });
        });

        let downloaded = false;
        for (const id of ids) {
            let local = null;
            try { local = await getImage(id); } catch (error) { local = null; }

            if (local && !state.uploadedImages[id]) {
                // On this device, not on the server yet: upload it.
                const { error } = await sb.storage.from(IMAGE_BUCKET)
                    .upload(imagePath(id), dataUrlToBlob(local), { upsert: true, contentType: "image/jpeg" });
                if (error) throw error;
                state.uploadedImages[id] = true;
            } else if (!local) {
                // On the server, not on this device: download it.
                const { data, error } = await sb.storage.from(IMAGE_BUCKET).download(imagePath(id));
                if (error) continue;   // maybe still uploading from the other device
                await putImage(id, await blobToDataUrl(data));
                state.uploadedImages[id] = true;
                downloaded = true;
            }
        }
        return downloaded;
    }


    // ---------- Profile (your name + goal) ----------
    // Kept in your account's details, so it follows you to other devices.
    async function syncProfile() {
        const meta = (user && user.user_metadata) || {};
        const remote = typeof meta.name === "string" && meta.name.trim() !== ""
            ? { name: meta.name, goal: typeof meta.goal === "string" ? meta.goal : "" }
            : null;

        if (!profile && remote) {
            profile = remote;
            saveSetting(PROFILE_KEY, JSON.stringify(profile));
            renderProfile(false);
            showGreeting();
        } else if (profile && (!remote || remote.name !== profile.name || remote.goal !== profile.goal)) {
            await pushProfile();
        }
    }

    async function pushProfile() {
        if (!user) return;
        const { data, error } = await sb.auth.updateUser({
            data: { name: profile ? profile.name : null, goal: profile ? profile.goal : null }
        });
        if (!error && data && data.user) user = data.user;
    }


    // ---------- The full sync ----------
    async function syncNow() {
        if (!user) return;
        if (syncing) { syncAgain = true; return; }
        if (!navigator.onLine) { renderAccount(); return; }

        syncing = true;
        lastError = "";
        renderAccount();

        const state = loadState(user.id);
        try {
            const tasksChanged = await syncTable("tasks", state);
            const notesChanged = await syncTable("notes", state);
            saveState(state);

            // The Day Checklist (its own try: if its table isn't set up yet, the rest still syncs).
            let checklistChanged = false;
            try {
                checklistChanged = await syncTable("checklist", state);
                saveState(state);
            } catch (error) {
                console.warn("Checklist sync skipped:", error && error.message);
            }

            const picturesArrived = await syncImages(state);
            saveState(state);

            if (tasksChanged || notesChanged || checklistChanged || picturesArrived) {
                renderTasks();
                if (picturesArrived && typeof currentView !== "undefined" && currentView === "notes") renderNotes();
            }

            await syncProfile();
            lastSyncedAt = new Date();
            if (typeof scheduleReminderSync === "function") scheduleReminderSync();
        } catch (error) {
            console.warn("Sync failed:", error);
            lastError = navigator.onLine ? "تعذّرت المزامنة. سنحاول مرة أخرى بعد قليل." : "";
            saveState(state);
        } finally {
            syncing = false;
            renderAccount();
            if (syncAgain) {
                syncAgain = false;
                scheduleSync(500);
            }
        }
    }

    function scheduleSync(delay) {
        if (!user) return;
        clearTimeout(syncTimer);
        syncTimer = setTimeout(syncNow, delay === undefined ? 1500 : delay);
    }


    // ---------- Sync automatically after every save in the app ----------
    const originalSaveTasks = window.saveTasks;
    const originalSaveNotes = window.saveNotes;
    const originalSaveChecklist = window.saveChecklist;
    window.saveTasks = function () {
        originalSaveTasks();
        scheduleSync();
    };
    window.saveNotes = function () {
        originalSaveNotes();
        scheduleSync();
    };
    window.saveChecklist = function () {
        originalSaveChecklist();
        scheduleSync();
    };


    // ---------- The "Account" part of the menu ----------
    const section = document.getElementById("account-section");
    const signedOutBox = document.getElementById("account-signed-out");
    const signedInBox = document.getElementById("account-signed-in");
    const form = document.getElementById("account-form");
    const emailInput = document.getElementById("account-email");
    const passwordInput = document.getElementById("account-password");
    const signInButton = document.getElementById("account-signin");
    const signUpButton = document.getElementById("account-signup");
    const formMessage = document.getElementById("account-message");
    const emailText = document.getElementById("account-email-text");
    const statusText = document.getElementById("account-status");
    const syncButton = document.getElementById("account-sync");
    const signOutButton = document.getElementById("account-signout");
    const profileNote = document.querySelector("#menu-dialog .menu-note");

    function renderAccount() {
        if (!section) return;
        signedOutBox.hidden = user !== null;
        signedInBox.hidden = user === null;
        if (profileNote) {
            profileNote.textContent = user
                ? "ملفك ومهامك وملاحظاتك محفوظة في حسابك."
                : "يُحفظ ملفك على هذا الجهاز فقط.";
        }
        if (!user) return;

        emailText.textContent = user.email || "";
        let status;
        if (syncing) status = "جارٍ المزامنة…";
        else if (!navigator.onLine) status = "غير متصل. ستتم المزامنة عند عودة الإنترنت.";
        else if (lastError) status = lastError;
        else if (lastSyncedAt) status = "تمت المزامنة " + lastSyncedAt.toLocaleTimeString("ar", { hour: "numeric", minute: "2-digit" });
        else status = "";
        statusText.textContent = status;
        statusText.classList.toggle("is-error", !!lastError && !syncing);
        syncButton.disabled = syncing;
    }

    function friendlyError(error) {
        const message = (error && error.message) || "";
        if (/invalid login credentials/i.test(message)) return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
        if (/already registered|already exists/i.test(message)) return "هذا البريد مسجّل بالفعل. اختر «دخول».";
        if (/password should be at least|weak password/i.test(message)) return "كلمة المرور قصيرة. استخدم 8 أحرف على الأقل.";
        if (/valid email|invalid email|unable to validate email/i.test(message)) return "اكتب بريدًا إلكترونيًا صحيحًا.";
        if (/email not confirmed/i.test(message)) return "لم يتم تأكيد البريد الإلكتروني بعد.";
        if (/rate limit|too many/i.test(message)) return "محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى.";
        if (/failed to fetch|network/i.test(message)) return "لا يوجد اتصال بالإنترنت.";
        return "حدث خطأ. حاول مرة أخرى.";
    }

    function showFormMessage(text) {
        formMessage.textContent = text;
        formMessage.hidden = text === "";
    }

    async function submitAccount(mode) {
        const email = emailInput.value.trim();
        const password = passwordInput.value;
        if (email === "" || !emailInput.checkValidity()) {
            showFormMessage("اكتب بريدًا إلكترونيًا صحيحًا.");
            emailInput.focus();
            return;
        }
        if (password.length < (mode === "signup" ? 8 : 1)) {
            showFormMessage(mode === "signup" ? "كلمة المرور قصيرة. استخدم 8 أحرف على الأقل." : "اكتب كلمة المرور.");
            passwordInput.focus();
            return;
        }

        signInButton.disabled = true;
        signUpButton.disabled = true;
        showFormMessage("");
        try {
            const result = mode === "signup"
                ? await sb.auth.signUp({ email: email, password: password, options: { data: profile ? { name: profile.name, goal: profile.goal } : {} } })
                : await sb.auth.signInWithPassword({ email: email, password: password });
            if (result.error) {
                showFormMessage(friendlyError(result.error));
            } else if (!result.data.session) {
                showFormMessage("تم إنشاء الحساب. افتح بريدك الإلكتروني لتأكيده، ثم اختر «دخول».");
            } else {
                passwordInput.value = "";
                showToast(mode === "signup" ? "تم إنشاء حسابك. جارٍ رفع مهامك وملاحظاتك…" : "أهلًا بعودتك. جارٍ المزامنة…", "i-bell");
            }
        } catch (error) {
            showFormMessage(friendlyError(error));
        } finally {
            signInButton.disabled = false;
            signUpButton.disabled = false;
        }
    }

    // Removes this account's tasks, notes and pictures from this device only
    // (they stay safe in the account), so the next person starts clean.
    async function clearThisDevice() {
        const imageIds = [];
        notes.forEach(function (note) { imageIdsIn(note.html || "").forEach(function (id) { imageIds.push(id); }); });
        tasks = [];
        notes = [];
        checklist = [];
        originalSaveTasks();
        originalSaveNotes();
        originalSaveChecklist();
        try { await deleteImages(imageIds); } catch (error) { /* not important */ }
        try { localStorage.removeItem(SYNC_KEY); } catch (error) { /* not important */ }
        profile = null;
        try { localStorage.removeItem(PROFILE_KEY); } catch (error) { /* not important */ }
        renderProfile(false);
        showGreeting();
        renderTasks();
    }

    async function signOut() {
        // Upload the last changes first.
        await syncNow();
        if (lastError || !navigator.onLine) {
            if (!window.confirm("بعض التغييرات لم تُرفع إلى حسابك بعد، وستُحذف من هذا الجهاز عند الخروج. هل تريد الخروج على أي حال؟")) return;
        } else if (!window.confirm("تسجيل الخروج؟ ستبقى مهامك وملاحظاتك محفوظة في حسابك، وستُزال من هذا الجهاز.")) {
            return;
        }
        // Stop this account's reminders on this phone.
        try { await sb.rpc("sync_reminders", { items: [] }); } catch (error) { /* reminders may be off */ }
        try { localStorage.removeItem("myday-push-user"); } catch (error) { /* not important */ }
        await sb.auth.signOut();
        await clearThisDevice();
        showToast("تم تسجيل الخروج.", "i-bell");
    }

    if (section) {
        form.addEventListener("submit", function (event) {
            event.preventDefault();
            submitAccount("signin");
        });
        signUpButton.addEventListener("click", function () { submitAccount("signup"); });
        syncButton.addEventListener("click", function () { syncNow(); });
        signOutButton.addEventListener("click", function () { signOut(); });
    }

    // When you save or delete your profile in the menu, send it to your account too.
    const profileFormEl = document.getElementById("profile-form");
    const profileDeleteEl = document.getElementById("profile-delete");
    if (profileFormEl) profileFormEl.addEventListener("submit", function () { setTimeout(pushProfile, 0); });
    if (profileDeleteEl) profileDeleteEl.addEventListener("click", function () { setTimeout(pushProfile, 0); });


    // ---------- When to sync ----------
    sb.auth.onAuthStateChange(function (event, session) {
        const newUser = session ? session.user : null;
        const wasSignedIn = user !== null;
        user = newUser;
        renderAccount();
        if (user && (!wasSignedIn || event === "SIGNED_IN")) scheduleSync(0);
    });

    window.addEventListener("online", function () { renderAccount(); scheduleSync(0); });
    window.addEventListener("offline", renderAccount);
    document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "visible") scheduleSync(0);
    });
    setInterval(function () {
        if (document.visibilityState === "visible") scheduleSync(0);
    }, 60000);

    renderAccount();
})();
