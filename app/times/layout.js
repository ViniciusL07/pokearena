import SubMenuEquipe from '@/components/SubMenuEquipe'

export default function LayoutTimes({ children }) {
  return (
    <section>
      <SubMenuEquipe />
      {children}
    </section>
  )
}