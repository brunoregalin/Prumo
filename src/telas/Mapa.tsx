import { useLiveQuery } from 'dexie-react-hooks'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'
import { listarObras, listarVisitas } from '../banco'
import { GRUPOS, grupoDaVisita, nomeDaFase, ultimaVisita } from '../dominio'
import { Cabecalho } from '../pecas'
import { ir } from '../rota'

export default function Mapa() {
  const obras = useLiveQuery(listarObras)
  const visitas = useLiveQuery(listarVisitas)
  const div = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!div.current || !obras || !visitas) return
    const mapa = L.map(div.current).setView([-14.2, -51.9], 4)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap',
    }).addTo(mapa)
    const pontos = obras.flatMap((o) => {
      if (!o.posicao) return []
      const v = ultimaVisita(visitas.filter((x) => x.obraId === o.id))
      const conteudo = document.createElement('button')
      conteudo.className = 'balao'
      conteudo.append(Object.assign(document.createElement('b'), { textContent: o.nome }), nomeDaFase(v))
      conteudo.onclick = () => ir(`obra/${o.id}`)
      return [
        L.circleMarker([o.posicao.lat, o.posicao.lng], {
          radius: 11,
          color: '#fff',
          weight: 3,
          fillColor: GRUPOS[grupoDaVisita(v)].cor,
          fillOpacity: 1,
        })
          .bindPopup(conteudo)
          .addTo(mapa),
      ]
    })
    if (pontos.length) mapa.fitBounds(L.featureGroup(pontos).getBounds().pad(0.2), { maxZoom: 16 })
    return () => void mapa.remove()
  }, [obras, visitas])

  return (
    <main className="com-abas tela-mapa">
      <Cabecalho titulo="Mapa" sub="O fundo precisa de internet; os pontos, não" />
      <div ref={div} className="mapa" />
    </main>
  )
}
