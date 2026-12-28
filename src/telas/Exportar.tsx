import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { gerarBackup, restaurarBackup } from '../backup'
import { banco, listarObras, listarProfissionais, listarVisitas } from '../banco'
import { gerarKml, gerarKmz } from '../kml'
import { entregarArquivo } from '../nativo'
import { Icone } from '../Icone'
import { Cabecalho } from '../pecas'

const hoje = () => {
  const d = new Date()
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
}

async function exportar(formato: 'kml' | 'kmz', comFotos: boolean) {
  const [obras, visitas, profissionais] = await Promise.all([listarObras(), listarVisitas(), listarProfissionais()])
  const doRegistro = new Set(visitas.map((v) => v.id))
  const fotos = (await banco.fotos.toArray()).filter((f) => doRegistro.has(f.visitaId))
  const dados = { obras, visitas, profissionais, fotos }
  if (formato === 'kml')
    return entregarArquivo(`obras-${hoje()}.kml`, gerarKml(dados, false), 'application/vnd.google-earth.kml+xml')
  const imagens = new Map<string, Uint8Array>()
  if (comFotos) for (const f of fotos) imagens.set(f.id, new Uint8Array(await f.miniatura.arrayBuffer()))
  return entregarArquivo(`obras-${hoje()}.kmz`, gerarKmz(dados, imagens), 'application/vnd.google-earth.kmz')
}

export function Exportar() {
  const obras = useLiveQuery(listarObras)
  const [comFotos, setComFotos] = useState(true)
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState<{ texto: string; erro?: boolean }>()
  if (!obras) return null
  const semPonto = obras.filter((o) => !o.posicao)
  const nada = obras.length === semPonto.length

  async function executar(acao: () => Promise<string | void>) {
    setOcupado(true)
    setAviso(undefined)
    try {
      const texto = await acao()
      if (texto) setAviso({ texto })
    } catch (e) {
      console.error('Exportar', e)
      setAviso({ texto: e instanceof Error ? e.message : 'Não consegui gerar o arquivo.', erro: true })
    } finally {
      setOcupado(false)
    }
  }

  return (
    <main className="com-abas">
      <Cabecalho titulo="Exportar" sub="Leve as obras para o Google Earth" icone="exportar" />
      <section className="bloco">
        <h2>Google Earth</h2>
        <p>
          {nada
            ? 'Ainda não há obra com localização para exportar.'
            : `${obras.length - semPonto.length} de ${obras.length} obras vão no arquivo.`}
        </p>
        {!nada && semPonto.length > 0 && (
          <p className="erro">Sem localização, ficam de fora: {semPonto.map((o) => o.nome).join(', ')}.</p>
        )}
        <label className="marcar">
          <input type="checkbox" checked={comFotos} onChange={(e) => setComFotos(e.target.checked)} />
          Incluir fotos reduzidas no KMZ
        </label>
        <button className="principal" disabled={nada || ocupado} onClick={() => executar(() => exportar('kmz', comFotos))}>
          <Icone nome="exportar" />
          Exportar KMZ
        </button>
        <button disabled={nada || ocupado} onClick={() => executar(() => exportar('kml', false))}>
          Exportar KML (sem fotos)
        </button>
      </section>
      <section className="bloco">
        <h2>Cópia de segurança</h2>
        <p>Os dados ficam só neste aparelho. Guarde uma cópia no Drive ou no e-mail de vez em quando.</p>
        <button
          disabled={ocupado}
          onClick={() =>
            executar(async () => entregarArquivo(`prumo-backup-${hoje()}.zip`, await gerarBackup(), 'application/zip'))
          }
        >
          Gerar cópia
        </button>
        <label className="botao">
          Restaurar cópia
          <input
            type="file"
            accept=".zip,application/zip"
            disabled={ocupado}
            onChange={(e) => {
              const arquivo = e.target.files?.[0]
              e.target.value = ''
              if (arquivo)
                void executar(async () => {
                  const n = await restaurarBackup(arquivo)
                  return n === 1 ? 'Cópia restaurada, com 1 obra.' : `Cópia restaurada, com ${n} obras.`
                })
            }}
          />
        </label>
      </section>
      {aviso && (
        <p className={aviso.erro ? 'erro margem' : 'margem'} role="status">
          {aviso.texto}
        </p>
      )}
    </main>
  )
}
