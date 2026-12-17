#!/usr/bin/env python3
"""Checks the site before you push it.

Usage: python3 scripts/check-site.py

- Every link to a file of this site leads to a file, with the same capitals
  (GitHub Pages tells capitals apart, macOS does not), and every #section exists.
- Every redirect in 404/redirects.js leads to a file, and nothing is left at
  its old address, where it would hide the redirect.
- The menu is the same on every page that has one.

Prints one line per problem and a summary, and exits with status 1 if there is
a problem.
"""

import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

ROOT = Path(__file__).resolve().parent.parent
LINK_ATTRIBUTES = {"href", "src", "data-audio"}

# the address of every file, and of every folder with an index.html
FILES = {"/" + path.relative_to(ROOT).as_posix() for path in ROOT.rglob("*") if path.is_file()}
ADDRESSES = FILES | {file.removesuffix("index.html") for file in FILES if file.endswith("/index.html")}


class Page(HTMLParser):
    """The links and the section ids of one HTML file."""

    def __init__(self, file):
        super().__init__()
        self.links = []
        self.ids = set()
        self.text = (ROOT / file.lstrip("/")).read_text(encoding="utf-8")
        self.feed(self.text)

    def handle_starttag(self, tag, attributes):
        for name, value in attributes:
            if name in LINK_ATTRIBUTES and value:
                self.links.append(value)
            if name == "id":
                self.ids.add(value)


def link_problems(pages):
    for file, page in pages.items():
        for link in page.links:
            target = urlsplit(urljoin(file, link))
            if target.scheme or target.netloc:
                continue
            address = unquote(target.path)
            target_page = pages.get(address + "index.html" if address.endswith("/") else address)
            if address not in ADDRESSES:
                yield f"{file}: {link} does not exist"
            elif target.fragment and target_page and target.fragment not in target_page.ids:
                yield f"{file}: {link} names a section that does not exist"


def redirect_problems():
    source = (ROOT / "404/redirects.js").read_text(encoding="utf-8")
    for old, new in re.findall(r"'(/[^']*)': '(/[^']*)'", source):
        if new not in ADDRESSES:
            yield f"404/redirects.js: {new} does not exist"
        if any(file.startswith(old) for file in FILES):
            yield f"404/redirects.js: there is still a file at the old address {old}"


def menu_problems(pages):
    menus = {}
    for file, page in pages.items():
        menu = re.search(r'<nav class="site-nav".*?</nav>', page.text, re.DOTALL)
        if menu:
            menus[file] = menu[0].replace(' aria-current="page"', "")
    for file, menu in menus.items():
        if menu != menus["/index.html"]:
            yield f"{file}: the menu differs from the one in /index.html"


def main():
    pages = {file: Page(file) for file in sorted(FILES) if file.endswith(".html")}
    problems = [*link_problems(pages), *redirect_problems(), *menu_problems(pages)]
    for problem in problems:
        print(problem)
    print(f"{len(pages)} pages checked, {len(problems)} problems")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
