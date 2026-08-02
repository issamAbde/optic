import { Link } from 'react-router-dom'

export function Footer() {
  return (
    <footer className="border-t border-visiony-border bg-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-1">
          <p className="text-xl font-extrabold">Visiony</p>
          <p className="mt-3 text-sm leading-relaxed text-visiony-gray">
            Lunettes de vue et solaires. Essai virtuel IA et analyse de morphologie
            pour trouver la monture idéale.
          </p>
        </div>
        <div>
          <p className="mb-3 text-sm font-bold">Boutique</p>
          <ul className="space-y-2 text-sm text-visiony-gray">
            <li>
              <Link to="/shop" className="hover:text-black">
                Lunettes
              </Link>
            </li>
            <li>
              <Link to="/shop?cat=solaires" className="hover:text-black">
                Solaires
              </Link>
            </li>
            <li>
              <Link to="/try-on" className="hover:text-black">
                Essai virtuel
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-sm font-bold">Compte</p>
          <ul className="space-y-2 text-sm text-visiony-gray">
            <li>
              <Link to="/auth" className="hover:text-black">
                Connexion
              </Link>
            </li>
            <li>
              <Link to="/account" className="hover:text-black">
                Mon compte
              </Link>
            </li>
            <li>
              <Link to="/order/CMD-2912" className="hover:text-black">
                Suivi commande
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-sm font-bold">Aide</p>
          <ul className="space-y-2 text-sm text-visiony-gray">
            <li>
              <Link to="/ai-analysis" className="hover:text-black">
                Analyse faciale
              </Link>
            </li>
            <li>
              <a href="#livraison" className="hover:text-black">
                Livraison
              </a>
            </li>
            <li>
              <a href="#retours" className="hover:text-black">
                Retours
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-visiony-border py-4 text-center text-xs text-visiony-muted">
        © {new Date().getFullYear()} Visiony. Tous droits réservés.
      </div>
    </footer>
  )
}
