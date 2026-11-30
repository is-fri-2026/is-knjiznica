export default defineAppConfig({
  ui: {
    colors: {
      primary: 'sakura',
      neutral: 'ink',
      success: 'emerald',
      info: 'sky',
      warning: 'amber',
      error: 'red',
    },
    button: {
      // Press feedback: a quick 0.97 scale on :active (not when disabled), colours keep their own transition.
      slots: { base: 'font-bold transition-[color,background-color,border-color,box-shadow,scale] duration-150 ease-[var(--ease-out-expo)] active:scale-[0.97] disabled:active:scale-100 aria-disabled:active:scale-100' },
    },
  },
})
