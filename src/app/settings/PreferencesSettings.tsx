// Settings › Affichage: reading size, and the font of the copied text.
import type { AppSettings } from '../../lib/types'
import { EXPORT_FONT_SIZE_MAX, EXPORT_FONT_SIZE_MIN, exportFontOptions } from '../appShared'
import type { RenderSettingsSlider } from './settingRows'

export interface PreferencesSettingsProps {
  editorLineHeight: number
  exportFont: string
  exportFontSize: number
  renderSettingsSlider: RenderSettingsSlider
  textScale: number
  updateSettings: (patch: Partial<AppSettings>) => void
  zoomValue: number
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function PreferencesSettings({
  editorLineHeight,
  exportFont,
  exportFontSize,
  renderSettingsSlider,
  textScale,
  updateSettings,
  zoomValue,
}: PreferencesSettingsProps) {
  return (
    <div className="settings-form">
      <section>
        <h3>Dans Agentor</h3>
        {renderSettingsSlider('Taille du texte', `${Math.round(textScale * 100)} %`, textScale, 0.85, 1.4, 0.05, (next) =>
          updateSettings({ textScale: clamp(next, 0.85, 1.4) }),
        )}
        {renderSettingsSlider(
          'Zoom', `${Math.round(zoomValue * 100)} %`, zoomValue, 0.8, 1.3, 0.05,
          (next) => updateSettings({ zoom: clamp(next, 0.8, 1.3) }),
          { description: 'Agrandit toute l’interface, pas seulement le texte.' },
        )}
        {renderSettingsSlider('Interligne des éditeurs', editorLineHeight.toFixed(2).replace('.', ','), editorLineHeight, 1.3, 2, 0.05, (next) =>
          updateSettings({ editorLineHeight: clamp(next, 1.3, 2) }),
        )}
      </section>

      <section>
        <h3>Texte copié</h3>
        <label className="setting">
          <span className="setting__text">
            <strong>Police</strong>
            <small>Celle du mail une fois collé.</small>
          </span>
          <select className="select" value={exportFont} onChange={(event) => updateSettings({ exportFont: event.target.value })}>
            {exportFontOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        {renderSettingsSlider('Taille', `${exportFontSize} px`, exportFontSize, EXPORT_FONT_SIZE_MIN, EXPORT_FONT_SIZE_MAX, 1, (next) =>
          updateSettings({ exportFontSize: clamp(next, EXPORT_FONT_SIZE_MIN, EXPORT_FONT_SIZE_MAX) }),
        )}
      </section>
    </div>
  )
}
