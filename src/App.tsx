import { lazy, Suspense } from 'react'
import { Icone, type NomeIcone } from './Icone'
import { ir, useRota } from './rota'
import { Catalogo } from './telas/Catalogo'
import { EditarObra, EditarVisita, NovaVisita, Registro } from './telas/Registro'
import { Exportar } from './telas/Exportar'
import { Obras } from './telas/Obras'
import { DetalheObra } from './telas/DetalheObra'
import { Profissionais } from './telas/Profissionais'

const Mapa = lazy(() => import('./telas/Mapa'))

const ABAS: [NomeIcone, string][] = [
  ['obras', 'Obras'],
  ['mapa', 'Mapa'],
  ['profissionais', 'Profissionais'],
  ['catalogo', 'Catálogo'],
  ['exportar', 'Exportar'],
]

export function App() {
  const [tela, id] = useRota()
  const aba = ABAS.some(([a]) => a === tela)
  return (
    <>
      <Suspense fallback={null}>
        <Tela key={`${tela}/${id}`} tela={tela} id={id} />
      </Suspense>
      {aba && (
        <nav className="abas" aria-label="Seções">
          {ABAS.map(([a, nome]) => (
            <button key={a} aria-current={a === tela ? 'page' : undefined} onClick={() => ir(a, true)}>
              <Icone nome={a} />
              {nome}
            </button>
          ))}
        </nav>
      )}
    </>
  )
}

function Tela({ tela, id }: { tela: string; id: string }) {
  switch (tela) {
    case 'mapa':
      return <Mapa />
    case 'profissionais':
      return <Profissionais />
    case 'catalogo':
      return <Catalogo />
    case 'exportar':
      return <Exportar />
    case 'nova-obra':
      return <Registro />
    case 'nova-visita':
      return id ? <Registro obraId={id} /> : <NovaVisita />
    case 'obra':
      return <DetalheObra id={id} />
    case 'editar-obra':
      return <EditarObra id={id} />
    case 'editar-visita':
      return <EditarVisita id={id} />
    default:
      return <Obras />
  }
}
