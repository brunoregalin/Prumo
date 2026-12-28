import { useEffect, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { GRUPOS, grupoDaVisita, nomeDaFase, type Visita } from './dominio'
import { voltar } from './rota'

export function Cabecalho({ titulo, sub, comVoltar }: { titulo: string; sub?: string; comVoltar?: boolean }) {
  return (
    <header className="cabecalho">
      {comVoltar && (
        <button className="voltar" onClick={() => voltar()} aria-label="Voltar">
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.5" />
          </svg>
        </button>
      )}
      <div>
        <h1>{titulo}</h1>
        {sub && <p>{sub}</p>}
      </div>
    </header>
  )
}

type PropsCampo = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> & {
  rotulo: string
  valor: string
  mudar: (v: string) => void
}

export function Campo({ rotulo, valor, mudar, ...resto }: PropsCampo) {
  return (
    <label className="campo">
      <span>{rotulo}</span>
      <input value={valor} onChange={(e) => mudar(e.target.value)} {...resto} />
    </label>
  )
}

export function CampoTexto({ rotulo, valor, mudar }: { rotulo: string; valor: string; mudar: (v: string) => void }) {
  return (
    <label className="campo">
      <span>{rotulo}</span>
      <textarea rows={3} value={valor} onChange={(e) => mudar(e.target.value)} />
    </label>
  )
}

export function SeloFase({ visita }: { visita: Visita | undefined }) {
  return (
    <span className="selo">
      <i style={{ background: visita ? GRUPOS[grupoDaVisita(visita)].cor : '#8a969e' }} />
      {nomeDaFase(visita)}
    </span>
  )
}

export function BotaoExcluir({ children, pergunta, aoConfirmar }: { children: ReactNode; pergunta: string; aoConfirmar: () => void }) {
  const [perguntando, setPerguntando] = useState(false)
  if (!perguntando)
    return (
      <button type="button" className="perigo" onClick={() => setPerguntando(true)}>
        {children}
      </button>
    )
  return (
    <div className="confirmar" role="alert">
      <p>{pergunta}</p>
      <button type="button" className="perigo cheio" onClick={aoConfirmar}>
        Excluir
      </button>
      <button type="button" onClick={() => setPerguntando(false)}>
        Manter
      </button>
    </div>
  )
}

export function useUrl(blob: Blob | undefined) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!blob) return
    const u = URL.createObjectURL(blob)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [blob])
  return url
}
