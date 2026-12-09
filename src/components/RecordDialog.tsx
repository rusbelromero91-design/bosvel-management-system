import { useEffect, useState, type FormEvent } from 'react'
import { LoaderCircle, X } from 'lucide-react'
import type { ModuleDefinition } from '../lib/modules'
import { supabase } from '../lib/supabase'

interface RecordDialogProps {
  module: ModuleDefinition
  companyId: string
  userId: string
  onClose: () => void
  onCreated: () => void
}

type Choices = Record<string, Array<{ id: string; label: string }>>

export function RecordDialog({ module, companyId, userId, onClose, onCreated }: RecordDialogProps) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(module.fields.map((field) => [field.key, field.defaultValue ?? ''])),
  )
  const [choices, setChoices] = useState<Choices>({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const client = supabase
    if (!client) return
    const dynamicClient = client as any
    const relations = module.fields.filter((field) => field.relation)
    void Promise.all(
      relations.map(async (field) => {
        const relation = field.relation
        if (!relation) return [field.key, []] as const
        const { data } = await dynamicClient
          .from(relation.table)
          .select('*')
          .eq('company_id', companyId)
          .order(relation.label)
        return [field.key, (data ?? []).map((row: Record<string, unknown>) => ({ id: String(row.id), label: String(row[relation.label] ?? '') }))] as const
      }),
    ).then((entries) => setChoices(Object.fromEntries(entries)))
  }, [companyId, module])

  function updateField(key: string, value: string) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const client = supabase
    if (!client) return
    const dynamicClient = client as any
    setSaving(true)
    setError('')

    const payload: Record<string, string | number> = { company_id: companyId }
    for (const field of module.fields) {
      const value = values[field.key]?.trim()
      if (!value) continue
      payload[field.key] = field.type === 'number' ? Number(value) : value
    }

    if (['purchase_orders', 'sales_orders', 'production_orders', 'stock_movements', 'expenses'].includes(module.table)) {
      payload.created_by = userId
    }
    if (module.table === 'expenses') {
      const netAmount = Number(payload.net_amount ?? 0)
      const vatRate = Number(payload.vat_rate ?? 21)
      const vatAmount = Math.round(netAmount * vatRate) / 100
      payload.vat_amount = vatAmount
      payload.total_amount = Math.round((netAmount + vatAmount) * 100) / 100
    }

    const { error: insertError } = await dynamicClient.from(module.table).insert(payload)
    setSaving(false)
    if (insertError) {
      setError(insertError.message)
      return
    }
    onCreated()
  }

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <div className="dialog-header">
          <div>
            <p className="eyebrow">{module.label}</p>
            <h2 id="dialog-title">Nuevo registro</h2>
          </div>
          <button className="icon-button" type="button" aria-label="Cerrar" onClick={onClose}><X size={19} /></button>
        </div>
        <form className="record-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            {module.fields.map((field) => (
              <label className={field.type === 'textarea' ? 'field field-wide' : 'field'} key={field.key}>
                <span>{field.label}{field.required && <i> *</i>}</span>
                {field.type === 'select' ? (
                  <select
                    required={field.required}
                    value={values[field.key] ?? ''}
                    onChange={(event) => updateField(field.key, event.target.value)}
                  >
                    <option value="">{field.relation ? 'Selecciona una opción' : 'Selecciona'}</option>
                    {field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    {choices[field.key]?.map((choice) => <option key={choice.id} value={choice.id}>{choice.label}</option>)}
                  </select>
                ) : field.type === 'textarea' ? (
                  <textarea rows={3} value={values[field.key] ?? ''} onChange={(event) => updateField(field.key, event.target.value)} />
                ) : (
                  <input
                    type={field.type}
                    min={field.min}
                    step={field.step}
                    required={field.required}
                    placeholder={field.placeholder}
                    value={values[field.key] ?? ''}
                    onChange={(event) => updateField(field.key, event.target.value)}
                  />
                )}
              </label>
            ))}
          </div>
          {error && <div className="form-error" role="alert">No se pudo guardar: {error}</div>}
          <div className="dialog-actions">
            <button type="button" className="button button-muted" onClick={onClose}>Cancelar</button>
            <button type="submit" className="button button-primary" disabled={saving}>
              {saving ? <><LoaderCircle className="spin" size={17} /> Guardando…</> : 'Guardar registro'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

