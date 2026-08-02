import { Heart, LayoutDashboard, MapPin, Package, Settings } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { orders } from '../data/products'

const nav = [
  { icon: LayoutDashboard, label: 'Tableau de bord', active: true },
  { icon: Package, label: 'Mes commandes' },
  { icon: MapPin, label: 'Mes adresses' },
  { icon: Heart, label: 'Favoris' },
  { icon: Settings, label: 'Paramètres' },
]

const statusTone = {
  Livré: 'green',
  'En cours': 'orange',
  'En préparation': 'gray',
} as const

export function AccountPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-8 text-2xl font-extrabold tracking-tight">Mon compte</h1>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="h-fit rounded-md border border-visiony-border p-2">
          <ul className="space-y-1">
            {nav.map(({ icon: Icon, label, active }) => (
              <li key={label}>
                <button
                  type="button"
                  className={[
                    'flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm font-medium',
                    active
                      ? 'bg-black text-white'
                      : 'text-neutral-600 hover:bg-neutral-100',
                  ].join(' ')}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <div>
          <div className="mb-6">
            <h2 className="text-xl font-extrabold">Bonjour, Hazem</h2>
            <p className="mt-1 text-sm text-visiony-gray">
              Voici un aperçu de votre activité
            </p>
          </div>

          <div className="mb-8 grid gap-4 sm:grid-cols-3">
            <StatCard label="Commandes" value="12" />
            <StatCard label="Points fidélité" value="840" />
            <StatCard label="Favoris" value="5" />
          </div>

          <div className="overflow-hidden rounded-md border border-visiony-border">
            <div className="flex items-center justify-between border-b border-visiony-border px-5 py-4">
              <h3 className="text-sm font-bold">Mes commandes récentes</h3>
              <Link
                to="/order/CMD-2912"
                className="text-xs font-semibold text-visiony-gray hover:text-black"
              >
                Voir le suivi
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-visiony-surface text-xs uppercase tracking-wide text-visiony-gray">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Commande</th>
                    <th className="px-5 py-3 font-semibold">Date</th>
                    <th className="px-5 py-3 font-semibold">Statut</th>
                    <th className="px-5 py-3 font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr
                      key={order.id}
                      className="border-t border-visiony-border"
                    >
                      <td className="px-5 py-4 font-semibold">
                        <Link
                          to={`/order/${order.id}`}
                          className="hover:underline"
                        >
                          {order.id}
                        </Link>
                      </td>
                      <td className="px-5 py-4 text-visiony-gray">
                        {order.date}
                      </td>
                      <td className="px-5 py-4">
                        <Badge tone={statusTone[order.status]}>
                          {order.status}
                        </Badge>
                      </td>
                      <td className="px-5 py-4 font-semibold">
                        {order.total} DT
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-visiony-border px-5 py-4">
      <p className="text-xs font-medium uppercase tracking-wide text-visiony-gray">
        {label}
      </p>
      <p className="mt-2 text-2xl font-extrabold">{value}</p>
    </div>
  )
}
