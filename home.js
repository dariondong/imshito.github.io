(function () {
    'use strict';

    var body = document.body;
    var menuBtn = document.getElementById('menuBtn');
    var siteNav = document.getElementById('siteNav');
    var utcClock = document.getElementById('utcClock');
    var statsRoot = document.getElementById('aprslocusStats');

    function closeMenu() {
        if (!menuBtn || !siteNav) return;
        body.classList.remove('menu-open');
        menuBtn.setAttribute('aria-expanded', 'false');
    }

    function openMenu() {
        if (!menuBtn || !siteNav) return;
        body.classList.add('menu-open');
        menuBtn.setAttribute('aria-expanded', 'true');
    }

    if (menuBtn && siteNav) {
        menuBtn.addEventListener('click', function () {
            if (body.classList.contains('menu-open')) {
                closeMenu();
            } else {
                openMenu();
            }
        });

        siteNav.addEventListener('click', function (event) {
            if (event.target.closest('a')) closeMenu();
        });
    }

    function tickClock() {
        if (!utcClock) return;
        var now = new Date();
        var text = now.toISOString().slice(11, 19);
        utcClock.textContent = 'UTC ' + text;
    }

    tickClock();
    window.setInterval(tickClock, 1000);

    function formatNumber(value) {
        return Math.max(0, Math.round(value)).toLocaleString('en-US');
    }

    function updateTelemetry(packets, rate, updatedIso) {
        if (!statsRoot) return;
        var packetsEl = document.getElementById('aprsPackets');
        var rateEl = document.getElementById('aprsRate');
        var updated = Date.parse(updatedIso);
        var elapsedMinutes = 0;

        if (!isNaN(updated)) {
            elapsedMinutes = Math.max(0, (Date.now() - updated) / 60000);
        }

        var projected = packets + (elapsedMinutes * rate);

        if (packetsEl) packetsEl.textContent = formatNumber(projected);
        if (rateEl) rateEl.textContent = String(Math.max(0, Math.round(rate)));
    }

    function readTelemetry() {
        if (!statsRoot) return;

        var fallbackPackets = Number(statsRoot.getAttribute('data-packets')) || 0;
        var fallbackRate = Number(statsRoot.getAttribute('data-rate')) || 0;
        var fallbackUpdated = statsRoot.getAttribute('data-updated') || '';

        updateTelemetry(fallbackPackets, fallbackRate, fallbackUpdated);

        var endpoint = statsRoot.getAttribute('data-stats');
        if (!endpoint || !window.fetch) return;

        fetch(endpoint, { cache: 'no-store' })
            .then(function (response) {
                if (!response.ok) throw new Error('stats request failed');
                return response.json();
            })
            .then(function (data) {
                var packets = Number(data.packets);
                var rate = Number(data.packetsPerMinute);
                var updated = data.updatedIso || fallbackUpdated;

                if (!isFinite(packets) || !isFinite(rate)) return;
                fallbackPackets = packets;
                fallbackRate = rate;
                fallbackUpdated = updated;
                updateTelemetry(packets, rate, updated);
            })
            .catch(function () {
                /* Keep the static values from the markup. */
            });

        window.setInterval(function () {
            updateTelemetry(fallbackPackets, fallbackRate, fallbackUpdated);
        }, 30000);
    }

    readTelemetry();

    var openModal = null;
    var lastFocused = null;
    var wechatModal = document.getElementById('wechatModal');
    var photoModal = document.getElementById('photoModal');
    var photoModalImg = document.getElementById('photoModalImg');
    var photoCaption = document.getElementById('photoCaption');

    function showModal(modal, trigger) {
        if (!modal) return;
        lastFocused = trigger || document.activeElement;
        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
        body.classList.add('modal-open');
        openModal = modal;

        var closeButton = modal.querySelector('.modal-close');
        if (closeButton) closeButton.focus();
    }

    function closeModal() {
        if (!openModal) return;
        openModal.classList.remove('is-open');
        openModal.setAttribute('aria-hidden', 'true');
        body.classList.remove('modal-open');
        openModal = null;
        if (lastFocused && typeof lastFocused.focus === 'function') {
            lastFocused.focus();
        }
    }

    document.querySelectorAll('[data-wechat]').forEach(function (button) {
        button.addEventListener('click', function () {
            showModal(wechatModal, button);
        });
    });

    document.querySelectorAll('.photo[data-photo]').forEach(function (button) {
        button.addEventListener('click', function () {
            var source = button.getAttribute('data-photo');
            if (!photoModal || !photoModalImg) return;
            photoModalImg.src = source;
            photoModalImg.alt = button.getAttribute('data-caption') || '';
            if (photoCaption) {
                photoCaption.textContent = button.getAttribute('data-caption') || '';
            }
            showModal(photoModal, button);
        });
    });

    [wechatModal, photoModal].forEach(function (modal) {
        if (!modal) return;
        modal.querySelectorAll('[data-close-modal]').forEach(function (button) {
            button.addEventListener('click', closeModal);
        });
        modal.addEventListener('click', function (event) {
            if (event.target === modal) closeModal();
        });
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
            if (openModal) {
                closeModal();
            } else {
                closeMenu();
            }
        }
    });
})();
