/*
 * Background coordinator for FurAffinity Previewer.
 */

var pendingTabs = new Map();

function closeTab(tabId) {
    if (typeof tabId === 'number') {
        browser.tabs.remove(tabId).catch(function () {});
    }
}

function sendResult(entry, imageUrl, error) {
    browser.tabs.sendMessage(entry.sourceTabId, {
        type: 'fap-preview-result',
        requestId: entry.requestId,
        imageUrl: imageUrl || null,
        error: error || null
    }).catch(function (ex) {
        console.error('FAP: Could not return preview result:', ex);
    }).finally(function () {
        closeTab(entry.artworkTabId);
    });
}

browser.runtime.onMessage.addListener(function (message, sender) {
    if (!message) return;

    // The gallery page asks us to open an artwork page.
    if (message.type === 'fap-open-artwork') {
        var sourceTabId = sender.tab && sender.tab.id;

        if (typeof sourceTabId !== 'number') {
            return Promise.resolve({
                ok: false,
                error: 'Could not identify the gallery tab.'
            });
        }

        var artworkUrl;

        try {
            artworkUrl = new URL(message.artworkUrl);
        } catch (ex) {
            return Promise.resolve({
                ok: false,
                error: 'Invalid artwork URL.'
            });
        }

        if (
            !/(^|\.)furaffinity\.net$/i.test(artworkUrl.hostname) ||
            !/^\/view\/\d+\/?$/.test(artworkUrl.pathname)
        ) {
            return Promise.resolve({
                ok: false,
                error: 'Not a valid Fur Affinity artwork page.'
            });
        }

        return browser.tabs.create({
            url: artworkUrl.href,
            active: false
        }).then(function (tab) {
            if (typeof tab.id !== 'number') {
                return {
                    ok: false,
                    error: 'Could not create the artwork tab.'
                };
            }

            var entry = {
                sourceTabId: sourceTabId,
                artworkTabId: tab.id,
                requestId: message.requestId
            };

            pendingTabs.set(tab.id, entry);

            // Prevent an artwork tab from remaining open indefinitely.
            entry.timer = setTimeout(function () {
                if (!pendingTabs.has(tab.id)) return;

                pendingTabs.delete(tab.id);

                sendResult(
                    entry,
                    null,
                    'Timed out waiting for the artwork page.'
                );
            }, 30000);

            return { ok: true };
        }).catch(function (ex) {
            return {
                ok: false,
                error: 'Could not open artwork page: ' + ex.message
            };
        });
    }

    // An artwork page has reported its Download URL.
    if (message.type === 'fap-artwork-result') {
        var artworkTabId = sender.tab && sender.tab.id;
        var entry = pendingTabs.get(artworkTabId);

        if (!entry) return;

        pendingTabs.delete(artworkTabId);
        clearTimeout(entry.timer);

        sendResult(entry, message.imageUrl, message.error);
    }
});