/* theez.top — light OS-style homepage */
(function () {
    'use strict';

    var root = document.documentElement;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var navbar = document.getElementById('navbar');
    var menuToggle = document.getElementById('menuToggle');
    var navLinks = document.getElementById('navLinks');
    var modals = Array.prototype.slice.call(document.querySelectorAll('.modal'));
    var lastFocus = null;

    /* ---------- mobile navigation ---------- */
    function setMenu(open) {
        if (!menuToggle || !navLinks) return;
        navLinks.classList.toggle('open', open);
        menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        menuToggle.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
    }
    if (menuToggle && navLinks) {
        menuToggle.addEventListener('click', function (event) {
            event.stopPropagation();
            setMenu(!navLinks.classList.contains('open'));
        });
        navLinks.addEventListener('click', function (event) {
            var target = event.target;
            if (target && target.closest && target.closest('a')) setMenu(false);
        });
        document.addEventListener('click', function (event) {
            if (!navLinks.classList.contains('open')) return;
            if (navLinks.contains(event.target) || menuToggle.contains(event.target)) return;
            setMenu(false);
        });
        var wide = window.matchMedia('(min-width: 861px)');
        function onWide(event) { if (event.matches) setMenu(false); }
        if (wide.addEventListener) wide.addEventListener('change', onWide);
        else if (wide.addListener) wide.addListener(onWide);
    }

    /* ---------- navbar background ---------- */
    var ticking = false;
    function paintNav() {
        if (navbar) navbar.classList.toggle('is-scrolled', (window.scrollY || window.pageYOffset || 0) > 8);
        ticking = false;
    }
    window.addEventListener('scroll', function () {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(paintNav);
    }, { passive: true });
    paintNav();

    /* ---------- project tabs ---------- */
    var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
    var panels = Array.prototype.slice.call(document.querySelectorAll('[data-panel]'));
    function selectTab(tab, focus) {
        if (!tab) return;
        var name = tab.getAttribute('data-project');
        tabs.forEach(function (item) {
            var on = item === tab;
            item.classList.toggle('is-active', on);
            item.setAttribute('aria-selected', on ? 'true' : 'false');
            item.setAttribute('tabindex', on ? '0' : '-1');
        });
        panels.forEach(function (panel) {
            panel.hidden = panel.getAttribute('data-panel') !== name;
        });
        if (focus) tab.focus();
    }
    tabs.forEach(function (tab, index) {
        tab.addEventListener('click', function () { selectTab(tab, false); });
        tab.addEventListener('keydown', function (event) {
            var next = null;
            if (event.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
            else if (event.key === 'ArrowLeft') next = tabs[(index - 1 + tabs.length) % tabs.length];
            else if (event.key === 'Home') next = tabs[0];
            else if (event.key === 'End') next = tabs[tabs.length - 1];
            if (!next) return;
            event.preventDefault();
            selectTab(next, true);
        });
    });

    /* ---------- scroll reveal ---------- */
    var revealSelectors = [
        '.section-title', '.showcase', '.more-projects', '.update-list',
        '.radio-feature', '.app-row', '.subhead', '.gallery',
        '.about-text', '.stats-card', '.platforms', '.contact-grid', '.app-grid'
    ];
    var reveals = Array.prototype.slice.call(document.querySelectorAll(revealSelectors.join(',')));
    reveals.forEach(function (element) { element.classList.add('reveal'); });
    if (reveals.length) {
        if ('IntersectionObserver' in window && !reduce) {
            var revealObserver = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add('in');
                    revealObserver.unobserve(entry.target);
                });
            }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
            reveals.forEach(function (element) { revealObserver.observe(element); });
        } else {
            reveals.forEach(function (element) { element.classList.add('in'); });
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

    if (root) root.classList.add('ready');
})();
