import type { LucideIcon } from 'lucide-react'
import {
  Boxes,
  Factory,
  FlaskConical,
  HandCoins,
  PackageOpen,
  ShoppingBag,
  ShoppingCart,
  Truck,
  Users,
  Warehouse,
} from 'lucide-react'

export type ModuleKey =
  | 'inventory'
  | 'materials'
  | 'stock'
  | 'warehouses'
  | 'purchases'
  | 'sales'
  | 'production'
  | 'formulas'
  | 'customers'
  | 'suppliers'
  | 'finance'

export type CellKind = 'text' | 'currency' | 'date' | 'status' | 'label' | 'boolean' | 'number'

export interface RelationChoice {
  table: string
  label: string
}

export interface FormField {
  key: string
  label: string
  type: 'text' | 'email' | 'number' | 'date' | 'select' | 'textarea'
  required?: boolean
  min?: number
  step?: number
  defaultValue?: string
  placeholder?: string
  options?: Array<{ label: string; value: string }>
  relation?: RelationChoice
}

export interface ModuleColumn {
  key: string
  label: string
  kind?: CellKind
}

export interface ModuleDefinition {
  key: ModuleKey
  label: string
  description: string
  table: string
  icon: LucideIcon
  sortBy: string
  searchKeys: string[]
  columns: ModuleColumn[]
  fields: FormField[]
}

export const modules: ModuleDefinition[] = [
  {
    key: 'inventory',
    label: 'Inventario',
    description: 'Productos terminados, referencias y precios de venta.',
    table: 'products',
    icon: Boxes,
    sortBy: 'created_at',
    searchKeys: ['sku', 'name', 'product_type'],
    columns: [
      { key: 'sku', label: 'Referencia' },
      { key: 'name', label: 'Producto' },
      { key: 'product_type', label: 'Tipo', kind: 'label' },
      { key: 'base_unit', label: 'Unidad' },
      { key: 'sale_price_net', label: 'Precio neto', kind: 'currency' },
      { key: 'is_active', label: 'Estado', kind: 'boolean' },
    ],
    fields: [
      { key: 'sku', label: 'Referencia / SKU', type: 'text', required: true },
      { key: 'name', label: 'Nombre del producto', type: 'text', required: true },
      {
        key: 'product_type',
        label: 'Tipo de producto',
        type: 'select',
        defaultValue: 'finished_good',
        options: [
          { label: 'Producto terminado', value: 'finished_good' },
          { label: 'Materia prima', value: 'raw_material' },
          { label: 'Envase', value: 'packaging' },
          { label: 'Etiqueta', value: 'label' },
          { label: 'Consumible', value: 'consumable' },
          { label: 'Servicio', value: 'service' },
        ],
      },
      { key: 'base_unit', label: 'Unidad base', type: 'text', defaultValue: 'L', required: true },
      { key: 'sale_price_net', label: 'Precio de venta neto (€)', type: 'number', min: 0, step: 0.01, defaultValue: '0' },
      { key: 'vat_rate', label: 'IVA (%)', type: 'number', min: 0, step: 0.01, defaultValue: '21' },
      { key: 'min_stock', label: 'Stock mínimo', type: 'number', min: 0, step: 0.01, defaultValue: '0' },
    ],
  },
  {
    key: 'materials',
    label: 'Materias primas',
    description: 'Materiales, unidades de medida y costes actuales.',
    table: 'raw_materials',
    icon: PackageOpen,
    sortBy: 'created_at',
    searchKeys: ['code', 'name', 'unit'],
    columns: [
      { key: 'code', label: 'Código' },
      { key: 'name', label: 'Materia prima' },
      { key: 'unit', label: 'Unidad' },
      { key: 'current_cost', label: 'Coste actual', kind: 'currency' },
      { key: 'safety_stock', label: 'Stock seguridad', kind: 'number' },
      { key: 'is_active', label: 'Estado', kind: 'boolean' },
    ],
    fields: [
      { key: 'code', label: 'Código', type: 'text', required: true },
      { key: 'name', label: 'Nombre', type: 'text', required: true },
      { key: 'unit', label: 'Unidad', type: 'text', required: true, defaultValue: 'kg' },
      { key: 'current_cost', label: 'Coste por unidad (€)', type: 'number', min: 0, step: 0.01, defaultValue: '0' },
      { key: 'safety_stock', label: 'Stock de seguridad', type: 'number', min: 0, step: 0.01, defaultValue: '0' },
      {
        key: 'supplier_id',
        label: 'Proveedor',
        type: 'select',
        relation: { table: 'suppliers', label: 'business_name' },
      },
    ],
  },
  {
    key: 'stock',
    label: 'Movimientos de stock',
    description: 'Entradas, consumos, envíos y ajustes de existencias.',
    table: 'stock_movements',
    icon: PackageOpen,
    sortBy: 'occurred_at',
    searchKeys: ['movement_type', 'unit', 'reference_type', 'notes'],
    columns: [
      { key: 'occurred_at', label: 'Fecha', kind: 'date' },
      { key: 'movement_type', label: 'Movimiento', kind: 'label' },
      { key: 'quantity', label: 'Cantidad', kind: 'number' },
      { key: 'unit', label: 'Unidad' },
      { key: 'unit_cost', label: 'Coste unitario', kind: 'currency' },
      { key: 'reference_type', label: 'Referencia' },
    ],
    fields: [
      { key: 'warehouse_id', label: 'Almacén', type: 'select', required: true, relation: { table: 'warehouses', label: 'name' } },
      { key: 'product_id', label: 'Producto', type: 'select', required: true, relation: { table: 'products', label: 'name' } },
      {
        key: 'movement_type',
        label: 'Tipo de movimiento',
        type: 'select',
        required: true,
        defaultValue: 'opening',
        options: [
          { label: 'Inventario inicial', value: 'opening' },
          { label: 'Recepción de compra', value: 'purchase_receipt' },
          { label: 'Consumo de producción', value: 'production_consumption' },
          { label: 'Salida de producción', value: 'production_output' },
          { label: 'Envío de venta', value: 'sale_shipment' },
          { label: 'Devolución de cliente', value: 'customer_return' },
          { label: 'Devolución a proveedor', value: 'supplier_return' },
          { label: 'Ajuste', value: 'adjustment' },
          { label: 'Transferencia de entrada', value: 'transfer_in' },
          { label: 'Transferencia de salida', value: 'transfer_out' },
        ],
      },
      { key: 'quantity', label: 'Cantidad', type: 'number', min: 0.01, step: 0.01, required: true },
      { key: 'unit', label: 'Unidad', type: 'text', defaultValue: 'L', required: true },
      { key: 'unit_cost', label: 'Coste unitario (€)', type: 'number', min: 0, step: 0.01, defaultValue: '0' },
      { key: 'reference_type', label: 'Tipo de referencia', type: 'text' },
      { key: 'notes', label: 'Notas', type: 'textarea' },
    ],
  },
  {
    key: 'warehouses',
    label: 'Almacenes',
    description: 'Ubicaciones y espacios de almacenamiento de la empresa.',
    table: 'warehouses',
    icon: Warehouse,
    sortBy: 'created_at',
    searchKeys: ['code', 'name', 'address'],
    columns: [
      { key: 'code', label: 'Código' },
      { key: 'name', label: 'Almacén' },
      { key: 'address', label: 'Dirección' },
      { key: 'is_active', label: 'Estado', kind: 'boolean' },
    ],
    fields: [
      { key: 'code', label: 'Código', type: 'text', required: true },
      { key: 'name', label: 'Nombre del almacén', type: 'text', required: true },
      { key: 'address', label: 'Dirección', type: 'text' },
    ],
  },
  {
    key: 'purchases',
    label: 'Compras',
    description: 'Pedidos a proveedores y fechas previstas de recepción.',
    table: 'purchase_orders',
    icon: ShoppingCart,
    sortBy: 'created_at',
    searchKeys: ['order_number', 'status'],
    columns: [
      { key: 'order_number', label: 'Pedido' },
      { key: 'order_date', label: 'Fecha', kind: 'date' },
      { key: 'expected_date', label: 'Entrega prevista', kind: 'date' },
      { key: 'status', label: 'Estado', kind: 'status' },
      { key: 'total', label: 'Total', kind: 'currency' },
    ],
    fields: [
      { key: 'order_number', label: 'Número de pedido', type: 'text', required: true },
      {
        key: 'supplier_id',
        label: 'Proveedor',
        type: 'select',
        required: true,
        relation: { table: 'suppliers', label: 'business_name' },
      },
      { key: 'order_date', label: 'Fecha del pedido', type: 'date', defaultValue: new Date().toISOString().slice(0, 10) },
      { key: 'expected_date', label: 'Entrega prevista', type: 'date' },
      { key: 'notes', label: 'Notas', type: 'textarea' },
    ],
  },
  {
    key: 'sales',
    label: 'Ventas',
    description: 'Pedidos de clientes, entregas e importes.',
    table: 'sales_orders',
    icon: ShoppingBag,
    sortBy: 'created_at',
    searchKeys: ['order_number', 'status'],
    columns: [
      { key: 'order_number', label: 'Pedido' },
      { key: 'order_date', label: 'Fecha', kind: 'date' },
      { key: 'requested_delivery_date', label: 'Entrega solicitada', kind: 'date' },
      { key: 'status', label: 'Estado', kind: 'status' },
      { key: 'total', label: 'Total', kind: 'currency' },
    ],
    fields: [
      { key: 'order_number', label: 'Número de pedido', type: 'text', required: true },
      {
        key: 'customer_id',
        label: 'Cliente',
        type: 'select',
        required: true,
        relation: { table: 'customers', label: 'business_name' },
      },
      { key: 'order_date', label: 'Fecha del pedido', type: 'date', defaultValue: new Date().toISOString().slice(0, 10) },
      { key: 'requested_delivery_date', label: 'Entrega solicitada', type: 'date' },
      { key: 'notes', label: 'Notas', type: 'textarea' },
    ],
  },
  {
    key: 'production',
    label: 'Producción',
    description: 'Órdenes, lotes y cantidades planificadas.',
    table: 'production_orders',
    icon: Factory,
    sortBy: 'created_at',
    searchKeys: ['order_number', 'batch_code', 'status'],
    columns: [
      { key: 'order_number', label: 'Orden' },
      { key: 'batch_code', label: 'Lote' },
      { key: 'planned_start', label: 'Inicio previsto', kind: 'date' },
      { key: 'planned_quantity', label: 'Planificado', kind: 'number' },
      { key: 'produced_quantity', label: 'Producido', kind: 'number' },
      { key: 'status', label: 'Estado', kind: 'status' },
    ],
    fields: [
      { key: 'order_number', label: 'Número de orden', type: 'text', required: true },
      {
        key: 'product_id',
        label: 'Producto',
        type: 'select',
        required: true,
        relation: { table: 'products', label: 'name' },
      },
      { key: 'planned_quantity', label: 'Cantidad planificada', type: 'number', min: 0.01, step: 0.01, required: true },
      { key: 'unit', label: 'Unidad', type: 'text', defaultValue: 'L', required: true },
      { key: 'planned_start', label: 'Inicio previsto', type: 'date' },
      { key: 'batch_code', label: 'Código de lote', type: 'text' },
    ],
  },
  {
    key: 'formulas',
    label: 'Fórmulas',
    description: 'Versiones, tamaños de lote e instrucciones de fabricación.',
    table: 'formulas',
    icon: FlaskConical,
    sortBy: 'created_at',
    searchKeys: ['name', 'version', 'status'],
    columns: [
      { key: 'name', label: 'Fórmula' },
      { key: 'version', label: 'Versión' },
      { key: 'batch_size', label: 'Tamaño de lote', kind: 'number' },
      { key: 'batch_unit', label: 'Unidad' },
      { key: 'status', label: 'Estado', kind: 'status' },
    ],
    fields: [
      { key: 'name', label: 'Nombre de la fórmula', type: 'text', required: true },
      {
        key: 'product_id',
        label: 'Producto asociado',
        type: 'select',
        required: true,
        relation: { table: 'products', label: 'name' },
      },
      { key: 'version', label: 'Versión', type: 'text', required: true, defaultValue: '1' },
      { key: 'batch_size', label: 'Tamaño de lote', type: 'number', min: 0.01, step: 0.01, required: true, defaultValue: '1' },
      { key: 'batch_unit', label: 'Unidad del lote', type: 'text', required: true, defaultValue: 'L' },
      { key: 'instructions', label: 'Instrucciones', type: 'textarea' },
    ],
  },
  {
    key: 'customers',
    label: 'Clientes',
    description: 'Contactos, condiciones de pago y datos fiscales.',
    table: 'customers',
    icon: Users,
    sortBy: 'created_at',
    searchKeys: ['business_name', 'contact_name', 'email', 'code', 'city'],
    columns: [
      { key: 'business_name', label: 'Empresa / cliente' },
      { key: 'contact_name', label: 'Contacto' },
      { key: 'email', label: 'Correo' },
      { key: 'city', label: 'Ciudad' },
      { key: 'customer_type', label: 'Tipo', kind: 'label' },
      { key: 'is_active', label: 'Estado', kind: 'boolean' },
    ],
    fields: [
      { key: 'business_name', label: 'Empresa / cliente', type: 'text', required: true },
      { key: 'code', label: 'Código', type: 'text' },
      { key: 'contact_name', label: 'Persona de contacto', type: 'text' },
      { key: 'email', label: 'Correo electrónico', type: 'email' },
      { key: 'phone', label: 'Teléfono', type: 'text' },
      { key: 'city', label: 'Ciudad', type: 'text' },
      {
        key: 'customer_type',
        label: 'Tipo de cliente',
        type: 'select',
        defaultValue: 'business',
        options: [
          { label: 'Empresa', value: 'business' },
          { label: 'Particular', value: 'individual' },
          { label: 'Distribuidor', value: 'distributor' },
          { label: 'Comercio', value: 'retail' },
          { label: 'Hostelería', value: 'hospitality' },
        ],
      },
      { key: 'payment_terms_days', label: 'Plazo de pago (días)', type: 'number', min: 0, step: 1, defaultValue: '0' },
      { key: 'credit_limit', label: 'Límite de crédito (€)', type: 'number', min: 0, step: 0.01, defaultValue: '0' },
    ],
  },
  {
    key: 'suppliers',
    label: 'Proveedores',
    description: 'Datos de contacto, compras y condiciones de pago.',
    table: 'suppliers',
    icon: Truck,
    sortBy: 'created_at',
    searchKeys: ['business_name', 'contact_name', 'email', 'code', 'city'],
    columns: [
      { key: 'business_name', label: 'Empresa' },
      { key: 'contact_name', label: 'Contacto' },
      { key: 'email', label: 'Correo' },
      { key: 'phone', label: 'Teléfono' },
      { key: 'city', label: 'Ciudad' },
      { key: 'is_active', label: 'Estado', kind: 'boolean' },
    ],
    fields: [
      { key: 'business_name', label: 'Empresa', type: 'text', required: true },
      { key: 'code', label: 'Código', type: 'text' },
      { key: 'contact_name', label: 'Persona de contacto', type: 'text' },
      { key: 'email', label: 'Correo electrónico', type: 'email' },
      { key: 'phone', label: 'Teléfono', type: 'text' },
      { key: 'city', label: 'Ciudad', type: 'text' },
      { key: 'payment_terms_days', label: 'Plazo de pago (días)', type: 'number', min: 0, step: 1, defaultValue: '0' },
    ],
  },
  {
    key: 'finance',
    label: 'Finanzas',
    description: 'Gastos, vencimientos y estado de pago.',
    table: 'expenses',
    icon: HandCoins,
    sortBy: 'expense_date',
    searchKeys: ['category', 'description', 'document_reference', 'status'],
    columns: [
      { key: 'expense_date', label: 'Fecha', kind: 'date' },
      { key: 'category', label: 'Categoría' },
      { key: 'description', label: 'Descripción' },
      { key: 'due_date', label: 'Vencimiento', kind: 'date' },
      { key: 'total_amount', label: 'Total', kind: 'currency' },
      { key: 'status', label: 'Estado', kind: 'status' },
    ],
    fields: [
      { key: 'category', label: 'Categoría', type: 'text', required: true },
      { key: 'description', label: 'Descripción', type: 'text', required: true },
      { key: 'expense_date', label: 'Fecha del gasto', type: 'date', defaultValue: new Date().toISOString().slice(0, 10) },
      { key: 'net_amount', label: 'Importe neto (€)', type: 'number', min: 0, step: 0.01, required: true, defaultValue: '0' },
      { key: 'vat_rate', label: 'IVA (%)', type: 'number', min: 0, step: 0.01, defaultValue: '21' },
      { key: 'due_date', label: 'Fecha de vencimiento', type: 'date' },
      { key: 'document_reference', label: 'Referencia del documento', type: 'text' },
    ],
  },
]

export const moduleByKey = Object.fromEntries(modules.map((module) => [module.key, module])) as Record<ModuleKey, ModuleDefinition>

