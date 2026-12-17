// Settings › Mise à jour.
import { formatUpdateCheckedAt } from '../../lib/formatting'
import type { UpdateStatus } from '../../lib/storage'
import { getUpdatePhaseTitle } from '../../lib/updateStatusView'
import { APP_VERSION_LABEL } from '../appShared'

export interface UpdatesSettingsProps {
  availableUpdateVersionLabel: string
  checkingUpdateManually: boolean
  handleCheckUpdatesNow: () => Promise<void>
  handleInstallDownloadedUpdate: (skipConfirmation?: boolean) => Promise<void>
  installingDownloadedUpdate: boolean
  isUpdateCheckRunning: boolean
  isUpdateReadyToInstall: boolean
  showUpdateProgress: boolean
  updateDownloadProgress: number | null
  updateSettingsLabel: string
  updateStatus: UpdateStatus | null
}

export function UpdatesSettings({
  availableUpdateVersionLabel,
  checkingUpdateManually,
  handleCheckUpdatesNow,
  handleInstallDownloadedUpdate,
  installingDownloadedUpdate,
  isUpdateCheckRunning,
  isUpdateReadyToInstall,
  showUpdateProgress,
  updateDownloadProgress,
  updateSettingsLabel,
  updateStatus,
}: UpdatesSettingsProps) {
  const busy = checkingUpdateManually || isUpdateCheckRunning
  const hasProgress = typeof updateDownloadProgress === 'number'
  return (
    <div className="settings-form">
      <section>
        <div className="setting">
          <span className="setting__text">
            <strong>{getUpdatePhaseTitle(updateStatus)}</strong>
            <small>{updateSettingsLabel}</small>
          </span>
          {isUpdateReadyToInstall ? (
            <button type="button" className="btn btn--primary" onClick={() => void handleInstallDownloadedUpdate()} disabled={installingDownloadedUpdate}>
              {installingDownloadedUpdate ? 'Installation…' : 'Installer'}
            </button>
          ) : (
            <button type="button" className="btn" onClick={handleCheckUpdatesNow} disabled={busy}>
              {busy ? 'Recherche…' : 'Rechercher'}
            </button>
          )}
        </div>
        {showUpdateProgress ? (
          <div className="setting">
            <span className="setting__text">
              <strong>Téléchargement</strong>
            </span>
            <span className="setting__progress">
              <progress max={100} value={hasProgress ? updateDownloadProgress : undefined} />
              <output>{hasProgress ? `${updateDownloadProgress} %` : 'En attente'}</output>
            </span>
          </div>
        ) : null}
        <dl className="setting-facts">
          <dt>Version installée</dt>
          <dd>{APP_VERSION_LABEL}</dd>
          <dt>Dernière version</dt>
          <dd>{availableUpdateVersionLabel}</dd>
          <dt>Dernière vérification</dt>
          <dd>{formatUpdateCheckedAt(updateStatus?.checkedAt)}</dd>
        </dl>
      </section>
    </div>
  )
}
