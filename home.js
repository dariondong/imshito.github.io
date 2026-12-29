/* theez.top — 2026-12 */
(function () {
    'use strict';

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var menuBtn = document.getElementById('menuBtn');
    var siteNav = document.getElementById('siteNav');
    var modals = Array.prototype.slice.call(document.querySelectorAll('.modal'));
    var lastFocus = null;

    /* ---------- mobile menu ---------- */
    function setMenu(open) {
        if (!menuBtn || !siteNav) return;
        siteNav.classList.toggle('open', open);
        document.body.classList.toggle('menu-open', open);
        menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        menuBtn.setAttribute('aria-label', open ? '关闭菜单' : '菜单');
    }
    if (menuBtn && siteNav) {
        menuBtn.addEventListener('click', function (event) {
            event.stopPropagation();
            setMenu(!siteNav.classList.contains('open'));
        });
        siteNav.addEventListener('click', function (event) {
            var target = event.target;
            if (target && target.closest && target.closest('a')) setMenu(false);
        });
        document.addEventListener('click', function (event) {
            if (!siteNav.classList.contains('open')) return;
            if (siteNav.contains(event.target) || menuBtn.contains(event.target)) return;
            setMenu(false);
        });
        var wide = window.matchMedia('(min-width: 901px)');
        function onWide(event) { if (event.matches) setMenu(false); }
        if (wide.addEventListener) wide.addEventListener('change', onWide);
        else if (wide.addListener) wide.addListener(onWide);
    }

    /* ---------- sticky project story ---------- */
    var storyItems = Array.prototype.slice.call(document.querySelectorAll('.story-item'));
    var storyPhones = Array.prototype.slice.call(document.querySelectorAll('.story-phone'));
    function setStory(index) {
        storyPhones.forEach(function (phone, i) {
            phone.classList.toggle('is-active', i === index);
        });
    }
    if (storyItems.length && storyPhones.length) {
        if ('IntersectionObserver' in window) {
            var storyObserver = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (!entry.isIntersecting) return;
                    setStory(storyItems.indexOf(entry.target));
                });
            }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
            storyItems.forEach(function (item) { storyObserver.observe(item); });
        } else {
            setStory(0);
        }
    }

    /* ---------- APRSLocus packet telemetry ---------- */
    var telemetryRoot = document.getElementById('heroTelemetry');
    var telemetryValue = document.getElementById('telemetryPackets');
    var telemetryRate = document.getElementById('telemetryRate');
    if (telemetryRoot && telemetryValue) {
        function digitsOnly(value) {
            return String(value == null ? '' : value).replace(/[^0-9]/g, '');
        }
        function formatCount(value) {
            return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        }
        var telemetryPackets = parseInt(digitsOnly(telemetryRoot.getAttribute('data-packets')), 10);
        var telemetryPerMinute = parseInt(digitsOnly(telemetryRoot.getAttribute('data-rate')), 10);
        var telemetryBase = Date.parse(telemetryRoot.getAttribute('data-updated') || '');
        if (!isFinite(telemetryPackets)) telemetryPackets = 0;
        if (!isFinite(telemetryPerMinute)) telemetryPerMinute = 0;
        if (!isFinite(telemetryBase)) telemetryBase = Date.now();
        var telemetryShown = null;

        function telemetryTick() {
            var now = Date.now();
            if (now < telemetryBase) telemetryBase = now;
            var live = telemetryPackets + Math.floor(((now - telemetryBase) / 60000) * telemetryPerMinute);
            if (live !== telemetryShown) {
                telemetryValue.textContent = formatCount(live);
                telemetryShown = live;
            }
        }

        var statsUrl = telemetryRoot.getAttribute('data-stats');
        if (window.fetch && statsUrl) {
            fetch(statsUrl, { cache: 'no-store' })
                .then(function (response) { return response.ok ? response.json() : null; })
                .then(function (data) {
                    if (!data) return;
                    if (typeof data.packets === 'number') telemetryPackets = data.packets;
                    if (typeof data.packetsPerMinute === 'number') {
                        telemetryPerMinute = data.packetsPerMinute;
                        if (telemetryRate) telemetryRate.textContent = String(data.packetsPerMinute);
                    }
                    var updated = Date.parse(data.updatedIso || '');
                    if (updated) telemetryBase = updated;
                    telemetryShown = null;
                    telemetryTick();
                })
                .catch(function () {});
        }
        telemetryTick();
        setInterval(telemetryTick, 1000);
    }

    /* ---------- subtle reveal ---------- */
    var revealNodes = Array.prototype.slice.call(document.querySelectorAll(
        '.section-head, .about-grid, .work-grid, .index, .radio-grid, .photo-grid, .journal-grid, .footer-top, .footer-columns'
    ));
    revealNodes.forEach(function (node) { node.classList.add('reveal'); });
    if (revealNodes.length) {
        if ('IntersectionObserver' in window && !reduce) {
            var revealObserver = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add('in');
                    revealObserver.unobserve(entry.target);
                });
            }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
            revealNodes.forEach(function (node) { revealObserver.observe(node); });
        } else {
            revealNodes.forEach(function (node) { node.classList.add('in'); });
        }
    }

    /* ---------- modals ---------- */
    function anyModalOpen() {
        return modals.some(function (modal) { return modal.classList.contains('show'); });
    }
    function openModal(id) {
        var modal = document.getElementById(id);
        if (!modal) return;
        lastFocus = document.activeElement;
        modals.forEach(function (item) {
            item.classList.remove('show');
            item.setAttribute('aria-hidden', 'true');
        });
        modal.classList.add('show');
        modal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('modal-open');
        var close = modal.querySelector('.modal-close');
        if (close) close.focus();
    }
    function closeModals() {
        if (!anyModalOpen()) return;
        modals.forEach(function (modal) {
            modal.classList.remove('show');
            modal.setAttribute('aria-hidden', 'true');
        });
        document.body.classList.remove('modal-open');
        if (lastFocus && lastFocus.focus) lastFocus.focus();
        lastFocus = null;
    }

    Array.prototype.forEach.call(document.querySelectorAll('[data-wechat]'), function (button) {
        button.addEventListener('click', function (event) {
            event.preventDefault();
            openModal('wechatModal');
        });
    });

    var photoImg = document.getElementById('photoModalImg');
    var photoCaption = document.getElementById('photoCaption');
    Array.prototype.forEach.call(document.querySelectorAll('[data-photo]'), function (button) {
        button.addEventListener('click', function () {
            var src = button.getAttribute('data-photo');
            var caption = button.getAttribute('data-caption') || '';
            if (photoImg) {
                photoImg.src = src;
                photoImg.alt = caption;
            }
            if (photoCaption) photoCaption.textContent = caption;
            openModal('photoModal');
        });
    });

    modals.forEach(function (modal) {
        modal.addEventListener('click', function (event) {
            if (event.target === modal) closeModals();
        });
        Array.prototype.forEach.call(modal.querySelectorAll('[data-close-modal]'), function (button) {
            button.addEventListener('click', closeModals);
        });
    });

    document.addEventListener('keydown', function (event) {
        if (event.key !== 'Escape') return;
        if (anyModalOpen()) closeModals();
        else setMenu(false);
    });
})();
