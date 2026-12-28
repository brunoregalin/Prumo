import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { listarObras, listarVisitas } from '../banco'
import { dataCurta, GRUPOS, grupoDaVisita, normalizar, ultimaVisita, type Grupo } from '../dominio'
import { Cabecalho, SeloFase } from '../pecas'
import { ir } from '../rota'

export function Obras() {
  const obras = useLiveQuery(listarObras)
  const visitas = useLiveQuery(listarVisitas)
  const [busca, setBusca] = useState('')
  const [grupo, setGrupo] = useState<Grupo>()
  if (!obras || !visitas) return null

  const todas = obras.map((o) => ({ o, v: ultimaVisita(visitas.filter((v) => v.obraId === o.id)) }))
  const termo = normalizar(busca)
  const lista = todas
    .filter(({ o }) => normalizar(`${o.nome} ${o.proprietario} ${o.pedreiro}`).includes(termo))
    .filter(({ v }) => !grupo || (v && grupoDaVisita(v) === grupo))
    .sort((a, b) => (b.v?.data ?? b.o.criadaEm) - (a.v?.data ?? a.o.criadaEm))

  return (
    <main className="com-abas">
      <Cabecalho titulo="Prumo" sub={obras.length === 1 ? '1 obra cadastrada' : `${obras.length} obras cadastradas`} />
      <div className="acoes">
        <button className="principal" onClick={() => ir('nova-obra')}>
          Nova Obra
        </button>
        <button className="principal claro" onClick={() => ir('nova-visita')}>
          Nova Visita
        </button>
      </div>
      {obras.length > 0 && (
        <>
          <input
            className="busca"
            type="search"
            placeholder="Buscar obra, proprietário ou pedreiro"
            aria-label="Buscar obra"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
          <div className="filtros" role="group" aria-label="Filtrar por fase">
            {(Object.keys(GRUPOS) as Grupo[]).map((g) => (
              <button key={g} aria-pressed={grupo === g} onClick={() => setGrupo(grupo === g ? undefined : g)}>
                <i style={{ background: GRUPOS[g].cor }} />
                <span>{GRUPOS[g].nome}</span>
                <b>{todas.filter(({ v }) => v && grupoDaVisita(v) === g).length}</b>
              </button>
            ))}
          </div>
        </>
      )}
      <ul className="lista">
        {lista.map(({ o, v }) => (
          <li key={o.id}>
            <button onClick={() => ir(`obra/${o.id}`)}>
              <b>{o.nome}</b>
              <SeloFase visita={v} />
              <small>
                {[o.proprietario, v ? `visitada em ${dataCurta(v.data)}` : 'sem visita'].filter(Boolean).join(' · ')}
              </small>
            </button>
          </li>
        ))}
      </ul>
      {!lista.length && (
        <div className="vazio">
          <p>
            {obras.length
              ? 'Nenhuma obra com esse filtro.'
              : 'Chegou na obra? Toque em Nova Obra: a localização é capturada sozinha e tudo fica salvo no aparelho, mesmo sem internet.'}
          </p>
        </div>
      )}
    </main>
  )
}
