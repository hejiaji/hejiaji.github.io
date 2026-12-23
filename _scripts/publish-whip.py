#!/usr/bin/env python3
"""Publish committed Whip NS changes to GitHub Pages on origin/master."""

import argparse
from pathlib import Path
import re
import subprocess
import sys


ROOT = Path(__file__).resolve().parents[1]
WORKER = "whip/sw.js"
VERSION = re.compile(r'^const version = "(\d+(?:\.\d+\.\d+)?)";$', re.MULTILINE)


def git(*args):
    # Use the macOS Git installation with its configured Keychain helper.
    binary = "/usr/bin/git" if sys.platform == "darwin" else "git"
    return subprocess.check_output([binary, *args], cwd=ROOT, text=True).strip()


def version(source):
    match = VERSION.search(source)
    if not match:
        sys.exit("Cannot find the Whip NS version in " + WORKER)
    return match[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true",
                        help="Preview local changes against origin/master without fetching or writing.")
    args = parser.parse_args()
    if git("branch", "--show-current") != "master":
        sys.exit("Publish Whip NS from master.")
    if not args.dry_run:
        if git("status", "--porcelain", "--", "whip"):
            sys.exit("Commit your Whip NS changes before publishing.")
        git("fetch", "origin", "master")

    base = git("rev-parse", "origin/master")
    git("merge-base", "--is-ancestor", base, "HEAD")
    if not git("diff", "--name-only", base, "--", "whip"):
        print("No Whip NS changes to publish.")
        return
    if git("diff", "--name-only", base, "HEAD", "--", ".", ":(exclude)whip/",
           ":(exclude)_scripts/publish-whip.py", ":(exclude)AGENTS.md"):
        sys.exit("Other site changes are also pending on master. Review them before publishing.")

    published = version(git("show", base + ":" + WORKER))
    path = ROOT / WORKER
    source = path.read_text()
    current = version(source)
    # Derive the number from the published release so a failed push can be retried.
    if "." in published:
        major, minor, patch = published.split(".")
        target = f"{major}.{minor}.{int(patch) + 1}"
    else:
        target = "1.0.0"
    if current not in (published, target):
        sys.exit(f"Unexpected local version v{current}. Expected v{published} or v{target}.")
    print(f"Whip NS v{published} → v{target}", flush=True)
    if args.dry_run:
        return
    if current != target:
        path.write_text(VERSION.sub(f'const version = "{target}";', source, count=1))
        print(git("commit", "--only", "-m", "Release Whip NS v" + target, "--", WORKER))
    git("push", "origin", "master")


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as error:
        sys.exit(f"Release stopped at git {error.cmd[1]} (exit {error.returncode}).")
