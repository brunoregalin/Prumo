import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { banco, excluirItem, listarCatalogo, novoId } from '../banco'
import { faseDe, FASES, mesmoItem, type ItemSugerido } from '../dominio'
import { BotaoExcluir, Cabecalho, Campo } from '../pecas'

type Edicao = ItemSugerido & { id?: string; fases: string[] }

export function Catalogo() {
  const lista = useLiveQuery(listarCatalogo)
  const [edicao, setEdicao] = useState<Edicao>()
  const [erro, setErro] = useState('')
  if (!lista) return null

  if (edicao) {
    const mudar = (p: Partial<Edicao>) => setEdicao({ ...edicao, ...p })
    const fechar = () => {
      setErro('')
      setEdicao(undefined)
      scrollTo(0, 0)
    }
    const salvar = async () => {
      const nome = edicao.nome.trim()
      if (!nome) return setErro('Escreva o nome do item.')
      if (!edicao.fases.length) return setErro('Marque pelo menos uma fase.')
      if (lista.some((i) => i.id !== edicao.id && mesmoItem(i, edicao))) return setErro('Este item já está no catálogo.')
      await banco.catalogo.put({ ...edicao, nome, id: edicao.id ?? novoId(), atualizadoEm: Date.now() })
      fechar()
    }
    return (
      <main className="com-abas">
        <Cabecalho titulo={edicao.id ? 'Editar item' : 'Novo item'} />
        <section className="bloco">
          <label className="campo">
            <span>Tipo</span>
            <select value={edicao.tipo} onChange={(e) => mudar({ tipo: e.target.value as Edicao['tipo'] })}>
              <option value="material">Material de construção</option>
              <option value="servico">Serviço / mão de obra</option>
            </select>
          </label>
          <Campo rotulo="Nome" valor={edicao.nome} mudar={(nome) => mudar({ nome })} autoComplete="off" />
          <fieldset>
            <legend>Fases em que você oferece</legend>
            <ul className="itens">
              {FASES.map((f) => (
                <li key={f.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={edicao.fases.includes(f.id)}
                      onChange={(e) =>
                        mudar({ fases: e.target.checked ? [...edicao.fases, f.id] : edicao.fases.filter((x) => x !== f.id) })
                      }
                    />
                    {f.nome}
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
          {erro && <p className="erro">{erro}</p>}
          <button className="principal" onClick={salvar}>
            Salvar
          </button>
          <button onClick={fechar}>Cancelar</button>
          {edicao.id && (
            <BotaoExcluir
              pergunta="Tirar este item do catálogo?"
              aoConfirmar={async () => {
                await excluirItem(edicao.id!)
                fechar()
              }}
            >
              Excluir item
            </BotaoExcluir>
          )}
        </section>
      </main>
    )
  }

  return (
    <main className="com-abas">
      <Cabecalho titulo="Meu catálogo" sub="O que você pode intermediar em cada fase" />
      <div className="acoes">
        <button className="principal" onClick={() => setEdicao({ tipo: 'material', nome: '', fases: [] })}>
          Novo item
        </button>
      </div>
      {(['material', 'servico'] as const).map((tipo) => {
        const itens = lista.filter((i) => i.tipo === tipo)
        if (!itens.length) return null
        return (
          <section key={tipo}>
            <h2 className="titulo-lista">{tipo === 'material' ? 'Materiais' : 'Serviços e mão de obra'}</h2>
            <ul className="lista">
              {itens.map((i) => (
                <li key={i.id}>
                  <button onClick={() => setEdicao(i)}>
                    <b>{i.nome}</b>
                    <small>{i.fases.map((f) => faseDe(f)?.nome).join(', ')}</small>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      {!lista.length && (
        <p className="vazio">
          Cadastre os materiais e serviços que você oferece. Na visita, eles aparecem primeiro quando servirem para a fase da obra.
        </p>
      )}
    </main>
  )
}
