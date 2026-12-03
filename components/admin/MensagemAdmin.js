export default function MensagemAdmin({ mensagem }) {
  if (!mensagem) return null
  return (
    <p
      role="alert"
      className={
        'rounded-md px-3 py-2 text-sm ' +
        (mensagem.tipo === 'ok' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700')
      }
    >
      {mensagem.texto}
    </p>
  )
}