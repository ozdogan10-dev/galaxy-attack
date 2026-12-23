// Entry point
window.addEventListener('load', () => {
    window.game = new Game();
    window.ui = new UI();

    window.ui.showScreen('mainMenu');
    window.ui.updateStats();

    const verLabel = (typeof APP_VERSION !== 'undefined') ? `${APP_VERSION} • ${APP_BUILD_NAME}` : 'v6.1';
    const verEl = document.getElementById('app-version-tag');
    if (verEl) verEl.textContent = verLabel;

    // Register Service Worker for full offline PWA support + automatic update notification
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
        navigator.serviceWorker.register('./sw.js')
            .then((reg) => {
                window.swRegistration = reg;
                window.swReady = true;
                if (window.ui) window.ui.updateOfflineStatus(`Sürüm: ${verLabel} • Çevrimdışı HAZIR ✓`);

                // Check for updates periodically & notify user when a newer build installs
                reg.addEventListener('updatefound', () => {
                    const installing = reg.installing;
                    if (!installing) return;
                    installing.addEventListener('statechange', () => {
                        if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                            if (window.ui) window.ui.showUpdateAvailable();
                        }
                    });
                });

                // Actively ping GitHub Pages for a newer sw.js on launch
                reg.update().catch(() => {});
            })
            .catch((err) => {
                console.warn('SW registration skipped:', err);
            });
    }

    console.log('Pixel Galaxy Defender initialized:', verLabel);
});
