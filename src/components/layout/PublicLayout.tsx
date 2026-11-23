import { Outlet, ScrollRestoration } from 'react-router-dom'
import { Navbar } from './Navbar'
import { Footer } from './Footer'
import { UpecitoGuide } from '@/components/upecito/UpecitoGuide'

/** Layout del portal y del espacio personal (barra superior + pie). */
export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
        Saltar al contenido
      </a>
      <Navbar />
      <main id="contenido" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
      <Footer />
      <UpecitoGuide />
      <ScrollRestoration />
    </div>
  )
}
