import { productMedia } from '~~/shared/product-media'

export async function optimizeProductImage(file: File) {
  if (!file.size || file.size > productMedia.originalBytes) throw new Error('imageTooLarge')
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const text = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from,to))
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
  const png = [137,80,78,71,13,10,26,10].every((value, index) => bytes[index] === value)
  const webp = text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP'
  if (!jpeg && !png && !webp) throw new Error('invalidMedia')

  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  try {
    if (bitmap.width * bitmap.height > productMedia.pixels) throw new Error('imageTooLarge')
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) throw new Error('invalidMedia')

    let scale = Math.min(1, productMedia.dimension / Math.max(bitmap.width, bitmap.height))
    for (const quality of [productMedia.quality, .76, .7, .7]) {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale))
      canvas.height = Math.max(1, Math.round(bitmap.height * scale))
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', quality))
      if (blob && blob.size <= productMedia.uploadBytes) return blob
      scale *= .76
    }
    throw new Error('imageTooLarge')
  } finally {
    bitmap.close()
  }
}
