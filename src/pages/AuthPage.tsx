import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'

export function AuthPage() {
  return (
    <div className="mx-auto grid min-h-[calc(100svh-4rem)] max-w-6xl lg:grid-cols-2">
      {/* Login */}
      <section className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:border-r lg:border-visiony-border">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          Bienvenue chez Visiony
        </h1>
        <p className="mt-2 text-sm text-visiony-gray">
          Connectez-vous pour accéder à votre compte
        </p>

        <form
          className="mt-8 space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
          }}
        >
          <Input label="Email" type="email" placeholder="vous@email.com" required />
          <Input
            label="Mot de passe"
            type="password"
            placeholder="••••••••"
            required
          />
          <div className="flex justify-end">
            <button type="button" className="text-xs font-medium text-visiony-gray hover:text-black">
              Mot de passe oublié ?
            </button>
          </div>
          <Link to="/account">
            <Button fullWidth size="lg" type="button">
              Se connecter
            </Button>
          </Link>
        </form>

        <div className="my-6 flex items-center gap-3 text-xs text-visiony-muted">
          <div className="h-px flex-1 bg-visiony-border" />
          ou continuer avec
          <div className="h-px flex-1 bg-visiony-border" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" type="button">
            Google
          </Button>
          <Button variant="outline" type="button">
            Facebook
          </Button>
        </div>
      </section>

      {/* Register */}
      <section className="flex flex-col justify-center bg-visiony-surface px-6 py-12 sm:px-12">
        <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          Créer un compte
        </h2>
        <p className="mt-2 text-sm text-visiony-gray">
          Rejoignez Visiony en quelques secondes
        </p>

        <form
          className="mt-8 space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Prénom" name="firstName" placeholder="Hazem" required />
            <Input label="Nom" name="lastName" placeholder="Ben Ali" required />
          </div>
          <Input label="Email" type="email" placeholder="vous@email.com" required />
          <Input label="Téléphone" type="tel" placeholder="+216 XX XXX XXX" />
          <Input
            label="Mot de passe"
            type="password"
            placeholder="••••••••"
            required
          />
          <Input
            label="Confirmer le mot de passe"
            type="password"
            placeholder="••••••••"
            required
          />
          <label className="flex items-start gap-2 text-xs text-visiony-gray">
            <input type="checkbox" className="mt-0.5 accent-black" required />
            J’accepte les conditions générales et la politique de confidentialité.
          </label>
          <Link to="/account">
            <Button fullWidth size="lg" type="button">
              Créer mon compte
            </Button>
          </Link>
        </form>
      </section>
    </div>
  )
}
