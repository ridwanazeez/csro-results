// html2canvas-pro, not html2canvas: Tailwind v4 emits colours as oklch(), which
// html2canvas 1.4.1 cannot parse.
import html2canvas from 'html2canvas-pro'

const IMAGE_WIDTH = 1160

// Save an element as a PNG. All changes are made to html2canvas's own copy of the
// page, so the image is the same width from a phone or a laptop and the live page
// never moves.
export async function captureElement(elementId, filename) {
  const element = document.getElementById(elementId)
  await document.fonts.ready
  const canvas = await html2canvas(element, {
    backgroundColor: getComputedStyle(document.body).backgroundColor,
    scale: 2,
    logging: false,
    windowWidth: IMAGE_WIDTH + 400,
    onclone: (doc, copy) => {
      copy.classList.add('exporting')
      copy.style.minWidth = `${IMAGE_WIDTH}px`
      copy.style.width = 'max-content' // a table that needs more room gets it
      copy.querySelectorAll('[data-scroll]').forEach((s) => (s.style.overflow = 'visible'))
    }
  })
  const blob = await new Promise((resolve) => canvas.toBlob(resolve))
  if (!blob) throw new Error('The browser returned no image')

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  // Characters Windows doesn't allow in a file name
  link.download = `${filename.replace(/[\\/:*?"<>|]+/g, '-')}.png`
  link.href = url
  link.click()
  URL.revokeObjectURL(url)
}
