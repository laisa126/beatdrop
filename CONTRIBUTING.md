# Contributing to BeatDrop

Thanks for your interest! BeatDrop is a personal project by [laisadevstudios](https://laisadevstudio.vercel.app) — contributions that fix real bugs or add focused features are very welcome.

---

## Getting Started

```bash
git clone https://github.com/laisa126/beatdrop.git
cd beatdrop
npm install
```

**Prerequisites:** Node 18+, JDK 17, Android SDK API 33+, a device or emulator running Android 7+ (API 24+).

---

## Workflow

1. **Fork** the repo and create a branch from `main`:
   ```bash
   git checkout -b fix/your-fix-name
   # or
   git checkout -b feat/your-feature-name
   ```

2. **Make your change.** Keep PRs small and focused — one fix or feature per PR.

3. **Test on a real device** if at all possible. Run the app with `npm run android` and exercise the affected code path.

4. **Commit with a clear message** following [Conventional Commits](https://www.conventionalcommits.org/):
   ```
   fix: correct seek bar position on orientation change
   feat: add playlist export as M3U
   docs: update getting-started prerequisites
   ```

5. **Open a Pull Request** against `main`. Fill in the PR template — describe what changed and why, and include a before/after screenshot or screen recording for UI changes.

---

## Code Style

- TypeScript for all new files (`src/`)
- Match the existing `useAppColors()` pattern for theming — no hardcoded hex values in components
- No `console.log` left in production paths (`src/`)
- Keep native Android changes minimal; prefer JS-layer solutions where possible

---

## What We're Looking For

✅ Bug fixes (crashes, wrong behaviour, Android compatibility)  
✅ Performance improvements (list rendering, image loading)  
✅ Accessibility improvements  
✅ Documentation improvements  
⚠️  New features — open an issue first to discuss scope  
❌  Dependency upgrades without a clear reason  
❌  Formatting-only PRs  

---

## Issues

Use GitHub Issues for bug reports and feature requests. For bugs, include:
- Android version + device model
- BeatDrop version
- Steps to reproduce
- Expected vs actual behaviour
- Logcat output if available

---

## License

By contributing you agree your changes will be licensed under the [MIT License](LICENSE).
