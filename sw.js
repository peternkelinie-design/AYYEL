/*
  sw.js — the "service worker".

  This small script runs in the background, separate from the page.
  Its job: keep a copy of MYDAY's files, so the app still opens
  when there is no internet.

  Strategy: "network first".
    - Online:  get the newest file from the internet, and save a copy.
    - Offline: use the saved copy.
  This way, when you change your code, you always see the new version.
*/

// Change this name if you ever want to throw away all old copies.
// (Bumped for the AYYEL redesign, so phones download the new look.)
const CACHE_NAME = "ayyel-v33";

// A separate box for the Google fonts (Cairo + Inter), so they also work offline.
const FONT_CACHE = "ayyel-fonts";

// The files the app needs to work
const APP_FILES = [
    "./",
    "./index.html",
    "./style.css",
    "./script.js",
    "./supabase.js",
    "./sync.js",
    "./manifest.webmanifest",
    "./icon.svg",
    "./logo-mark.svg",
    "./icon-192.png",
    "./icon-512.png",
    "./apple-touch-icon.png"
];

// 1. "install": runs once, when the browser first sees this service worker.
//    We save a copy of every app file.
self.addEventListener("install", function (event) {
    event.waitUntil(
        caches.open(CACHE_NAME).then(function (cache) {
            return cache.addAll(APP_FILES);
        })
    );
    self.skipWaiting(); // start working right away
});

// 2. "activate": delete copies saved under an OLD cache name.
self.addEventListener("activate", function (event) {
    event.waitUntil(
        caches.keys().then(function (names) {
            return Promise.all(
                names
                    .filter(function (name) { return name !== CACHE_NAME && name !== FONT_CACHE; })
                    .map(function (name) { return caches.delete(name); })
            );
        })
    );
    self.clients.claim(); // take control of open pages right away
});

// 3. "fetch": runs every time the page asks for a file.
self.addEventListener("fetch", function (event) {
    const request = event.request;

    if (request.method !== "GET") return;

    // "Add to Calendar" (Apple): the app asks for "ayyel-event.ics?d=<the event>".
    // There is no such file on GitHub: we build it right here, and send it back
    // as a real calendar file. iPhones then show their "Add to Calendar" screen.
    const url = new URL(request.url);
    if (url.origin === self.location.origin && url.pathname.endsWith("/ayyel-event.ics")) {
        const calendarText = url.searchParams.get("d") || "";
        event.respondWith(new Response(calendarText, {
            headers: {
                "Content-Type": "text/calendar; charset=utf-8",
                "Content-Disposition": 'inline; filename="ayyel-task.ics"',
                "Cache-Control": "no-store"
            }
        }));
        return;
    }

    // Google fonts: "cache first". Font files never change, so once saved we reuse them.
    const host = new URL(request.url).hostname;
    if (host === "fonts.googleapis.com" || host === "fonts.gstatic.com") {
        event.respondWith(
            caches.open(FONT_CACHE).then(function (cache) {
                return cache.match(request).then(function (saved) {
                    if (saved) return saved;
                    return fetch(request).then(function (response) {
                        cache.put(request, response.clone());
                        return response;
                    });
                });
            })
        );
        return;
    }

    // Anything else from another website: leave it alone
    if (new URL(request.url).origin !== self.location.origin) return;

    // cache: "no-cache" = always ask GitHub "is there a newer file?" instead of
    // reusing the browser's short-term copy (GitHub lets browsers keep files ~10 minutes).
    event.respondWith(
        fetch(request.url, { cache: "no-cache", credentials: "same-origin" })
            .then(function (response) {
                // Online: save a fresh copy, then use it
                const copy = response.clone();
                caches.open(CACHE_NAME).then(function (cache) {
                    cache.put(request, copy);
                });
                return response;
            })
            .catch(function () {
                // Offline: use the saved copy (or the main page as a last resort)
                return caches.match(request).then(function (saved) {
                    return saved || caches.match("./index.html");
                });
            })
    );
});

// 4. A reminder sent by the server (Supabase): show it, even when AYYEL is closed.
self.addEventListener("push", function (event) {
    let data = {};
    try {
        data = event.data ? event.data.json() : {};
    } catch (error) {
        data = { body: event.data ? event.data.text() : "" };
    }
    event.waitUntil(
        // Only the task itself: the server sends the task in "body", and we show it
        // as the title, with nothing under it (no "تذكير من أيّل").
        self.registration.showNotification(data.body || data.title || "أيّل", {
            tag: data.tag || "ayyel",
            icon: "icon-192.png",
            badge: "icon-192.png",
            dir: "auto",
            data: { url: data.url || "./" }
        })
    );
});

// 5. When you click a reminder notification, open (or focus) AYYEL.
self.addEventListener("notificationclick", function (event) {
    event.notification.close();
    event.waitUntil(
        self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (openWindows) {
            if (openWindows.length > 0) {
                return openWindows[0].focus();
            }
            return self.clients.openWindow("./");
        })
    );
});
