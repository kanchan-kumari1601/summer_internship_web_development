# Git Collaboration Project — Walkthrough

This project is a hands-on practice repo (`demo-repo/`) plus this guide. The repo already
has some history set up for you: one pull request has been merged cleanly, and a second
branch (`feature/add-map-check`) is sitting there ready to produce a **real merge conflict**
when you try to bring it into `main` — so you can practice resolving one instead of just
reading about it.

---

## 1. Create the GitHub repository

You can do this from `demo-repo/` (it already has local commit history) or start fresh.

**Using the GitHub CLI** (`gh`):
```bash
cd demo-repo
gh repo create trail-notes --private --source=. --remote=origin
git push -u origin main
```

**Using the GitHub website:**
1. Go to github.com → **New repository** → name it (e.g. `trail-notes`) → **Create repository**.
2. Don't initialize with a README (this repo already has one).
3. Connect your local repo and push:
```bash
cd demo-repo
git remote add origin https://github.com/<your-username>/trail-notes.git
git push -u origin main
```

Push the other local branches too, so they exist on GitHub:
```bash
git push -u origin feature/add-map-check
```

---

## 2. Work using branches

Never commit directly to `main` for a real change — branch first:

```bash
git checkout main
git pull origin main
git checkout -b feature/<short-description>
```

Naming convention used in this repo (see `CONTRIBUTING.md`):
- `feature/...` — new content or functionality
- `fix/...` — bug fixes
- `docs/...` — documentation only

Make focused commits, then push the branch:
```bash
git add <files>
git commit -m "Describe the change in the imperative mood"
git push -u origin feature/<short-description>
```

**Already in this repo:**
- `feature/add-first-aid-kit` — merged into `main` (see step 3 below)
- `feature/add-map-check` — still open, and it edits the *same line* in `notes.md` that the
  first branch changed. That's what sets up the conflict in step 4.

---

## 3. Raise a pull request

**Using the GitHub CLI:**
```bash
git checkout feature/add-map-check
gh pr create --base main --head feature/add-map-check \
  --title "Add leak-check reminder" \
  --body "Adds a reminder to check water bottles for leaks."
```

**Using the GitHub website:**
1. Push the branch, then GitHub will show a **Compare & pull request** banner — click it.
   (Or go to the **Pull requests** tab → **New pull request**.)
2. Set base = `main`, compare = your feature branch.
3. Fill in the description (the repo's `.github/PULL_REQUEST_TEMPLATE.md` will auto-populate
   the form).
4. Click **Create pull request**.
5. Request a reviewer if you're working with others; address comments with follow-up commits
   on the same branch — they'll show up in the same PR automatically.

If `main` has moved on since you branched and there's no conflict, GitHub will let you merge
directly (Squash, Merge commit, or Rebase — pick one convention and stay consistent). If there
*is* a conflict, GitHub will block the merge until it's resolved — which is exactly the
situation `feature/add-map-check` is in here.

---

## 4. Resolve a merge conflict

This repo is already set up to reproduce a real conflict. `feature/add-first-aid-kit` was
merged into `main` first and changed this line in `notes.md`:

```
- Refill water bottles at the trailhead before departure
```

`feature/add-map-check` branched off *before* that merge and independently changed the same
original line to:

```
- Refill water bottles at the trailhead and check for leaks
```

Try merging it now:

```bash
git checkout main
git pull origin main          # if working from GitHub
git merge feature/add-map-check
```

Git will stop and report a conflict in `notes.md`. Open the file and you'll see conflict
markers:

```
<<<<<<< HEAD
- Refill water bottles at the trailhead before departure
=======
- Refill water bottles at the trailhead and check for leaks
>>>>>>> feature/add-map-check
```

**To resolve it:**
1. Decide what the line should actually say — often it's a combination, not just picking one
   side. For example:
   ```
   - Refill water bottles at the trailhead before departure, and check for leaks
   ```
2. Delete the `<<<<<<<`, `=======`, and `>>>>>>>` marker lines entirely — only the final
   text should remain.
3. Stage and commit:
   ```bash
   git add notes.md
   git commit -m "Merge feature/add-map-check, resolve water bottle line conflict"
   ```
4. Push:
   ```bash
   git push origin main
   ```

If you did this through an open pull request on GitHub instead of locally, the same idea
applies: GitHub shows a **"This branch has conflicts that must be resolved"** notice on the
PR page, with a **Resolve conflicts** button that opens a web editor with the same
`<<<<<<<` / `=======` / `>>>>>>>` markers — edit, mark as resolved, and commit the merge
from there.

**A few habits that make conflicts easier:**
- Pull `main` into your branch regularly (`git merge main` or `git rebase main`) instead of
  letting branches drift for weeks.
- Keep pull requests small and focused — smaller diffs conflict less often and are easier
  to resolve when they do.
- After resolving, re-read the whole file, not just the conflicted lines — it's easy to
  leave the content technically valid but logically wrong.

---

## Files in this project
- `demo-repo/` — a real local Git repository with commit history, ready for the exercises
  above (`git log --oneline --graph --all` shows the branch structure)
- `demo-repo/CONTRIBUTING.md` — branch naming and workflow conventions
- `demo-repo/.github/PULL_REQUEST_TEMPLATE.md` — the PR description template
- `GUIDE.md` — this walkthrough
