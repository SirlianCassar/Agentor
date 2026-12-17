// Settings › Mailto buttons of the procedures.
import { ButtonIcon, DeleteIcon } from '../../components/AppIcons'
import type { ProcedureMailtoLink } from '../../lib/types'

export interface MailtoSettingsProps {
  addProcedureMailtoLink: () => void
  normalizedProcedureMailtos: Required<ProcedureMailtoLink>[]
  removeProcedureMailtoLink: (id: string) => void
  updateProcedureMailtoLink: (id: string, patch: Partial<ProcedureMailtoLink>) => void
}

export function MailtoSettings({
  addProcedureMailtoLink,
  normalizedProcedureMailtos,
  removeProcedureMailtoLink,
  updateProcedureMailtoLink,
}: MailtoSettingsProps) {
  return (
    <div className="modal__grid modal__grid--single">
      <div className="list-card list-card--form">
        <div className="list-card__header">
          <div className="list-card__tools">
            <button
              className="btn btn--ghost btn--small btn--with-icon"
              type="button"
              onClick={addProcedureMailtoLink}
            >
              <ButtonIcon name="add" />
              Ajouter
            </button>
          </div>
        </div>
        <div className="list-card__body">
          <div className="settings-stack settings-stack--tight">
            {normalizedProcedureMailtos.length ? (
              normalizedProcedureMailtos.map((link) => (
                <section className="mailto-entry" key={link.id}>
                  <header>
                    <h3>{link.label || 'Sans nom'}</h3>
                    <button
                      className="icon-btn-sm danger"
                      type="button"
                      title="Supprimer"
                      aria-label={`Supprimer ${link.label}`}
                      onClick={() => removeProcedureMailtoLink(link.id)}
                    >
                      <DeleteIcon />
                    </button>
                  </header>
                  <div className="mailto-entry__fields">
                    <label className="form__field">
                      <span className="form__label">Nom du bouton</span>
                      <input
                        className="input"
                        value={link.label}
                        onChange={(event) => updateProcedureMailtoLink(link.id, { label: event.target.value })}
                      />
                    </label>
                    <label className="form__field">
                      <span className="form__label">Titre du mail</span>
                      <input
                        className="input"
                        value={link.subject ?? ''}
                        onChange={(event) => updateProcedureMailtoLink(link.id, { subject: event.target.value })}
                      />
                    </label>
                    <label className="form__field">
                      <span className="form__label">Destinataires</span>
                      <input
                        className="input"
                        value={link.to}
                        placeholder="destinataire@exemple.com, autre@exemple.com"
                        onChange={(event) => updateProcedureMailtoLink(link.id, { to: event.target.value })}
                      />
                    </label>
                    <label className="form__field">
                      <span className="form__label">Copie</span>
                      <input
                        className="input"
                        value={link.cc ?? ''}
                        placeholder="copie@exemple.com"
                        onChange={(event) => updateProcedureMailtoLink(link.id, { cc: event.target.value })}
                      />
                    </label>
                    <label className="form__field mailto-entry__body">
                      <span className="form__label">Texte du mail</span>
                      <textarea
                        className="textarea"
                        value={link.body ?? ''}
                        onChange={(event) => updateProcedureMailtoLink(link.id, { body: event.target.value })}
                      />
                    </label>
                  </div>
                </section>
              ))
            ) : (
              <div className="empty-state">Aucun mailto configuré.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
