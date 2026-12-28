import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { banco, listarObras, listarVisitas, novoId } from '../banco'
import {
  distancia,
  obraVazia,
  textoDistancia,
  ultimaVisita,
  visitaVazia,
  type DadosObra,
  type DadosProfissional,
  type DadosVisita,
  type Posicao,
} from '../dominio'
import { obterPosicao } from '../nativo'
import { Icone } from '../Icone'
import { Cabecalho, SeloFase } from '../pecas'
import { concluir, ir, voltar } from '../rota'
import { CampoGps, CamposObra, CamposVisita } from './Campos'

interface Rascunho {
  visitaId: string
  obra: DadosObra
  visita: DadosVisita
  novoProf: DadosProfissional | null
}

/**
 * Formulário gravado a cada alteração: o Android costuma encerrar o aplicativo enquanto a câmera
 * está aberta, e sem isso o preenchimento seria perdido.
 */
function useRascunho(id: string) {
  const [dados, setDados] = useState<Rascunho>()
  const [recuperado, setRecuperado] = useState(false)
  const encerrado = useRef(false)

  const novo = (): Rascunho => ({ visitaId: novoId(), obra: obraVazia(), visita: visitaVazia(), novoProf: null })

  useEffect(() => {
    let ativo = true
    void banco.rascunhos.get(id).then((r) => {
      if (!ativo) return
      setDados((r?.dados as Rascunho) ?? novo())
      setRecuperado(!!r)
    })
    return () => {
      ativo = false
    }
  }, [id])

  useEffect(() => {
    if (dados && !encerrado.current) void banco.rascunhos.put({ id, dados })
  }, [id, dados])

  const mudar = (f: (r: Rascunho) => Rascunho) => setDados((r) => r && f(r))

  async function descartar() {
    if (dados) await banco.fotos.where('visitaId').equals(dados.visitaId).delete()
    setRecuperado(false)
    setDados(novo())
  }

  return { dados, mudar, recuperado, descartar, encerrado }
}

const limpar = (o: DadosObra): DadosObra => ({
  ...o,
  nome: o.nome.trim(),
  proprietario: o.proprietario.trim(),
  pedreiro: o.pedreiro.trim(),
})

/** Grava o profissional digitado junto com a obra e devolve o id a vincular. */
async function gravarProfissional(novoProf: DadosProfissional | null, atual: string) {
  if (!novoProf?.nome.trim()) return atual
  const id = novoId()
  await banco.profissionais.add({ ...novoProf, nome: novoProf.nome.trim(), id, atualizadoEm: Date.now() })
  return id
}

function BarraSalvar({ rotulo, erro, salvar }: { rotulo: string; erro: string; salvar: () => Promise<void> }) {
  const [salvando, setSalvando] = useState(false)
  const [falha, setFalha] = useState('')
  return (
    <div className="barra-salvar">
      {(erro || falha) && (
        <p className="erro" role="alert">
          {erro || falha}
        </p>
      )}
      <button
        className="principal"
        disabled={salvando}
        onClick={async () => {
          setSalvando(true)
          setFalha('')
          try {
            await salvar()
          } catch (e) {
            console.error('Salvar', e)
            setFalha('Não consegui salvar. Confira se há espaço livre no aparelho e tente de novo.')
          } finally {
            setSalvando(false)
          }
        }}
      >
        <Icone nome="salvar" />
        {rotulo}
      </button>
    </div>
  )
}

const validarVisita = (v: DadosVisita) =>
  !v.fase ? 'Escolha a fase atual da obra.' : v.fase === 'outros' && !v.faseLivre.trim() ? 'Escreva qual é a fase.' : ''

const validarObra = (o: DadosObra, p: DadosProfissional | null) =>
  !o.nome.trim() ? 'Dê um nome ou referência para a obra.' : p && !p.nome.trim() ? 'Informe o nome do profissional técnico.' : ''

export function Registro({ obraId }: { obraId?: string }) {
  const { dados, mudar, recuperado, descartar, encerrado } = useRascunho(obraId ? `visita:${obraId}` : 'nova-obra')
  const obra = useLiveQuery(() => (obraId ? banco.obras.get(obraId) : undefined), [obraId])
  const [erro, setErro] = useState('')
  if (!dados) return null

  async function salvar() {
    const { visitaId, obra: o, visita, novoProf } = dados!
    const problema = (obraId ? '' : validarObra(o, novoProf)) || validarVisita(visita)
    setErro(problema)
    if (problema) return
    const id = obraId ?? novoId()
    const agora = Date.now()
    await banco.transaction('rw', [banco.obras, banco.profissionais, banco.visitas, banco.rascunhos], async () => {
      if (!obraId) {
        const profissionalId = await gravarProfissional(novoProf, o.profissionalId)
        await banco.obras.add({ ...limpar(o), profissionalId, id, criadaEm: agora, atualizadoEm: agora })
      }
      await banco.visitas.add({
        ...visita,
        posicao: obraId ? visita.posicao : o.posicao,
        id: visitaId,
        obraId: id,
        atualizadoEm: agora,
      })
      await banco.rascunhos.delete(obraId ? `visita:${obraId}` : 'nova-obra')
    })
    encerrado.current = true
    concluir(`obra/${id}`)
  }

  const problemaAtual = erro && ((obraId ? '' : validarObra(dados.obra, dados.novoProf)) || validarVisita(dados.visita))
  const longe = obra?.posicao && dados.visita.posicao ? distancia(obra.posicao, dados.visita.posicao) : 0

  return (
    <main className="formulario">
      <Cabecalho titulo={obraId ? 'Nova visita' : 'Nova obra'} sub={obra?.nome} comVoltar />
      {recuperado && (
        <div className="aviso">
          <p>Este registro ficou pela metade e foi recuperado.</p>
          <button type="button" onClick={descartar}>
            Começar do zero
          </button>
        </div>
      )}
      {obraId ? (
        <section className="bloco">
          <h2>Localização da visita</h2>
          <CampoGps
            key={dados.visitaId}
            automatico
            posicao={dados.visita.posicao}
            mudar={(posicao) => mudar((r) => ({ ...r, visita: { ...r.visita, posicao } }))}
          />
          {longe > 300 && <p className="erro">Você está a {textoDistancia(longe)} do ponto cadastrado desta obra.</p>}
        </section>
      ) : (
        <CamposObra
          key={dados.visitaId}
          gpsAutomatico
          dados={dados.obra}
          mudar={(p) => mudar((r) => ({ ...r, obra: { ...r.obra, ...p } }))}
          novoProf={dados.novoProf}
          mudarProf={(novoProf) => mudar((r) => ({ ...r, novoProf }))}
        />
      )}
      <CamposVisita
        visitaId={dados.visitaId}
        dados={dados.visita}
        mudar={(p) => mudar((r) => ({ ...r, visita: { ...r.visita, ...p } }))}
      />
      <BarraSalvar rotulo={obraId ? 'Salvar visita' : 'Salvar obra e visita'} erro={problemaAtual} salvar={salvar} />
    </main>
  )
}

export function NovaVisita() {
  const obras = useLiveQuery(listarObras)
  const visitas = useLiveQuery(listarVisitas) ?? []
  const [aqui, setAqui] = useState<Posicao>()
  const [semGps, setSemGps] = useState(false)
  useEffect(() => {
    obterPosicao().then(setAqui, () => setSemGps(true))
  }, [])
  if (!obras) return null

  const lista = obras
    .map((o) => ({ o, m: aqui && o.posicao ? distancia(aqui, o.posicao) : Infinity }))
    .sort((a, b) => (a.m === b.m ? a.o.nome.localeCompare(b.o.nome, 'pt-BR') : a.m - b.m))

  return (
    <main>
      <Cabecalho titulo="Nova visita" sub="Qual obra você está visitando?" comVoltar />
      <p className="nota margem" aria-live="polite">
        {aqui ? 'As mais próximas de você aparecem primeiro.' : semGps ? 'Sem GPS agora. Lista em ordem alfabética.' : 'Buscando o GPS…'}
      </p>
      <ul className="cartoes">
        {lista.map(({ o, m }) => (
          <li key={o.id}>
            <button onClick={() => ir(`nova-visita/${o.id}`, true)}>
              <span className="cartao-texto">
                <b>{o.nome}</b>
                <SeloFase visita={ultimaVisita(visitas.filter((v) => v.obraId === o.id))} />
                {m !== Infinity && <small>a {textoDistancia(m)}</small>}
              </span>
              <Icone nome="avancar" />
            </button>
          </li>
        ))}
      </ul>
      {!lista.length && (
        <div className="vazio">
          <p>Nenhuma obra cadastrada ainda.</p>
          <button className="principal" onClick={() => ir('nova-obra', true)}>
            Cadastrar a primeira
          </button>
        </div>
      )}
    </main>
  )
}

export function EditarObra({ id }: { id: string }) {
  const [dados, setDados] = useState<DadosObra>()
  const [novoProf, setNovoProf] = useState<DadosProfissional | null>(null)
  const [erro, setErro] = useState('')
  useEffect(() => {
    void banco.obras.get(id).then(setDados)
  }, [id])
  if (!dados) return null

  async function salvar() {
    const problema = validarObra(dados!, novoProf)
    setErro(problema)
    if (problema) return
    await banco.transaction('rw', banco.obras, banco.profissionais, async () => {
      const profissionalId = await gravarProfissional(novoProf, dados!.profissionalId)
      await banco.obras.update(id, { ...limpar(dados!), profissionalId, atualizadoEm: Date.now() })
    })
    voltar(`obra/${id}`)
  }

  return (
    <main className="formulario">
      <Cabecalho titulo="Editar obra" comVoltar />
      <CamposObra
        gpsAutomatico={false}
        dados={dados}
        mudar={(p) => setDados((d) => d && { ...d, ...p })}
        novoProf={novoProf}
        mudarProf={setNovoProf}
      />
      <BarraSalvar rotulo="Salvar alterações" erro={erro} salvar={salvar} />
    </main>
  )
}

export function EditarVisita({ id }: { id: string }) {
  const [dados, setDados] = useState<DadosVisita & { obraId: string }>()
  const [erro, setErro] = useState('')
  useEffect(() => {
    void banco.visitas.get(id).then(setDados)
  }, [id])
  if (!dados) return null

  async function salvar() {
    const problema = validarVisita(dados!)
    setErro(problema)
    if (problema) return
    await banco.visitas.update(id, { ...dados!, atualizadoEm: Date.now() })
    voltar(`obra/${dados!.obraId}`)
  }

  return (
    <main className="formulario">
      <Cabecalho titulo="Editar visita" sub="Fotos incluídas ou excluídas aqui valem na hora" comVoltar />
      <CamposVisita visitaId={id} dados={dados} mudar={(p) => setDados((d) => d && { ...d, ...p })} />
      <BarraSalvar rotulo="Salvar alterações" erro={erro} salvar={salvar} />
    </main>
  )
}
