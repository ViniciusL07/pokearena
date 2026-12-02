import SubMenuEquipe from '@/components/SubMenuEquipe'

export default function LayoutMeusPokemon({ children }) {
  return (
    <section>
      <SubMenuEquipe />
      {children}
    </section>
  )
}