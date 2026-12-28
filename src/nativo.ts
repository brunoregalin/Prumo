import { Capacitor } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Geolocation } from '@capacitor/geolocation'
import { Share } from '@capacitor/share'
import type { Posicao } from './dominio'

export async function obterPosicao(): Promise<Posicao> {
  const { coords } = await Geolocation.getCurrentPosition({
    enableHighAccuracy: true,
    timeout: 20000,
    maximumAge: 0,
  })
  return { lat: coords.latitude, lng: coords.longitude, precisao: Math.round(coords.accuracy) }
}

const paraBase64 = (b: Blob) =>
  new Promise<string>((ok, erro) => {
    const leitor = new FileReader()
    leitor.onload = () => ok((leitor.result as string).split(',')[1])
    leitor.onerror = () => erro(leitor.error)
    leitor.readAsDataURL(b)
  })

const cancelado = (e: unknown) =>
  e instanceof Error && (e.name === 'AbortError' || /cancel/i.test(e.message))

function baixar(arquivo: File) {
  const url = URL.createObjectURL(arquivo)
  const a = document.createElement('a')
  a.href = url
  a.download = arquivo.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}

/** Abre o compartilhamento do aparelho (WhatsApp, e-mail, Drive). No computador, baixa o arquivo. */
export async function entregarArquivo(nome: string, conteudo: Uint8Array | string, tipo: string) {
  const arquivo = new File([conteudo as BlobPart], nome, { type: tipo })
  try {
    if (Capacitor.isNativePlatform()) {
      const { uri } = await Filesystem.writeFile({
        path: nome,
        data: await paraBase64(arquivo),
        directory: Directory.Cache,
      })
      await Share.share({ title: nome, files: [uri] })
    } else if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [arquivo] })) {
      await navigator.share({ files: [arquivo], title: nome })
    } else {
      baixar(arquivo)
    }
  } catch (e) {
    if (cancelado(e)) return
    // O navegador recusa o compartilhamento quando a geração demora mais que a validade do toque.
    if (e instanceof Error && e.name === 'NotAllowedError' && !Capacitor.isNativePlatform()) return baixar(arquivo)
    throw e
  }
}
