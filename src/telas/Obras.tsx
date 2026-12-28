import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { banco, listarObras, listarVisitas } from '../banco'
import { dataCurta, FASES, GRUPOS, grupoDaVisita, normalizar, ultimaVisita, type Grupo, type Obra, type Visita } from '../dominio'
import { Icone } from '../Icone'
import simbolo from '../imagens/Prumo-simbolo-branco.svg'
import { Busca, Cabecalho, SeloFase, useUrl } from '../pecas'
import { ir } from '../rota'

/** Foto mais recente da obra, procurando da última visita para trás. */
export function useFotoDaObra(obraId: string | undefined) {
  const foto = useLiveQuery(async () => {
    if (!obraId) return undefined
    const visitas = await banco.visitas.where('obraId').equals(obraId).filter((v) => !v.excluidoEm).toArray()
    for (const v of visitas.sort((a, b) => b.data - a.data)) {
      const fotos = await banco.fotos.where('visitaId').equals(v.id).sortBy('criadaEm')
      if (fotos.length) return fotos[fotos.length - 1]
    }
    return undefined
  }, [obraId])
  return foto
}

function CartaoObra({ o, v }: { o: Obra; v: Visita | undefined }) {
  const url = useUrl(useFotoDaObra(o.id)?.imagem)
  return (
    <button className="cartao-obra" onClick={() => ir(`obra/${o.id}`)}>
      {url ? <img src={url} alt="" /> : <span className="sem-foto" />}
      <span className="cartao-linha">
        <span className="cartao-texto">
          <b>{o.nome}</b>
          <SeloFase visita={v} />
          {o.proprietario && (
            <span className="com-icone">
              <Icone nome="responsavel" />
              {o.proprietario}
            </span>
          )}
          <span className="com-icone">
            <Icone nome="calendario" />
            {v ? `Última visita em ${dataCurta(v.data)}` : 'Sem visita'}
          </span>
        </span>
        <Icone nome="avancar" />
      </span>
    </button>
  )
}

export function Obras() {
  const obras = useLiveQuery(listarObras)
  const visitas = useLiveQuery(listarVisitas)
  const [busca, setBusca] = useState('')
  const [grupo, setGrupo] = useState<Grupo>()
  const [fase, setFase] = useState('')
  const [comFiltro, setComFiltro] = useState(false)
  if (!obras || !visitas) return null

  const todas = obras.map((o) => ({ o, v: ultimaVisita(visitas.filter((v) => v.obraId === o.id)) }))
  const termo = normalizar(busca)
  const lista = todas
    .filter(({ o }) => normalizar(`${o.nome} ${o.proprietario} ${o.pedreiro}`).includes(termo))
    .filter(({ v }) => !grupo || (v && grupoDaVisita(v) === grupo))
    .filter(({ v }) => !fase || v?.fase === fase)
    .sort((a, b) => (b.v?.data ?? b.o.criadaEm) - (a.v?.data ?? a.o.criadaEm))

  return (
    <main className="com-abas">
      <Cabecalho
        titulo="Prumo"
        marca={simbolo}
        sub={obras.length === 1 ? '1 obra cadastrada' : `${obras.length} obras cadastradas`}
      >
        <button className="principal" onClick={() => ir('nova-obra')}>
          <Icone nome="adicionar" />
          Nova obra
        </button>
        <button onClick={() => ir('nova-visita')}>
          <Icone nome="nova-visita" />
          Nova visita
        </button>
      </Cabecalho>
      {obras.length > 0 && (
        <>
          <div className="busca-linha">
            <Busca rotulo="Buscar obra ou responsável" valor={busca} mudar={setBusca} />
            <button
              aria-label="Filtrar por fase"
              aria-expanded={comFiltro}
              onClick={() => {
                setComFiltro(!comFiltro)
                setFase('')
              }}
            >
              <Icone nome={comFiltro ? 'fechar' : 'filtros'} />
            </button>
          </div>
          {comFiltro && (
            <label className="campo margem">
              <span>Mostrar só a fase</span>
              <select value={fase} onChange={(e) => setFase(e.target.value)}>
                <option value="">Todas</option>
                {FASES.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.nome}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="filtros" role="group" aria-label="Filtrar por etapa">
            {(Object.keys(GRUPOS) as Grupo[]).map((g) => (
              <button key={g} aria-pressed={grupo === g} onClick={() => setGrupo(grupo === g ? undefined : g)}>
                <b>
                  <i style={{ background: GRUPOS[g].cor }} />
                  {todas.filter(({ v }) => v && grupoDaVisita(v) === g).length}
                </b>
                <span>{GRUPOS[g].nome}</span>
              </button>
            ))}
          </div>
          <h2 className="titulo-lista">Minhas obras</h2>
        </>
      )}
      <ul className="cartoes">
        {lista.map(({ o, v }) => (
          <li key={o.id}>
            <CartaoObra o={o} v={v} />
          </li>
        ))}
      </ul>
      {!lista.length && (
        <div className="vazio">
          <p>
            {obras.length
              ? 'Nenhuma obra com esse filtro.'
              : 'Chegou na obra? Toque em Nova obra: a localização é capturada sozinha e tudo fica salvo no aparelho, mesmo sem internet.'}
          </p>
        </div>
      )}
    </main>
  )
}
