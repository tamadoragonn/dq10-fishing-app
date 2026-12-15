// DQ10 釣りの冒険手帳
// Service Worker v2

const CACHE_NAME = "putaro-fishing-v2";

const FILES_TO_CACHE = [
    "./",
    "./index.html",
    "./manifest.webmanifest",
    "./icon-192.png",
    "./icon-512.png"
];

// インストール時
self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(FILES_TO_CACHE))
            .then(() => self.skipWaiting())
    );
});

// 更新時に古いキャッシュを削除
self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys
                    .filter((key) =>
                        key.startsWith("putaro-fishing-") &&
                        key !== CACHE_NAME
                    )
                    .map((key) => caches.delete(key))
            );
        }).then(() => self.clients.claim())
    );
});

// オンラインでは最新版を優先
// オフラインでは保存済みデータを使用
self.addEventListener("fetch", (event) => {

    if (event.request.method !== "GET") {
        return;
    }

    const url = new URL(event.request.url);

    // 自分のサイト内のファイルだけ処理
    if (url.origin !== self.location.origin) {
        return;
    }

    event.respondWith(
        fetch(event.request)
            .then((response) => {

                if (response.ok) {
                    const copy = response.clone();

                    event.waitUntil(
                        caches.open(CACHE_NAME)
                            .then((cache) =>
                                cache.put(event.request, copy)
                            )
                    );
                }

                return response;
            })
            .catch(async () => {

                const cached = await caches.match(event.request);

                if (cached) {
                    return cached;
                }

                // オフライン時の画面表示
                if (event.request.mode === "navigate") {
                    const fallback = await caches.match("./index.html");

                    if (fallback) {
                        return fallback;
                    }
                }

                return Response.error();
            })
    );
});
