const control = 'rounded-[var(--control-radius)]'
const panel = 'rounded-[var(--panel-radius)]'
const popup = `wood-menu ${panel}`
const menuItem = 'rounded-[var(--item-radius)] before:rounded-[var(--item-radius)]'
const choices = { base: control, content: `${popup} min-w-[min(17rem,calc(100vw-2rem))]`, item: menuItem, itemLabel: 'whitespace-normal break-words' }

export default defineAppConfig({
  ui: {
    colors: { primary: 'brass', neutral: 'ink', success: 'emerald', info: 'sky', warning: 'amber', error: 'red' },
    button: { slots: { base: `${control} font-semibold cursor-pointer transition-colors disabled:cursor-not-allowed` } },
    input: { slots: { base: control } },
    textarea: { slots: { base: control } },
    inputNumber: { slots: { base: control } },
    inputTags: { slots: { base: control } },
    select: { slots: choices },
    selectMenu: { slots: choices },
    dropdownMenu: { slots: { content: popup, item: menuItem }, variants: { active: { true: { item: 'text-[#ffd98a] before:bg-[#3a2614]', itemLeadingIcon: 'text-[#ffd98a]' } } } },
    alert: { slots: { root: panel } },
    modal: { variants: { fullscreen: { false: { content: panel } } } },
    tabs: { variants: { variant: { pill: { list: panel, indicator: menuItem } } } },
  },
})
