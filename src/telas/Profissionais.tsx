import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { banco, excluirProfissional, listarObras, listarProfissionais, novoId } from '../banco'
import { profissionalVazio, type DadosProfissional } from '../dominio'
import { BotaoExcluir, Cabecalho } from '../pecas'
import { CamposProfissional } from './Campos'

export function Profissionais() {
  const lista = useLiveQuery(listarProfissionais)
  const obras = useLiveQuery(listarObras) ?? []
  const [edicao, setEdicao] = useState<{ id?: string; dados: DadosProfissional }>()
  const [erro, setErro] = useState('')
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

  return (
    <main className="com-abas">
      <Cabecalho titulo="Profissionais" sub="Arquitetos, engenheiros e técnicos" />
      <div className="acoes">
        <button className="principal" onClick={() => setEdicao({ dados: profissionalVazio() })}>
          Novo profissional
        </button>
      </div>
      <ul className="lista">
        {lista.map((p) => {
          const n = obras.filter((o) => o.profissionalId === p.id).length
          return (
            <li key={p.id}>
              <button onClick={() => setEdicao({ id: p.id, dados: p })}>
                <b>{p.nome}</b>
                <span>{[p.tipo, p.registro].filter(Boolean).join(' · ')}</span>
                <small>{[p.fone, n === 1 ? '1 obra' : `${n} obras`].filter(Boolean).join(' · ')}</small>
              </button>
            </li>
          )
        })}
      </ul>
      {!lista.length && <p className="vazio">Você também pode cadastrar o profissional direto no registro da obra.</p>}
    </main>
  )
}
