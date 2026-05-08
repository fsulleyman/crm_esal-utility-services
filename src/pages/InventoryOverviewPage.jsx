import { AlertTriangle, Boxes, HardHat, ShieldCheck, Wrench } from 'lucide-react'
import { useEffect, useState } from 'react'
import DataTable from '../components/ui/DataTable'
import Panel from '../components/ui/Panel'
import SectionHeader from '../components/ui/SectionHeader'
import { getInventoryItems } from '../services/odooApi'

export default function InventoryOverviewPage() {
  const [items, setItems] = useState([])

  useEffect(() => {
    async function load() {
      setItems(await getInventoryItems())
    }

    load()
  }, [])

  const lowStock = items.filter((item) => item.quantity <= item.reorderLevel)

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Inventory preview"
        title="Materials visibility for utility response teams"
        description="The inventory preview focuses on utility materials required for metering, network repairs, and field safety rather than broad ERP stockkeeping."
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Prepaid meters', value: items.find((item) => item.name.includes('Prepaid'))?.quantity ?? 0, icon: Boxes },
          { label: 'Transformers', value: items.find((item) => item.name.includes('Transformer'))?.quantity ?? 0, icon: Wrench },
          { label: 'Underground cable', value: items.find((item) => item.name.includes('Cable'))?.quantity ?? 0, icon: ShieldCheck },
          { label: 'Safety helmets', value: items.find((item) => item.name.includes('Helmet'))?.quantity ?? 0, icon: HardHat },
        ].map(({ label, value, icon: Icon }) => (
          <Panel key={label} className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">{label}</p>
              <Icon className="size-4 text-teal-700" />
            </div>
            <p className="mt-4 text-3xl font-semibold text-slate-900">{value}</p>
          </Panel>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.72fr_1.28fr]">
        <Panel className="p-6">
          <div className="flex items-center gap-3">
            <AlertTriangle className="size-5 text-amber-600" />
            <h3 className="text-xl font-semibold">Low-stock alerts</h3>
          </div>
          <div className="mt-5 space-y-4">
            {lowStock.map((item) => (
              <div key={item.id} className="rounded-[22px] border border-amber-200 bg-amber-50 p-4">
                <p className="font-semibold text-amber-950">{item.name}</p>
                <p className="mt-2 text-sm text-amber-800">
                  {item.quantity} {item.unit} available in {item.district}
                </p>
              </div>
            ))}
          </div>
        </Panel>

        <DataTable
          title="Material usage summary"
          description="Preview of inventory records that will later sync with Odoo stock moves and warehouse data."
          rows={items}
          columns={[
            { key: 'name', header: 'Item' },
            { key: 'category', header: 'Category' },
            {
              key: 'quantity',
              header: 'Stock on hand',
              render: (row) => `${row.quantity} ${row.unit}`,
            },
            {
              key: 'reorderLevel',
              header: 'Reorder level',
              render: (row) => `${row.reorderLevel} ${row.unit}`,
            },
            {
              key: 'district',
              header: 'Store',
            },
            {
              key: 'usageThisWeek',
              header: 'Usage this week',
              render: (row) => `${row.usageThisWeek} ${row.unit}`,
            },
          ]}
        />
      </div>
    </div>
  )
}
