import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { banco, excluirProfissional, listarObras, listarProfissionais, novoId } from '../banco'
import { normalizar, profissionalVazio, type DadosProfissional } from '../dominio'
import { Icone } from '../Icone'
import { BotaoExcluir, Busca, Cabecalho } from '../pecas'
import { CamposProfissional } from './Campos'

const iniciais = (nome: string) => {
  const partes = nome.trim().split(/\s+/)
  return (partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase()
}

export function Profissionais() {
  const lista = useLiveQuery(listarProfissionais)
  const obras = useLiveQuery(listarObras) ?? []
  const [edicao, setEdicao] = useState<{ id?: string; dados: DadosProfissional }>()
  const [erro, setErro] = useState('')
  const [busca, setBusca] = useState('')
  if (!lista) return null

  if (edicao) {
    const { id, dados } = edicao
    const fechar = () => {
      setErro('')
      setEdicao(undefined)
      scrollTo(0, 0)
    }
    return (
      <main className="com-abas">
        <Cabecalho titulo={id ? 'Editar profissional' : 'Novo profissional'} />
        <section className="bloco">
          <CamposProfissional dados={dados} mudar={(p) => setEdicao({ id, dados: { ...dados, ...p } })} />
          {erro && <p className="erro">{erro}</p>}
          <button
            className="principal"
            onClick={async () => {
              if (!dados.nome.trim()) return setErro('Informe o nome do profissional.')
              await banco.profissionais.put({ ...dados, nome: dados.nome.trim(), id: id ?? novoId(), atualizadoEm: Date.now() })
              fechar()
            }}
          >
            Salvar
          </button>
          <button onClick={fechar}>Cancelar</button>
          {id && (
            <BotaoExcluir
              pergunta="Excluir este profissional? As obras vinculadas ficam sem profissional técnico."
              aoConfirmar={async () => {
                await excluirProfissional(id)
                fechar()
              }}
            >
              Excluir profissional
            </BotaoExcluir>
          )}
        </section>
      </main>
    )
  }

  const visiveis = lista.filter((p) => normalizar(`${p.nome} ${p.tipo}`).includes(normalizar(busca)))
  return (
    <main className="com-abas">
      <Cabecalho
        titulo="Profissionais"
        icone="profissionais"
        sub={lista.length === 1 ? '1 profissional cadastrado' : `${lista.length} profissionais cadastrados`}
      >
        <button className="principal" onClick={() => setEdicao({ dados: profissionalVazio() })}>
          <Icone nome="adicionar" />
          Novo profissional
        </button>
      </Cabecalho>
      {lista.length > 0 && (
        <div className="busca-linha">
          <Busca rotulo="Buscar profissional" valor={busca} mudar={setBusca} />
        </div>
      )}
      <ul className="cartoes">
        {visiveis.map((p) => {
          const n = obras.filter((o) => o.profissionalId === p.id).length
          return (
            <li key={p.id}>
              <button onClick={() => setEdicao({ id: p.id, dados: p })}>
                {p.foto ? <img className="avatar" src={p.foto} alt="" /> : <span className="avatar">{iniciais(p.nome)}</span>}
                <span className="cartao-texto">
                  <b>{p.nome}</b>
                  <span>{[p.tipo, p.registro].filter(Boolean).join(' · ')}</span>
                  <span className="com-icone">
                    <Icone nome="obras" />
                    {n === 1 ? '1 obra vinculada' : `${n} obras vinculadas`}
                  </span>
                </span>
                <Icone nome="avancar" />
              </button>
            </li>
          )
        })}
      </ul>
      {lista.length > 0 && !visiveis.length && <p className="vazio">Nenhum profissional com esse nome.</p>}
      {!lista.length && <p className="vazio">Você também pode cadastrar o profissional direto no registro da obra.</p>}
    </main>
  )
}
