"""Check font hints, local deferred assets and opt-in embedded players."""
from html.parser import HTMLParser
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from site_urls import ROOT, html_files


class Elements(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.tags = []
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))


class LoadingPolicyTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pages = [(p, Elements(p.read_text()).tags) for p in html_files() if 'js/main.js' in p.read_text()]

    def test_fonts_are_preloaded_once_with_matching_crossorigin_mode(self):
        for page, tags in self.pages:
            hints = [a for t, a in tags if t == 'link' and a.get('as') == 'font']
            with self.subTest(page=page):
                self.assertEqual(len(hints), 2)
                for hint in hints:
                    self.assertEqual(hint['rel'], 'preload')
                    self.assertEqual(hint['crossorigin'], 'anonymous')
                    self.assertEqual(hint['type'], 'font/woff2')
                    self.assertTrue((page.parent / hint['href']).is_file())

    def test_local_scroll_library_and_main_script_are_deferred_in_order(self):
        for page, tags in self.pages:
            scripts = [a for t, a in tags if t == 'script' and a.get('src')]
            with self.subTest(page=page):
                self.assertFalse(any('unpkg.com' in a['src'] for a in scripts))
                local = [a for a in scripts if a['src'].endswith(('js/main.js', 'js/vendor/lenis-1.1.18.min.js'))]
                # The booking pages already use native scrolling and need no
                # Lenis download; other pages keep the library before main.
                self.assertIn(len(local), (1, 2))
                self.assertTrue(local[-1]['src'].endswith('main.js'))
                if len(local) == 2:
                    self.assertTrue(local[0]['src'].endswith('lenis-1.1.18.min.js'))
                for script in local:
                    self.assertIn('defer', script)
                    self.assertTrue((page.parent / script['src']).is_file())

    def test_chat_stays_configured_and_has_lower_priority(self):
        for page, tags in self.pages:
            for tag, attrs in tags:
                if tag == 'script' and 'webchat.runnr.ai' in attrs.get('src', ''):
                    with self.subTest(page=page):
                        self.assertIn('async', attrs)
                        self.assertNotIn('defer', attrs)
                        self.assertEqual(attrs['fetchpriority'], 'low')
                        self.assertEqual(attrs['data-widget'], 'chat')

    def test_players_have_no_initial_network_source_and_keep_a_poster(self):
        frames = 0
        for page, tags in self.pages:
            players = [a for t, a in tags if t == 'iframe' and 'mediadelivery.net' in a.get('src', a.get('data-video-src', ''))]
            if not players:
                continue
            scripts = [a['src'] for t, a in tags if t == 'script' and a.get('src')]
            self.assertTrue(any(s.endswith('js/background-video.js') for s in scripts), page)
            posters = [a for t, a in tags if t == 'img' and a.get('class') in {'hero-video-poster', 'media-video-poster'}]
            self.assertEqual(len(posters), len(players), page)
            for frame in players:
                frames += 1
                self.assertIn('hidden', frame, page)
                self.assertNotIn('src', frame, page)
                self.assertTrue(frame.get('title'), page)
        self.assertEqual(frames, 15)


if __name__ == '__main__':
    unittest.main()
