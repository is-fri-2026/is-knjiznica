<template>
  <div class="auth-shell">
    <TowerScene contained />
    <AppMasthead overlay />
    <main class="auth-spread">
      <div class="form-sheet">
        <slot />
      </div>
    </main>
  </div>
</template>

<style scoped>
.auth-shell { position:relative; isolation:isolate; min-height:var(--screen); overflow:hidden; background:#0a0d22; }
.auth-spread { position:relative; z-index:1; display:flex; justify-content:flex-end; align-items:center; min-height:var(--screen); padding:110px clamp(16px,6vw,110px) 48px; }
.form-sheet { width:min(100%,440px); padding:clamp(26px,3vw,40px); border-radius:12px; background:linear-gradient(#1d1310f5,#140c09f5); border:1px solid #8a6a3c; box-shadow:inset 0 0 0 4px #140c09,inset 0 0 0 5px #d9a84540,0 30px 60px #02030ccc; }
.form-sheet :deep(h1) { font-family:var(--font-crest); font-weight:700; letter-spacing:.01em; color:#f6d488; }
.form-sheet :deep([data-slot=base]) { background:linear-gradient(#f3e6c6,#e2cf9f); color:#2a1a0c; border-radius:6px; box-shadow:0 0 0 1px #6b4a2c,0 0 0 3px #2a1a0e; caret-color:#6e1f23; color-scheme:light; }
.form-sheet :deep([data-slot=base]::placeholder) { color:#7a6446; }
.form-sheet :deep([data-slot=base]:focus-visible) { box-shadow:0 0 0 1px #6b4a2c,0 0 0 3px #2a1a0e,0 0 0 5px #f4ca83; }
.form-sheet :deep(label) { color:#e2d1ae; }
.form-sheet :deep(button[type=submit]) { background:linear-gradient(#86272c,#5e1a1e); color:#ffe6ae; font:700 16px var(--font-crest); letter-spacing:.04em; box-shadow:inset 0 0 0 1px #d9a84566,0 4px 10px #0008; }
.form-sheet :deep(button[type=submit]:hover) { background:linear-gradient(#9a2e33,#6e1f23); }
.form-sheet :deep(summary) { display:flex; align-items:center; gap:8px; list-style:none; color:#e2d1ae; }
.form-sheet :deep(summary::-webkit-details-marker) { display:none; }
.form-sheet :deep(summary::before) { content:""; width:7px; height:7px; border-right:1.5px solid #d9a845; border-bottom:1.5px solid #d9a845; rotate:-45deg; transition:rotate .2s; }
.form-sheet :deep(details[open] summary::before) { rotate:45deg; }
.form-sheet :deep(details) { border-color:#4a2f1c; }
@media(max-width:760px) { .auth-spread { justify-content:center; align-items:flex-end; padding:calc(112px + 40vw * 1.667 - 40px) 16px 32px; } }
</style>
