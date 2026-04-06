/**
 * Extract dominant colors from an image using canvas pixel sampling.
 * Returns an array of hex colors sorted by frequency.
 */
export function extractColorsFromImage(imageUrl: string, maxColors = 5): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas")
        const ctx = canvas.getContext("2d")
        if (!ctx) { resolve([]); return }

        // Scale down for performance
        const scale = Math.min(1, 100 / Math.max(img.width, img.height))
        canvas.width = Math.floor(img.width * scale)
        canvas.height = Math.floor(img.height * scale)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const pixels = imageData.data

        // Count color frequencies (quantized to reduce noise)
        const colorMap = new Map<string, number>()

        for (let i = 0; i < pixels.length; i += 4) {
          const r = Math.round(pixels[i] / 16) * 16
          const g = Math.round(pixels[i + 1] / 16) * 16
          const b = Math.round(pixels[i + 2] / 16) * 16
          const a = pixels[i + 3]

          // Skip transparent and near-white/near-black pixels
          if (a < 128) continue
          if (r > 240 && g > 240 && b > 240) continue
          if (r < 15 && g < 15 && b < 15) continue

          const hex = rgbToHex(r, g, b)
          colorMap.set(hex, (colorMap.get(hex) || 0) + 1)
        }

        // Sort by frequency and return top colors
        const sorted = [...colorMap.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, maxColors * 3) // Get extra to filter similar colors

        // Filter out colors too similar to each other
        const result: string[] = []
        for (const [hex] of sorted) {
          if (result.length >= maxColors) break
          const rgb = hexToRgb(hex)
          if (!rgb) continue

          const tooSimilar = result.some((existingHex) => {
            const existing = hexToRgb(existingHex)
            if (!existing) return false
            return colorDistance(rgb, existing) < 60
          })

          if (!tooSimilar) {
            result.push(hex)
          }
        }

        resolve(result)
      } catch (err) {
        reject(err)
      }
    }
    img.onerror = () => reject(new Error("Failed to load image"))
    img.src = imageUrl
  })
}

function rgbToHex(r: number, g: number, b: number): string {
  return "#" + [r, g, b].map((c) => Math.min(255, c).toString(16).padStart(2, "0")).join("")
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const match = hex.match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i)
  if (!match) return null
  return {
    r: parseInt(match[1], 16),
    g: parseInt(match[2], 16),
    b: parseInt(match[3], 16),
  }
}

function colorDistance(a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }): number {
  return Math.sqrt(
    Math.pow(a.r - b.r, 2) +
    Math.pow(a.g - b.g, 2) +
    Math.pow(a.b - b.b, 2)
  )
}

/**
 * Convert a hex color to an oklch-ish CSS string for use as CSS custom property.
 * This is a simplified conversion - for production, use a proper color library.
 */
export function hexToOklchApprox(hex: string): string {
  const rgb = hexToRgb(hex)
  if (!rgb) return "0.5 0.15 260"

  // Simplified RGB -> Oklch approximation
  const r = rgb.r / 255
  const g = rgb.g / 255
  const b = rgb.b / 255

  // Approximate lightness
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b

  // Approximate chroma from saturation
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const C = (max - min) * 0.4

  // Hue calculation
  let H = 0
  if (max - min > 0.001) {
    if (max === r) {
      H = ((g - b) / (max - min)) * 60
    } else if (max === g) {
      H = (2 + (b - r) / (max - min)) * 60
    } else {
      H = (4 + (r - g) / (max - min)) * 60
    }
  }
  if (H < 0) H += 360

  // Scale to oklch ranges
  const oklchL = Math.max(0.1, Math.min(0.9, L * 0.85 + 0.1))
  const oklchC = Math.max(0, Math.min(0.4, C))

  return `${oklchL.toFixed(3)} ${oklchC.toFixed(3)} ${Math.round(H)}`
}

/**
 * Generate a lighter tint of a hex color (for backgrounds/surfaces)
 */
export function lightenHex(hex: string, amount = 0.85): string {
  const rgb = hexToRgb(hex)
  if (!rgb) return "#f5f5f5"
  const r = Math.round(rgb.r + (255 - rgb.r) * amount)
  const g = Math.round(rgb.g + (255 - rgb.g) * amount)
  const b = Math.round(rgb.b + (255 - rgb.b) * amount)
  return rgbToHex(r, g, b)
}
