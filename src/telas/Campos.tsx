import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { banco, listarCatalogo, listarProfissionais, novoId } from '../banco'
import {
  FASES,
  formatarFone,
  GRUPOS,
  mesmoItem,
  profissionalVazio,
  sugerir,
  TIPOS_PROFISSIONAL,
  type DadosObra,
  type DadosProfissional,
  type DadosVisita,
  type Foto,
  type ItemSugerido,
  type Posicao,
} from '../dominio'
import { adicionarFotos } from '../fotos'
import { obterPosicao } from '../nativo'
import { Icone } from '../Icone'
import { Campo, CampoFotoUnica, CampoTexto, useUrl } from '../pecas'

type Mudar<T> = (parte: Partial<T>) => void

export function CampoGps({ posicao, mudar, automatico }: { posicao?: Posicao; mudar: (p: Posicao | undefined) => void; automatico: boolean }) {
  const [buscando, setBuscando] = useState(false)
  const [erro, setErro] = useState('')
  const [manual, setManual] = useState<string>()
  const iniciou = useRef(false)

  async function capturar() {
    setBuscando(true)
    setErro('')
    try {
      mudar(await obterPosicao())
      setManual(undefined)
    } catch (e) {
      console.error('GPS', e)
      setErro('Não consegui a localização. Veja se o GPS está ligado e se o aplicativo tem permissão, ou digite as coordenadas.')
    } finally {
      setBuscando(false)
    }
  }

  useEffect(() => {
    if (iniciou.current || !automatico || posicao) return
    iniciou.current = true
    void capturar()
  })

  function aplicarManual() {
    const m = manual?.trim().match(/^(-?\d{1,2}(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:[.,]\d+)?)$/)
    const lat = Number(m?.[1].replace(',', '.'))
    const lng = Number(m?.[2].replace(',', '.'))
    if (!m || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      setErro('Use o formato -28.678000, -49.369000 (latitude, longitude).')
      return
    }
    mudar({ lat, lng })
    setManual(undefined)
    setErro('')
  }

  return (
    <div className="gps">
      <p className="gps-valor" aria-live="polite">
        {buscando ? (
          'Buscando o GPS…'
        ) : posicao ? (
          <>
            <b>
              {posicao.lat.toFixed(6)}, {posicao.lng.toFixed(6)}
            </b>
            {posicao.precisao !== undefined && <small>precisão de {posicao.precisao} m</small>}
          </>
        ) : (
          'Sem localização'
        )}
      </p>
      {erro && <p className="erro">{erro}</p>}
      {manual === undefined ? (
        <div className="linha">
          <button type="button" onClick={capturar} disabled={buscando}>
            <Icone nome="localizar" />
            {posicao ? 'Capturar de novo' : 'Capturar'}
          </button>
          <button type="button" onClick={() => setManual(posicao ? `${posicao.lat}, ${posicao.lng}` : '')}>
            <Icone nome="editar" />
            Digitar
          </button>
        </div>
      ) : (
        <>
          <Campo rotulo="Latitude, longitude" valor={manual} mudar={setManual} placeholder="-28.678000, -49.369000" />
          <div className="linha">
            <button type="button" onClick={aplicarManual}>
              Usar coordenadas
            </button>
            <button type="button" onClick={() => setManual(undefined)}>
              Cancelar
            </button>
          </div>
        </>
      )}
    </div>
  )
}

export function CampoFone({ rotulo, valor, mudar }: { rotulo: string; valor: string; mudar: (v: string) => void }) {
  return (
    <Campo rotulo={rotulo} valor={valor} mudar={mudar} type="tel" autoComplete="off" onBlur={() => mudar(formatarFone(valor))} />
  )
}

export function CamposProfissional({ dados, mudar }: { dados: DadosProfissional; mudar: Mudar<DadosProfissional> }) {
  return (
    <>
      <label className="campo">
        <span>Tipo de profissional</span>
        <select value={dados.tipo} onChange={(e) => mudar({ tipo: e.target.value })}>
          {TIPOS_PROFISSIONAL.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <Campo rotulo="Nome completo" valor={dados.nome} mudar={(nome) => mudar({ nome })} autoComplete="off" />
      <CampoFone rotulo="Telefone / WhatsApp" valor={dados.fone} mudar={(fone) => mudar({ fone })} />
      <Campo rotulo="Registro (CAU / CREA)" valor={dados.registro} mudar={(registro) => mudar({ registro })} autoComplete="off" />
      <CampoFotoUnica foto={dados.foto} mudar={(foto) => mudar({ foto })} />
      <CampoTexto rotulo="Observações" valor={dados.obs} mudar={(obs) => mudar({ obs })} />
    </>
  )
}

const NOVO = 'novo'

export function CamposObra(props: {
  dados: DadosObra
  mudar: Mudar<DadosObra>
  novoProf: DadosProfissional | null
  mudarProf: (p: DadosProfissional | null) => void
  gpsAutomatico: boolean
}) {
  const { dados, mudar, novoProf, mudarProf } = props
  const profissionais = useLiveQuery(listarProfissionais) ?? []
  return (
    <>
      <section className="bloco">
        <h2>Localização</h2>
        <CampoGps posicao={dados.posicao} mudar={(posicao) => mudar({ posicao })} automatico={props.gpsAutomatico} />
      </section>
      <section className="bloco">
        <h2>Obra e contatos</h2>
        <Campo rotulo="Nome ou referência da obra" valor={dados.nome} mudar={(nome) => mudar({ nome })} autoComplete="off" />
        <Campo rotulo="Proprietário" valor={dados.proprietario} mudar={(proprietario) => mudar({ proprietario })} autoComplete="off" />
        <CampoFone rotulo="WhatsApp do proprietário" valor={dados.foneProprietario} mudar={(foneProprietario) => mudar({ foneProprietario })} />
        <Campo rotulo="Pedreiro / responsável" valor={dados.pedreiro} mudar={(pedreiro) => mudar({ pedreiro })} autoComplete="off" />
        <CampoFone rotulo="WhatsApp do pedreiro" valor={dados.fonePedreiro} mudar={(fonePedreiro) => mudar({ fonePedreiro })} />
      </section>
      <section className="bloco">
        <h2>Profissional técnico</h2>
        <label className="campo">
          <span>Vinculado à obra</span>
          <select
            value={novoProf ? NOVO : dados.profissionalId}
            onChange={(e) => {
              const novo = e.target.value === NOVO
              mudarProf(novo ? profissionalVazio() : null)
              mudar({ profissionalId: novo ? '' : e.target.value })
            }}
          >
            <option value="">Nenhum</option>
            {profissionais.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome} ({p.tipo})
              </option>
            ))}
            <option value={NOVO}>Cadastrar novo…</option>
          </select>
        </label>
        {novoProf && <CamposProfissional dados={novoProf} mudar={(p) => mudarProf({ ...novoProf, ...p })} />}
      </section>
    </>
  )
}

const paraCampoData = (t: number) => {
  const d = new Date(t)
  return new Date(t - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export function CamposVisita({ visitaId, dados, mudar }: { visitaId: string; dados: DadosVisita; mudar: Mudar<DadosVisita> }) {
  return (
    <>
      <section className="bloco">
        <h2>Fase atual da obra</h2>
        <div className="fases" role="radiogroup" aria-label="Fase atual da obra">
          {FASES.map((f) => (
            <button
              type="button"
              role="radio"
              aria-checked={dados.fase === f.id}
              key={f.id}
              onClick={() => mudar({ fase: f.id })}
            >
              <i style={{ background: f.id === 'outros' ? '#8a969e' : GRUPOS[f.grupo].cor }} />
              {f.nome}
            </button>
          ))}
        </div>
        {dados.fase && (
          <Campo
            rotulo={dados.fase === 'outros' ? 'Qual fase?' : 'Detalhe da fase (opcional)'}
            valor={dados.faseLivre}
            mudar={(faseLivre) => mudar({ faseLivre })}
          />
        )}
      </section>
      <section className="bloco">
        <h2>Fotos</h2>
        <CampoFotos visitaId={visitaId} />
      </section>
      <section className="bloco">
        <h2>Sugestões para esta fase</h2>
        <Sugestoes fase={dados.fase} marcados={dados.interesses} mudar={(interesses) => mudar({ interesses })} />
      </section>
      <section className="bloco">
        <h2>Anotações</h2>
        <Campo
          rotulo="Data da visita"
          type="datetime-local"
          valor={paraCampoData(dados.data)}
          mudar={(v) => v && mudar({ data: new Date(v).getTime() })}
        />
        <CampoTexto rotulo="Observações da visita" valor={dados.obs} mudar={(obs) => mudar({ obs })} />
      </section>
    </>
  )
}

function CampoFotos({ visitaId }: { visitaId: string }) {
  const fotos = useLiveQuery(() => banco.fotos.where('visitaId').equals(visitaId).sortBy('criadaEm'), [visitaId]) ?? []
  const [gravando, setGravando] = useState(0)
  const [erro, setErro] = useState('')

  async function receber(entrada: HTMLInputElement) {
    const arquivos = [...(entrada.files ?? [])]
    entrada.value = ''
    if (!arquivos.length) return
    setErro('')
    setGravando((n) => n + arquivos.length)
    const falhas = await adicionarFotos(visitaId, arquivos)
    setGravando((n) => n - arquivos.length)
    if (falhas.length) setErro(`Não consegui gravar: ${falhas.join(', ')}. Tente de novo ou use uma foto em JPG.`)
  }

  return (
    <>
      <div className="linha">
        <label className="botao">
          <Icone nome="camera" />
          Tirar foto
          <input type="file" accept="image/*" capture="environment" onChange={(e) => receber(e.currentTarget)} />
        </label>
        <label className="botao">
          <Icone nome="adicionar" />
          Da galeria
          <input type="file" accept="image/*" multiple onChange={(e) => receber(e.currentTarget)} />
        </label>
      </div>
      {gravando > 0 && <p aria-live="polite">Gravando {gravando === 1 ? 'a foto' : `${gravando} fotos`}…</p>}
      {erro && <p className="erro">{erro}</p>}
      <Galeria fotos={fotos} aoExcluir={(id) => banco.fotos.delete(id)} />
    </>
  )
}

export function Galeria({ fotos, aoExcluir }: { fotos: Foto[]; aoExcluir?: (id: string) => void }) {
  const [aberta, setAberta] = useState<Foto>()
  if (!fotos.length) return null
  return (
    <>
      <ul className="galeria">
        {fotos.map((f, i) => (
          <li key={f.id}>
            <Miniatura foto={f} rotulo={`Abrir foto ${i + 1}`} abrir={() => setAberta(f)} />
          </li>
        ))}
      </ul>
      {aberta && (
        <Ampliada
          foto={aberta}
          fechar={() => setAberta(undefined)}
          excluir={
            aoExcluir &&
            (() => {
              aoExcluir(aberta.id)
              setAberta(undefined)
            })
          }
        />
      )}
    </>
  )
}

function Miniatura({ foto, rotulo, abrir }: { foto: Foto; rotulo: string; abrir: () => void }) {
  const url = useUrl(foto.miniatura)
  return (
    <button type="button" onClick={abrir} aria-label={rotulo}>
      {url && <img src={url} alt="" />}
    </button>
  )
}

function Ampliada({ foto, fechar, excluir }: { foto: Foto; fechar: () => void; excluir?: () => void }) {
  const url = useUrl(foto.imagem)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => ref.current?.showModal(), [])
  return (
    <dialog ref={ref} className="ampliada" onClose={fechar}>
      {url && <img src={url} alt="Foto da obra" />}
      <div className="linha">
        <button type="button" onClick={fechar}>
          Fechar
        </button>
        {excluir && (
          <button type="button" className="perigo" onClick={excluir}>
            Excluir foto
          </button>
        )}
      </div>
    </dialog>
  )
}

function Sugestoes({ fase, marcados, mudar }: { fase: string; marcados: ItemSugerido[]; mudar: (i: ItemSugerido[]) => void }) {
  const catalogo = useLiveQuery(listarCatalogo) ?? []
  if (!fase) return <p className="nota">Escolha a fase para ver materiais e mão de obra.</p>

  const { meus, outros } = sugerir(fase, catalogo)
  // Um item marcado continua visível mesmo que a fase mude ou ele saia do catálogo.
  const avulsos = marcados.filter((m) => ![...meus, ...outros].some((i) => mesmoItem(i, m)))

  const alternar = (item: ItemSugerido) =>
    mudar(marcados.some((m) => mesmoItem(m, item)) ? marcados.filter((m) => !mesmoItem(m, item)) : [...marcados, item])

  async function guardar(item: ItemSugerido) {
    const igual = catalogo.find((c) => mesmoItem(c, item))
    await banco.catalogo.put(
      igual
        ? { ...igual, fases: [...igual.fases, fase], atualizadoEm: Date.now() }
        : { ...item, id: novoId(), fases: [fase], atualizadoEm: Date.now() },
    )
  }

  const lista = (itens: ItemSugerido[], comGuardar: boolean) =>
    (['material', 'servico'] as const).map((tipo) => {
      const doTipo = itens.filter((i) => i.tipo === tipo)
      if (!doTipo.length) return null
      return (
        <div key={tipo}>
          <h4>{tipo === 'material' ? 'Materiais' : 'Mão de obra'}</h4>
          <ul className="itens">
            {doTipo.map((i) => (
              <li key={i.nome}>
                <label>
                  <input type="checkbox" checked={marcados.some((m) => mesmoItem(m, i))} onChange={() => alternar(i)} />
                  {i.nome}
                </label>
                {comGuardar && (
                  <button type="button" onClick={() => guardar(i)} aria-label={`Pôr ${i.nome} no meu catálogo`}>
                    + catálogo
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )
    })

  return (
    <>
      <p className="nota">Marque o que a obra precisa. Fica guardado na visita.</p>
      <h3>Do meu catálogo</h3>
      {meus.length ? lista(meus, false) : <p className="nota">Nenhum item do seu catálogo serve para esta fase.</p>}
      {outros.length > 0 && (
        <>
          <h3>Outras sugestões</h3>
          {lista(outros, true)}
        </>
      )}
      {avulsos.length > 0 && (
        <>
          <h3>Marcados em outra fase</h3>
          {lista(avulsos, false)}
        </>
      )}
    </>
  )
}
