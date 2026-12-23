## Whip NS releases

- Keep changes local until the user asks to ship. Preview the next version with `python3 _scripts/publish-whip.py --dry-run`.
- To publish Whip NS, commit the intended changes on `master`, then run `python3 _scripts/publish-whip.py` from the repository root. This command includes the push to GitHub Pages. A plain `git push` bypasses versioning.
- The publisher increments the patch number in `whip/sw.js` once per release. That number drives both the menu badge and the offline cache. Keep the worker’s file list up to date when adding game assets.
- After publishing, verify the version on [the live game](https://hejiaji.cn/whip/) and check the published files against the release commit.
