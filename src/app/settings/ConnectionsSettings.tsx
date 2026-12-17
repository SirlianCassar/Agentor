// Settings › Connexion Agentor Bridge.
import type { Dispatch, SetStateAction } from 'react'
import type { CaseContextState } from '../../hooks/useCaseContext'
import { SettingToggle } from './settingRows'

export interface ConnectionsSettingsProps {
  caseContextState: CaseContextState
  handleCopyBridgeToken: () => Promise<void>
  setToast: Dispatch<SetStateAction<string | null>>
}

export function ConnectionsSettings({
  caseContextState,
  handleCopyBridgeToken,
  setToast,
}: ConnectionsSettingsProps) {
  const { bridge } = caseContextState
  if (!caseContextState.available) {
    return <p className="empty-state">La connexion n’est disponible que dans l’application installée.</p>
  }
  return (
    <div className="settings-form">
      <section>
        <SettingToggle
          label="Recevoir le dossier ouvert dans le CRM"
          description="Agentor écoute uniquement sur cet ordinateur. Rien n’est écrit dans le CRM."
          checked={Boolean(bridge?.enabled)}
          onChange={(checked) => void caseContextState.setBridgeEnabled(checked)}
        />
        <div className="setting">
          <span className="setting__text">
            <strong>État</strong>
            {bridge?.state === 'error' ? <small>{bridge.error ?? 'Erreur inconnue'}</small> : null}
          </span>
          <span className={`bridge-state is-${bridge?.state ?? 'off'}`}>
            {bridge?.state === 'listening' ? `Active, port ${bridge.port}` : bridge?.state === 'error' ? 'Erreur' : 'Désactivée'}
          </span>
        </div>
        <div className="setting">
          <span className="setting__text">
            <strong>Jeton d’appairage</strong>
            <small>À coller dans les réglages de l’extension. Il n’est jamais affiché ni enregistré en clair.</small>
          </span>
          <button
            type="button"
            className="btn btn--ghost"
            title="L’ancien jeton ne fonctionnera plus : il faudra le recoller dans Agentor Bridge."
            onClick={() => {
              void caseContextState.regenerateToken().then((token) =>
                setToast(token ? 'Nouveau jeton créé. Recolle-le dans Agentor Bridge.' : 'Impossible de créer un jeton.'),
              )
            }}
          >
            Régénérer
          </button>
          <button type="button" className="btn" disabled={bridge?.state !== 'listening'} onClick={() => void handleCopyBridgeToken()}>
            Copier
          </button>
        </div>
      </section>
      <section>
        <h3>Première installation</h3>
        <ol className="setting-steps">
          <li>Active la réception ci-dessus, puis copie le jeton.</li>
          <li>Dans Edge, ouvre les réglages de l’extension Agentor Bridge, colle le jeton et active l’envoi.</li>
          <li>Clique sur « Enregistrer », puis sur « Tester la connexion ».</li>
          <li>Recharge la page du dossier dans le CRM.</li>
        </ol>
      </section>
    </div>
  )
}
