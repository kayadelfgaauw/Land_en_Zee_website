// Keep the poster visible while the page loads. Mobile and data-saving visitors
// choose playback themselves; desktop backgrounds start only when visible/idle.
document.addEventListener('DOMContentLoaded', function () {
    var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var desktop = window.matchMedia('(min-width: 769px) and (hover: hover) and (pointer: fine)');
    var connection = navigator.connection;
    var language = document.documentElement.lang;
    var labels = language === 'en' ? ['Start video', 'Stop video'] : ['Video starten', 'Video stoppen'];
    var ready = false;
    var updates = [];

    function allowAutomaticPlayback() {
        return desktop.matches && !motion.matches && !document.hidden
            && !(connection && (connection.saveData || /^(slow-)?[23]g$/.test(connection.effectiveType)));
    }

    document.querySelectorAll('iframe[data-video-src]').forEach(function (frame, index) {
        var hero = frame.closest('.hero-video-wrapper');
        var container = hero ? frame.closest('section') : frame.parentElement;
        var control = document.createElement('button');
        var visible = false;
        var playing = false;
        var chosen = false;
        control.type = 'button';
        control.className = hero ? 'hero-video-control' : 'media-video-control';
        frame.id = frame.id || 'site-video-' + index;
        control.setAttribute('aria-controls', frame.id);

        function setPlaying(next) {
            if (next !== playing) {
                playing = next;
                frame.hidden = !next;
                frame.src = next ? frame.dataset.videoSrc : 'about:blank';
            }
            control.textContent = labels[next ? 1 : 0];
            control.setAttribute('aria-pressed', String(next));
        }

        function update() {
            if (!visible || document.hidden) setPlaying(false);
            else if (!chosen) setPlaying(Boolean(hero) && ready && allowAutomaticPlayback());
        }

        control.addEventListener('click', function () {
            chosen = true;
            setPlaying(!playing);
        });
        container.appendChild(control);
        setPlaying(false);
        if ('IntersectionObserver' in window) {
            var observer = new IntersectionObserver(function (entries) {
                visible = entries[0].isIntersecting;
                update();
            }, {threshold: 0.1});
            observer.observe(frame.parentElement);
        }
        // Without IntersectionObserver, keep manual playback as a safe fallback.
        updates.push(update);
        motion.addEventListener('change', function () {
            if (motion.matches) setPlaying(false);
            else update();
        });
        if (connection && connection.addEventListener) {
            connection.addEventListener('change', function () {
                if (!allowAutomaticPlayback()) setPlaying(false);
                else update();
            });
        }
    });

    function updateAll() { updates.forEach(function (update) { update(); }); }
    function afterLoad() {
        function start() { ready = true; updateAll(); }
        if ('requestIdleCallback' in window) window.requestIdleCallback(start, {timeout: 1500});
        else window.setTimeout(start, 200);
    }
    desktop.addEventListener('change', updateAll);
    document.addEventListener('visibilitychange', updateAll);
    if (document.readyState === 'complete') afterLoad();
    else window.addEventListener('load', afterLoad, {once: true});
});
