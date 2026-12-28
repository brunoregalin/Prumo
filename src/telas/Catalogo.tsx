import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { banco, excluirItem, listarCatalogo, novoId } from '../banco'
import { faseDe, FASES, mesmoItem, normalizar, type ItemCatalogo, type ItemSugerido } from '../dominio'
import { Icone } from '../Icone'
import cimento from '../imagens/cimento.jpg'
import tijolo from '../imagens/tijolo-ceramico.jpg'
import tinta from '../imagens/tinta-acrilica.jpg'
import { BotaoExcluir, Busca, Cabecalho, Campo, CampoFotoUnica } from '../pecas'

type Edicao = ItemSugerido & { id?: string; fases: string[]; foto?: string }

const FOTOS_PRONTAS: [string, string][] = [
  ['cimento', cimento],
  ['tijolo', tijolo],
  ['tinta', tinta],
]

const fotoDoItem = (i: ItemCatalogo) =>
  i.foto ?? (i.tipo === 'material' ? FOTOS_PRONTAS.find(([nome]) => normalizar(i.nome).startsWith(nome))?.[1] : undefined)

export function Catalogo() {
  const lista = useLiveQuery(listarCatalogo)
  const [edicao, setEdicao] = useState<Edicao>()
  const [erro, setErro] = useState('')
  const [busca, setBusca] = useState('')
  const [mostrar, setMostrar] = useState<'todos' | ItemSugerido['tipo']>('todos')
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
          <CampoFotoUnica foto={edicao.foto} mudar={(foto) => mudar({ foto })} />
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

  const visiveis = lista.filter((i) => normalizar(i.nome).includes(normalizar(busca)) && (mostrar === 'todos' || i.tipo === mostrar))
  return (
    <main className="com-abas">
      <Cabecalho titulo="Meu catálogo" sub="Materiais e serviços" icone="catalogo">
        <button className="principal" onClick={() => setEdicao({ tipo: 'material', nome: '', fases: [] })}>
          <Icone nome="adicionar" />
          Novo item
        </button>
      </Cabecalho>
      {lista.length > 0 && (
        <>
          <div className="busca-linha">
            <Busca rotulo="Buscar no catálogo" valor={busca} mudar={setBusca} />
          </div>
          <div className="segmentos" role="group" aria-label="Tipo de item">
            {(
              [
                ['todos', 'Todos'],
                ['material', 'Materiais'],
                ['servico', 'Serviços'],
              ] as const
            ).map(([id, nome]) => (
              <button key={id} aria-pressed={mostrar === id} onClick={() => setMostrar(id)}>
                {nome}
              </button>
            ))}
          </div>
        </>
      )}
      {(['material', 'servico'] as const).map((tipo) => {
        const itens = visiveis.filter((i) => i.tipo === tipo)
        if (!itens.length) return null
        return (
          <section key={tipo}>
            <h2 className="titulo-lista">{tipo === 'material' ? 'Materiais' : 'Serviços e mão de obra'}</h2>
            <ul className="cartoes">
              {itens.map((i) => (
                <li key={i.id}>
                  <button onClick={() => setEdicao(i)}>
                    {fotoDoItem(i) ? (
                      <img className="foto-item" src={fotoDoItem(i)} alt="" />
                    ) : (
                      <span className="foto-item">
                        <Icone nome={tipo === 'material' ? 'catalogo' : 'servicos'} />
                      </span>
                    )}
                    <span className="cartao-texto">
                      <b>{i.nome}</b>
                      <span>{i.fases.map((f) => faseDe(f)?.nome).join(', ')}</span>
                    </span>
                    <Icone nome="avancar" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      {lista.length > 0 && !visiveis.length && <p className="vazio">Nenhum item encontrado.</p>}
      {!lista.length && (
        <p className="vazio">
          Cadastre os materiais e serviços que você oferece. Na visita, eles aparecem primeiro quando servirem para a fase da obra.
        </p>
      )}
    </main>
  )
}
