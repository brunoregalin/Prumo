import { useLiveQuery } from 'dexie-react-hooks'
import { banco, excluirObra, excluirVisita, visitasDaObra } from '../banco'
import { dataCurta, dataHora, linkWhatsApp, ultimaVisita, type Visita } from '../dominio'
import { BotaoExcluir, Cabecalho, SeloFase } from '../pecas'
import { ir } from '../rota'
import { Galeria } from './Campos'

function Contato({ papel, nome, fone, extra }: { papel: string; nome: string; fone: string; extra?: string }) {
  if (!nome && !fone) return null
  const zap = linkWhatsApp(fone)
  return (
    <div className="contato">
      <div>
        <small>{papel}</small>
        <b>{nome || fone}</b>
        {extra && <small>{extra}</small>}
      </div>
      {fone && (
        <div className="linha">
          <a className="botao" href={`tel:${fone.replace(/[^\d+]/g, '')}`}>
            Ligar
          </a>
          {zap && (
            <a className="botao" href={zap} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
          )}
        </div>
      )}
    </div>
  )
}

export function DetalheObra({ id }: { id: string }) {
  const obra = useLiveQuery(() => banco.obras.get(id).then((o) => o ?? null), [id])
  const visitas = useLiveQuery(() => visitasDaObra(id), [id])
  const prof = useLiveQuery(
    () => (obra?.profissionalId ? banco.profissionais.get(obra.profissionalId) : undefined),
    [obra?.profissionalId],
  )
  if (obra === undefined || !visitas) return null
  if (!obra || obra.excluidoEm)
    return (
      <main>
        <Cabecalho titulo="Obra não encontrada" comVoltar />
      </main>
    )

  const ordem = [...visitas].sort((a, b) => b.data - a.data)
  return (
    <main>
      <Cabecalho titulo={obra.nome} sub={`Cadastrada em ${dataCurta(obra.criadaEm)}`} comVoltar />
      <div className="acoes">
        <button className="principal" onClick={() => ir(`nova-visita/${id}`)}>
          Nova Visita
        </button>
        <button className="principal claro" onClick={() => ir(`editar-obra/${id}`)}>
          Editar
        </button>
      </div>
      <section className="bloco">
        <SeloFase visita={ultimaVisita(visitas)} />
        {obra.posicao ? (
          <p>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${obra.posicao.lat},${obra.posicao.lng}`}
              target="_blank"
              rel="noreferrer"
            >
              {obra.posicao.lat.toFixed(6)}, {obra.posicao.lng.toFixed(6)} (abrir no mapa)
            </a>
          </p>
        ) : (
          <p className="erro">Sem localização. Toque em Editar para capturar, senão ela fica fora do Google Earth.</p>
        )}
        <Contato papel="Proprietário" nome={obra.proprietario} fone={obra.foneProprietario} />
        <Contato papel="Pedreiro / responsável" nome={obra.pedreiro} fone={obra.fonePedreiro} />
        {prof && <Contato papel={prof.tipo} nome={prof.nome} fone={prof.fone} extra={prof.registro} />}
      </section>
      <h2 className="titulo-lista">{ordem.length === 1 ? '1 visita' : `${ordem.length} visitas`}</h2>
      {ordem.map((v) => (
        <CartaoVisita key={v.id} v={v} />
      ))}
      <div className="margem">
        <BotaoExcluir
          pergunta={`Excluir "${obra.nome}" com todas as visitas e fotos? Não dá para desfazer.`}
          aoConfirmar={async () => {
            await excluirObra(id)
            ir('obras', true)
          }}
        >
          Excluir obra
        </BotaoExcluir>
      </div>
    </main>
  )
}

function CartaoVisita({ v }: { v: Visita }) {
  const fotos = useLiveQuery(() => banco.fotos.where('visitaId').equals(v.id).sortBy('criadaEm'), [v.id]) ?? []
  return (
    <section className="bloco">
      <h3>{dataHora(v.data)}</h3>
      <SeloFase visita={v} />
      {v.obs && <p className="texto-livre">{v.obs}</p>}
      <Galeria fotos={fotos} />
      {v.interesses.length > 0 && (
        <p>
          <small>Oportunidades</small>
          <br />
          {v.interesses.map((i) => i.nome).join(', ')}
        </p>
      )}
      <div className="linha">
        <button onClick={() => ir(`editar-visita/${v.id}`)}>Editar visita</button>
        <BotaoExcluir pergunta="Excluir esta visita e as fotos dela?" aoConfirmar={() => excluirVisita(v.id)}>
          Excluir
        </BotaoExcluir>
      </div>
    </section>
  )
}
