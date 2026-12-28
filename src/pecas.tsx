import { useEffect, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { Icone, type NomeIcone } from './Icone'
import { fotoQuadrada } from './fotos'
import { GRUPOS, grupoDaVisita, nomeDaFase, type Visita } from './dominio'
import { voltar } from './rota'

export function Cabecalho(props: {
  titulo: string
  sub?: string
  comVoltar?: boolean
  icone?: NomeIcone
  marca?: string
  children?: ReactNode
}) {
  return (
    <header className="cabecalho">
      <div className="cabecalho-topo">
        {props.comVoltar && (
          <button className="voltar" onClick={() => voltar()} aria-label="Voltar">
            <Icone nome="voltar" />
          </button>
        )}
        {props.marca && <img src={props.marca} alt="" />}
        <div>
          <h1>{props.titulo}</h1>
          {props.sub && <p>{props.sub}</p>}
        </div>
        {props.icone && <Icone nome={props.icone} />}
      </div>
      {props.children && <div className="acoes">{props.children}</div>}
    </header>
  )
}

export function Busca({ rotulo, valor, mudar }: { rotulo: string; valor: string; mudar: (v: string) => void }) {
  return (
    <label className="busca">
      <Icone nome="buscar" />
      <input type="search" placeholder={rotulo} aria-label={rotulo} value={valor} onChange={(e) => mudar(e.target.value)} />
    </label>
  )
}

export function CampoFotoUnica({ foto, mudar }: { foto?: string; mudar: (f: string | undefined) => void }) {
  const [erro, setErro] = useState('')
  return (
    <div className="foto-unica">
      {foto && <img src={foto} alt="Foto atual" />}
      <label className="botao">
        <Icone nome="camera" />
        {foto ? 'Trocar foto' : 'Adicionar foto'}
        <input
          type="file"
          accept="image/*"
          onChange={(e) => {
            const arquivo = e.target.files?.[0]
            e.target.value = ''
            setErro('')
            if (arquivo) fotoQuadrada(arquivo).then(mudar, () => setErro('Não consegui ler esta foto. Tente uma em JPG.'))
          }}
        />
      </label>
      {foto && (
        <button type="button" onClick={() => mudar(undefined)}>
          Remover
        </button>
      )}
      {erro && <p className="erro">{erro}</p>}
    </div>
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

const ICONE_DA_FASE: Record<string, NomeIcone> = {
  fundacao: 'fundacao',
  alvenaria: 'alvenaria',
  cobertura: 'casa',
  instalacoes: 'servicos',
  pintura: 'pintura',
}

export function SeloFase({ visita }: { visita: Visita | undefined }) {
  const icone = visita && ICONE_DA_FASE[visita.fase]
  return (
    <span className={`selo ${visita ? grupoDaVisita(visita) : ''}`}>
      {icone ? <Icone nome={icone} /> : <i style={{ background: visita ? GRUPOS[grupoDaVisita(visita)].cor : '#8a969e' }} />}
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
