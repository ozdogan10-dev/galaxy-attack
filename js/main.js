// Entry point
window.addEventListener('load', () => {
    window.game = new Game();
    window.ui = new UI();

    window.ui.showScreen('mainMenu');
    window.ui.updateStats();

    // Register Service Worker for full offline PWA support on iOS & Android
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
        navigator.serviceWorker.register('./sw.js')
            .then((reg) => {
                window.swReady = true;
                if (window.ui) window.ui.updateOfflineStatus('Çevrimdışı Önbellek: HAZIR ✓');
                console.log('Service Worker registered:', reg.scope);
            })
            .catch((err) => {
                console.warn('SW registration skipped:', err);
            });
    }

    console.log('Pixel Galaxy Defender initialized.');
});
