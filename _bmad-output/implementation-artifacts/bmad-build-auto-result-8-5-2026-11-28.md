---
status: blocked
---

# BMad Build Auto Result

Status: blocked
Blocking condition: dirty working tree. `spec-8-5-m3-reaches-the-live-site.md` has an uncommitted edit that sets `status` from `done` back to `in-review`, and no run or ruling records why. Story 8.5's merge is already done.

Invocation: `8-5, merge go-ahead given` (2026-11-28). This is the same text as the invocation already quoted in the 8.5 spec's Approach.

State checked at HEAD `19e01e291bbbb2a80bcf340e5635c73e71d80be5` on `m3-realism`:

- `origin/main` is `d25f7749c7448a78d324fd8114ee80b701d1fd47`. That is the commit that 8.5 pushed, and that `19e01e2` recorded as live after its live check.
- `origin/m3-realism` equals HEAD.
- `19e01e2` set the 8.5 spec to `done`. It also filled `nfr-2-record-8-3.md` `## Live (8.5)` and added `spikes/live-check/`.
- `git diff` shows one uncommitted line: the spec's `status: 'done'` → `status: 'in-review'`.
- `npm run check:followup` prints `no follow-up review flags held`.
- `main` is one commit behind HEAD. That commit is `19e01e2`, and it is docs and spike evidence only: no file under `src/` or `public/`, and not `index.html`. The 8.5 spec (Never) leaves fast-forwarding it to `main` to Thomas, because every push to `main` redeploys.

Step 1's version-control check requires a clean tree, so the run stopped before routing. Nothing was pushed, committed or reverted.

To resume, Thomas picks one:

1. **A follow-up review of 8.5 was intended:** commit the `in-review` status, or name the spec file in the invocation, and re-run. Step 4 then reviews it.
2. **The edit was unintended:** `git checkout -- _bmad-output/implementation-artifacts/spec-8-5-m3-reaches-the-live-site.md`. 8.5 stays `done`.
3. **"Merge go-ahead" means pushing `19e01e2` to `main` (a redeploy):** say so explicitly. It is a fast-forward of docs-only content, and `check:followup` is clean.

Resolved 2026-11-28: Thomas chose option 1. The follow-up review ran on the spec (`status` left at `in-review`), and its result is in `spec-8-5-m3-reaches-the-live-site.md` under `## Auto Run Result`.
