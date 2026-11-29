var hoverDelayInput = document.getElementById('hoverDelay');
var saveButton = document.getElementById('save');
var status = document.getElementById('status');

// Load the saved setting when the options page opens.
browser.storage.local.get('hoverDelaySeconds').then(function(settings) {
    var delay = Number(settings.hoverDelaySeconds);

    if (!Number.isFinite(delay)) {
        delay = 0;
    }

    hoverDelayInput.value = Math.min(30, Math.max(0, delay));
});

// Save the setting.
saveButton.addEventListener('click', function() {
    var delay = Number(hoverDelayInput.value);

    if (!Number.isFinite(delay)) {
        delay = 0;
    }

    delay = Math.min(30, Math.max(0, delay));

    browser.storage.local.set({
        hoverDelaySeconds: delay
    }).then(function() {
        hoverDelayInput.value = delay;
        status.textContent = 'Settings saved!';

        setTimeout(function() {
            status.textContent = '';
        }, 2000);
    }).catch(function(error) {
        status.textContent = 'Error saving settings.';
        console.error(error);
    });
});