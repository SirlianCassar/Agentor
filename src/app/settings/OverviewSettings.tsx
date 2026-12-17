// Settings › Données et sauvegarde: export, import, copied mails, reset.
import type { MouseEvent } from 'react'
import type { AppData, AppSettings } from '../../lib/types'
import { SettingToggle, type RenderSettingsSlider } from './settingRows'

export interface OverviewSettingsProps {
  clearAllArmed: boolean
  data: AppData
  handleClearData: () => void
  handleExportHistory: () => Promise<void>
  handleExportJson: () => Promise<void>
  handleImportClick: (event: MouseEvent<HTMLButtonElement>) => Promise<void>
  historyLimit: number
  historyOnCopy: boolean
  renderSettingsSlider: RenderSettingsSlider
  updateSettings: (patch: Partial<AppSettings>) => void
}

export function OverviewSettings({
  clearAllArmed,
  data,
  handleClearData,
  handleExportHistory,
  handleExportJson,
  handleImportClick,
  historyLimit,
  historyOnCopy,
  renderSettingsSlider,
  updateSettings,
}: OverviewSettingsProps) {
  return (
    <div className="settings-form">
      <section>
        <h3>Sauvegarde</h3>
        <div className="setting">
          <span className="setting__text">
            <strong>Exporter</strong>
            <small>Tout le contenu et les paramètres, dans un fichier.</small>
          </span>
          <button className="btn" type="button" onClick={handleExportJson}>Exporter</button>
        </div>
        <div className="setting">
          <span className="setting__text">
            <strong>Importer</strong>
            <small>Ajoute le contenu d’un fichier exporté. Avec Maj enfoncée, il remplace tout.</small>
          </span>
          <button className="btn" type="button" onClick={handleImportClick}>Importer</button>
        </div>
      </section>

      <section>
        <h3>Mails copiés</h3>
        <SettingToggle
          label="Garder une copie des mails" description="Chaque mail copié est conservé sur cet ordinateur."
          checked={historyOnCopy} onChange={(checked) => updateSettings({ historyOnCopy: checked })}
        />
        {renderSettingsSlider(
          'Nombre de mails gardés', String(historyLimit), historyLimit, 50, 400, 10,
          (next) => updateSettings({ historyLimit: Math.min(400, Math.max(50, next)) }),
          { disabled: !historyOnCopy },
        )}
        <div className="setting">
          <span className="setting__text">
            <strong>Télécharger les mails gardés</strong>
            <small>{data.history.length ? `${data.history.length} mail${data.history.length > 1 ? 's' : ''}, en fichier texte.` : 'Aucun mail gardé.'}</small>
          </span>
          <button className="btn" type="button" onClick={handleExportHistory} disabled={!data.history.length}>Télécharger</button>
        </div>
      </section>

      <section>
        <h3>Réinitialisation</h3>
        <div className="setting">
          <span className="setting__text">
            <strong>Supprimer toutes les données</strong>
            <small>Efface tout le contenu et remet les réglages par défaut.</small>
          </span>
          <button className={`btn btn--danger${clearAllArmed ? ' is-armed' : ''}`} type="button" onClick={handleClearData}>
            {clearAllArmed ? 'Confirmer la suppression' : 'Supprimer'}
          </button>
        </div>
      </section>
    </div>
  )
}
