import { banco, novoId } from './banco'

const LADO_MAIOR = 1600
const LADO_MINIATURA = 480

async function reduzir(origem: ImageBitmap, lado: number, qualidade: number): Promise<Blob> {
  const escala = Math.min(1, lado / Math.max(origem.width, origem.height))
  const tela = document.createElement('canvas')
  tela.width = Math.round(origem.width * escala)
  tela.height = Math.round(origem.height * escala)
  tela.getContext('2d')!.drawImage(origem, 0, 0, tela.width, tela.height)
  return new Promise((ok, erro) =>
    tela.toBlob((b) => (b ? ok(b) : erro(new Error('Falha ao compactar a foto'))), 'image/jpeg', qualidade),
  )
}

/** Recorta o centro da imagem em um quadrado pequeno, para foto de perfil e de item do catálogo. */
export async function fotoQuadrada(arquivo: File): Promise<string> {
  const bitmap = await createImageBitmap(arquivo, { imageOrientation: 'from-image' })
  const lado = Math.min(bitmap.width, bitmap.height)
  const tela = document.createElement('canvas')
  tela.width = tela.height = 240
  tela
    .getContext('2d')!
    .drawImage(bitmap, (bitmap.width - lado) / 2, (bitmap.height - lado) / 2, lado, lado, 0, 0, 240, 240)
  bitmap.close()
  return tela.toDataURL('image/jpeg', 0.8)
}

/** Compacta e grava as fotos. Devolve os nomes dos arquivos que não puderam ser lidos. */
export async function adicionarFotos(visitaId: string, arquivos: File[]): Promise<string[]> {
  const falhas: string[] = []
  for (const arquivo of arquivos) {
    try {
      const bitmap = await createImageBitmap(arquivo, { imageOrientation: 'from-image' })
      const imagem = await reduzir(bitmap, LADO_MAIOR, 0.78)
      const miniatura = await reduzir(bitmap, LADO_MINIATURA, 0.7)
      bitmap.close()
      await banco.fotos.add({ id: novoId(), visitaId, criadaEm: Date.now(), imagem, miniatura })
    } catch (e) {
      console.error('Foto não gravada', e)
      falhas.push(arquivo.name)
    }
  }
  return falhas
}
