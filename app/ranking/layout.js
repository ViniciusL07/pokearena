import SubMenuRanking from '@/components/SubMenuRanking'

export default function LayoutRanking({ children }) {
  return (
    <section>
      <h1 className="mb-4 text-3xl font-extrabold text-red-600">Ranking e histórico</h1>
      <SubMenuRanking />
      {children}
    </section>
  )
}