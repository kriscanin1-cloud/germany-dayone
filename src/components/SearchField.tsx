import type { Ref } from 'react'

/** A search box: one visible field, a hidden label for screen readers. The browser's own clear button is kept. */
export function SearchField({
  value,
  onChange,
  label,
  placeholder,
  autoFocus,
  inputRef,
}: {
  value: string
  onChange: (v: string) => void
  label: string
  placeholder: string
  autoFocus?: boolean
  inputRef?: Ref<HTMLInputElement>
}) {
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, 80))}
        placeholder={placeholder}
        autoFocus={autoFocus}
        enterKeyHint="search"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        className="w-full rounded-md border-2 border-ink bg-paper px-3 py-2.5 text-[17px]"
      />
    </label>
  )
}
