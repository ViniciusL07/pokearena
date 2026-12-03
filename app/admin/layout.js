import SubMenuAdmin from '@/components/admin/SubMenuAdmin'
import { exigirAdmin } from '@/lib/auth'

export const metadata = { title: 'Admin | PokéArena' }

export default async function LayoutAdmin({ children }) {
  await exigirAdmin()

  return (
    <section>
      <h1 className="mb-4 text-3xl font-extrabold text-red-600">Administração</h1>
      <SubMenuAdmin />
      {children}
    </section>
  )
}