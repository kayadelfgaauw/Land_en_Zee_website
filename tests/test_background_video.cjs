const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function node() {
    return {events: {}, attributes: {}, children: [],
        addEventListener(name, callback) { this.events[name] = callback; },
        setAttribute(name, value) { this.attributes[name] = value; },
        appendChild(child) { this.children.push(child); }
    };
}

function setup({desktop = false, reduced = false, saveData = false,
    effectiveType = '4g', hero = true, observer = true, language = 'nl'} = {}) {
    const section = node(), wrapper = node(), frame = node();
    const requests = [], idle = [], observers = [];
    frame.parentElement = wrapper;
    frame.closest = selector => selector === 'section' ? section : hero ? wrapper : null;
    frame.hidden = true;
    frame.dataset = {videoSrc: 'https://iframe.mediadelivery.net/embed/example?autoplay=true'};
    Object.defineProperty(frame, 'src', {set: value => requests.push(value)});
    const motion = Object.assign(node(), {matches: reduced});
    const screen = Object.assign(node(), {matches: desktop});
    const connection = Object.assign(node(), {saveData, effectiveType});
    const document = Object.assign(node(), {
        documentElement: {lang: language}, readyState: 'interactive', hidden: false,
        querySelectorAll: () => [frame], createElement: node
    });
    const window = Object.assign(node(), {
        matchMedia: query => query.includes('reduced-motion') ? motion : screen,
        requestIdleCallback: callback => idle.push(callback), setTimeout: callback => idle.push(callback)
    });
    class Observer {
        constructor(callback) { observers.push(callback); }
        observe() {}
    }
    if (observer) window.IntersectionObserver = Observer;
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/background-video.js'), 'utf8'), {
        window, document, navigator: {connection}, IntersectionObserver: observer ? Observer : undefined
    });
    document.events.DOMContentLoaded();
    return {
        frame, document, motion, requests,
        control: (hero ? section : wrapper).children[0],
        visible(value) { observers.forEach(callback => callback([{isIntersecting: value}])); },
        loaded() { window.events.load(); },
        idle() { idle.splice(0).forEach(callback => callback()); }
    };
}

test('mobile makes no player request until the visitor starts it', () => {
    const s = setup(); s.visible(true); s.loaded(); s.idle();
    assert.deepEqual(s.requests, []);
    assert.equal(s.control.textContent, 'Video starten');
    s.control.events.click();
    assert.equal(s.requests[0], s.frame.dataset.videoSrc);
    assert.equal(s.frame.hidden, false);
    assert.equal(s.control.attributes['aria-pressed'], 'true');
    s.control.events.click();
    assert.equal(s.requests.at(-1), 'about:blank');
    assert.equal(s.frame.hidden, true);
});

test('desktop starts only after load, idle and visibility', () => {
    const s = setup({desktop: true}); s.loaded(); s.idle();
    assert.deepEqual(s.requests, []);
    s.visible(true);
    assert.deepEqual(s.requests, [s.frame.dataset.videoSrc]);
    s.visible(false);
    assert.equal(s.requests.at(-1), 'about:blank');
});

test('visibility alone cannot start desktop playback before loading finishes', () => {
    const s = setup({desktop: true}); s.visible(true); s.loaded();
    assert.deepEqual(s.requests, []);
    s.idle();
    assert.equal(s.requests[0], s.frame.dataset.videoSrc);
});

test('reduced motion, data saver and slow connections remain opt-in', () => {
    for (const options of [{reduced: true}, {saveData: true}, {effectiveType: 'slow-2g'},
        {effectiveType: '2g'}, {effectiveType: '3g'}]) {
        const s = setup({desktop: true, ...options}); s.visible(true); s.loaded(); s.idle();
        assert.deepEqual(s.requests, []);
        s.control.events.click();
        assert.equal(s.requests[0], s.frame.dataset.videoSrc);
    }
});

test('gallery players stay manual on desktop as well', () => {
    const s = setup({desktop: true, hero: false}); s.visible(true); s.loaded(); s.idle();
    assert.deepEqual(s.requests, []);
    s.control.events.click();
    assert.equal(s.requests[0], s.frame.dataset.videoSrc);
    s.visible(false);
    assert.equal(s.requests.at(-1), 'about:blank');
});

test('manual stop is respected when a desktop visitor scrolls back', () => {
    const s = setup({desktop: true}); s.visible(true); s.loaded(); s.idle();
    s.control.events.click();
    const before = s.requests.length;
    s.visible(false); s.visible(true);
    assert.equal(s.requests.length, before);
    assert.equal(s.frame.hidden, true);
});

test('background tabs and changes to reduced motion stop downloads', () => {
    const s = setup({desktop: true}); s.visible(true); s.loaded(); s.idle();
    s.document.hidden = true; s.document.events.visibilitychange();
    assert.equal(s.requests.at(-1), 'about:blank');
    s.document.hidden = false; s.document.events.visibilitychange();
    assert.equal(s.requests.at(-1), s.frame.dataset.videoSrc);
    s.motion.matches = true; s.motion.events.change();
    assert.equal(s.requests.at(-1), 'about:blank');
});

test('manual controls work without IntersectionObserver', () => {
    const s = setup({desktop: true, observer: false, language: 'en'}); s.loaded(); s.idle();
    assert.deepEqual(s.requests, []);
    assert.equal(s.control.textContent, 'Start video');
    s.control.events.click();
    assert.equal(s.requests[0], s.frame.dataset.videoSrc);
});
