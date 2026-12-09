import { useMemo, useState } from 'react'
import { Plus, Search, SearchX } from 'lucide-react'
import type { ModuleDefinition } from '../lib/modules'

interface ModulePageProps {
  module: ModuleDefinition
  records: Array<Record<string, unknown>>
  currency: string
  loading: boolean
  error: string
  onCreate: () => void
}

const statusLabels: Record<string, string> = {
  draft: 'Borrador',
  planned: 'Planificada',
  in_progress: 'En curso',
  confirmed: 'Confirmado',
  sent: 'Enviada',
  partially_received: 'Recepción parcial',
  partially_shipped: 'Envío parcial',
  shipped: 'Enviado',
  received: 'Recibido',
  completed: 'Completada',
  pending: 'Pendiente',
  paid: 'Pagado',
  overdue: 'Vencido',
  cancelled: 'Cancelada',
  approved: 'Aprobada',
  obsolete: 'Obsoleta',
  active: 'Activo',
  business: 'Empresa',
  individual: 'Particular',
  distributor: 'Distribuidor',
  retail: 'Comercio',
  hospitality: 'Hostelería',
  finished_good: 'Producto terminado',
  raw_material: 'Materia prima',
  packaging: 'Envase',
  label: 'Etiqueta',
  consumable: 'Consumible',
  service: 'Servicio',
  opening: 'Inventario inicial',
  purchase_receipt: 'Recepción de compra',
  production_consumption: 'Consumo de producción',
  production_output: 'Salida de producción',
  sale_shipment: 'Envío de venta',
  customer_return: 'Devolución de cliente',
  supplier_return: 'Devolución a proveedor',
  adjustment: 'Ajuste',
  transfer_in: 'Transferencia de entrada',
  transfer_out: 'Transferencia de salida',
}

function displayDate(value: unknown) {
  if (!value) return '—'
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`)
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })
}

function displayCell(value: unknown, kind: string | undefined, currency: string) {
  if (value === null || value === undefined || value === '') return '—'
  if (kind === 'currency') return new Intl.NumberFormat('es-ES', { style: 'currency', currency }).format(Number(value))
  if (kind === 'date') return displayDate(value)
  if (kind === 'boolean') return value ? 'Activo' : 'Inactivo'
  if (kind === 'status' || kind === 'label') {
    const text = String(value)
    return statusLabels[text] ?? text.replaceAll('_', ' ')
  }
  return String(value)
}

export function ModulePage({ module, records, currency, loading, error, onCreate }: ModulePageProps) {
  const [search, setSearch] = useState('')
  const Icon = module.icon
  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('es')
    if (!term) return records
    return records.filter((record) => module.searchKeys.some((key) => String(record[key] ?? '').toLocaleLowerCase('es').includes(term)))
  }, [module.searchKeys, records, search])

  return (
    <div className="module-page">
      <div className="page-heading">
        <div className="page-heading-copy">
          <div className="heading-icon"><Icon size={20} /></div>
          <div>
            <p className="eyebrow">OPERACIONES / {module.label.toLocaleUpperCase('es')}</p>
            <h1>{module.label}</h1>
            <p className="page-description">{module.description}</p>
          </div>
        </div>
        <button className="button button-primary" onClick={onCreate}><Plus size={17} /> Nuevo registro</button>
      </div>

      <section className="data-panel">
        <div className="data-toolbar">
          <div className="result-count"><strong>{filtered.length}</strong> registros</div>
          <label className="search-box">
            <Search size={16} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar registros" aria-label="Buscar registros" />
          </label>
        </div>
        {error && <div className="inline-error" role="alert">No se pudieron cargar los datos: {error}</div>}
        <div className="table-wrap">
          <table>
            <thead><tr>{module.columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr></thead>
            <tbody>
              {loading ? (
                <tr><td className="table-message" colSpan={module.columns.length}>Cargando registros…</td></tr>
              ) : filtered.length ? filtered.map((record, rowIndex) => (
                <tr key={String(record.id ?? record.sku ?? record.order_number ?? rowIndex)}>
                  {module.columns.map((column) => {
                    const value = record[column.key]
                    const content = displayCell(value, column.kind, currency)
                    return (
                      <td key={column.key}>
                        {column.kind === 'status' || column.kind === 'boolean' ? (
                          <span className={`status-pill status-${column.kind === 'boolean' ? (value ? 'active' : 'inactive') : String(value ?? 'unknown').toLowerCase()}`}>
                            <span className="status-dot" />{content}
                          </span>
                        ) : content}
                      </td>
                    )
                  })}
                </tr>
              )) : (
                <tr>
                  <td colSpan={module.columns.length}>
                    <div className="empty-state">
                      <div className="empty-icon"><SearchX size={21} /></div>
                      <strong>{search ? 'No encontramos coincidencias' : 'Aún no hay registros'}</strong>
                      <p>{search ? 'Prueba con otro término de búsqueda.' : 'Añade el primer registro para empezar a trabajar con este módulo.'}</p>
                      {!search && <button className="button button-outline" onClick={onCreate}><Plus size={16} /> Crear registro</button>}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="table-footnote">Mostrando hasta 100 registros recientes. Los datos se filtran por empresa y las políticas RLS de Supabase.</div>
      </section>
    </div>
  )
}

