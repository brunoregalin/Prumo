import { useLiveQuery } from 'dexie-react-hooks'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState } from 'react'
import { listarObras, listarVisitas } from '../banco'
import { GRUPOS, grupoDaVisita, linkRota, normalizar, ultimaVisita, type Grupo } from '../dominio'
import { Icone } from '../Icone'
import marcador from '../imagens/marcador-obra.svg'
import { obterPosicao } from '../nativo'
import { Busca, SeloFase, useUrl } from '../pecas'
import { ir } from '../rota'
import { useFotoDaObra } from './Obras'

const TODOS = Object.keys(GRUPOS) as Grupo[]

export default function Mapa() {
  const obras = useLiveQuery(listarObras)
  const visitas = useLiveQuery(listarVisitas)
  const div = useRef<HTMLDivElement>(null)
  const mapa = useRef<L.Map>(undefined)
  const [busca, setBusca] = useState('')
  const [grupos, setGrupos] = useState(TODOS)
  const [comCamadas, setComCamadas] = useState(false)
  const [escolhida, setEscolhida] = useState<string>()
  const [erro, setErro] = useState('')

  useEffect(() => {
    const m = L.map(div.current!, { zoomControl: false }).setView([-14.2, -51.9], 4)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m)
    m.on('click', () => setEscolhida(undefined))
    mapa.current = m
    return () => void m.remove()
  }, [])

  useEffect(() => {
    if (!obras || !visitas) return
    const pontos = obras.flatMap((o) => {
      const grupo = grupoDaVisita(ultimaVisita(visitas.filter((v) => v.obraId === o.id)))
      const achou = normalizar(`${o.nome} ${o.proprietario} ${o.pedreiro}`).includes(normalizar(busca))
      if (!o.posicao || !achou || !grupos.includes(grupo)) return []
      const icone = L.divIcon({
        className: 'pino',
        html: `<img src="${marcador}" alt=""><i style="background:${GRUPOS[grupo].cor}"></i>`,
        iconSize: [44, 55],
        iconAnchor: [22, 54],
      })
      return [L.marker([o.posicao.lat, o.posicao.lng], { icon: icone, title: o.nome }).on('click', () => setEscolhida(o.id))]
    })
    const camada = L.featureGroup(pontos).addTo(mapa.current!)
    if (pontos.length) mapa.current!.fitBounds(camada.getBounds().pad(0.3), { maxZoom: 16 })
    return () => void camada.remove()
  }, [obras, visitas, busca, grupos])

  async function localizar() {
    setErro('')
    try {
      const p = await obterPosicao()
      mapa.current?.setView([p.lat, p.lng], 16)
      L.circleMarker([p.lat, p.lng], { radius: 9, color: '#fff', weight: 3, fillColor: '#2F7FF0', fillOpacity: 1 }).addTo(mapa.current!)
    } catch {
      setErro('Não consegui a sua localização.')
    }
  }

  const obra = obras?.find((o) => o.id === escolhida)
  const url = useUrl(useFotoDaObra(obra?.id)?.miniatura)

  return (
    <main className="com-abas tela-mapa">
      <header className="cabecalho">
        <div className="cabecalho-topo">
          <div>
            <h1>Mapa</h1>
          </div>
          <button className="voltar" aria-label="Escolher o que aparece no mapa" aria-expanded={comCamadas} onClick={() => setComCamadas(!comCamadas)}>
            <Icone nome="camadas" />
          </button>
        </div>
      </header>
      <div className="mapa-area">
        <div ref={div} className="mapa" />
        <div className="mapa-topo">
          <Busca rotulo="Buscar no mapa" valor={busca} mudar={setBusca} />
          {comCamadas && (
            <fieldset className="camadas">
              {TODOS.map((g) => (
                <label key={g} className="marcar">
                  <input
                    type="checkbox"
                    checked={grupos.includes(g)}
                    onChange={(e) => setGrupos(e.target.checked ? [...grupos, g] : grupos.filter((x) => x !== g))}
                  />
                  <i style={{ background: GRUPOS[g].cor }} />
                  {GRUPOS[g].nome}
                </label>
              ))}
            </fieldset>
          )}
          {erro && <p className="erro camadas">{erro}</p>}
        </div>
        {!comCamadas && (
          <div className="mapa-botoes">
            <button aria-label="Aproximar" onClick={() => mapa.current?.zoomIn()}>
              <Icone nome="adicionar" />
            </button>
            <button aria-label="Afastar" onClick={() => mapa.current?.zoomOut()}>
              <Icone nome="remover" />
            </button>
            <button aria-label="Ir para onde estou" onClick={localizar}>
              <Icone nome="localizar" />
            </button>
          </div>
        )}
        {obra?.posicao && (
          <section className="mapa-cartao">
            <button onClick={() => ir(`obra/${obra.id}`)}>
              {url && <img className="foto-item" src={url} alt="" />}
              <span className="cartao-texto">
                <b>{obra.nome}</b>
                <SeloFase visita={ultimaVisita((visitas ?? []).filter((v) => v.obraId === obra.id))} />
              </span>
              <Icone nome="avancar" />
            </button>
            <a href={linkRota(obra.posicao)} target="_blank" rel="noreferrer">
              <Icone nome="rota" />
              Traçar rota
            </a>
          </section>
        )}
      </div>
    </main>
  )
}
