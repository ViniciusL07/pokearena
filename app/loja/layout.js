import SubMenuLoja from '@/components/loja/SubMenuLoja'

export default function LayoutLoja({ children }) {
  return (
    <section>
      <SubMenuLoja />
      {children}
    </section>
  )
}