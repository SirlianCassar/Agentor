// Rows of the settings pages: what is set on the left, the control on the right.
export type RenderSettingsSlider = (
  label: string,
  valueLabel: string,
  value: number,
  min: number,
  max: number,
  step: number,
  onChange: (next: number) => void,
  options?: { description?: string; disabled?: boolean },
) => JSX.Element

export interface SettingToggleProps {
  label: string
  description?: string
  checked: boolean
  onChange: (checked: boolean) => void
}

export function SettingToggle({ label, description, checked, onChange }: SettingToggleProps) {
  return (
    <label className="setting">
      <span className="setting__text">
        <strong>{label}</strong>
        {description ? <small>{description}</small> : null}
      </span>
      <input className="setting__switch" type="checkbox" role="switch" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </label>
  )
}
