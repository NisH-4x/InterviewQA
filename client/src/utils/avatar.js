/**
 * Turns a user-picked image file into a small square JPEG data URL.
 *
 * The user may choose a file up to MAX_UPLOAD_MB, but what actually gets
 * stored is a 512x512 crop — an avatar renders at 32-56px, so the original
 * resolution is wasted bytes on every page load. Resizing here rather than on
 * the server keeps the upload small and avoids an image-processing dependency.
 *
 * The server re-validates type and size independently; this is a convenience,
 * not a security boundary.
 */

export const MAX_UPLOAD_MB = 10
const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024

// Square edge of the stored image. 512 stays crisp on retina displays at the
// largest size we render (56px) without meaningfully growing the payload.
const OUTPUT_SIZE = 512
const QUALITY = 0.85

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"]

export const ACCEPT_ATTRIBUTE = ACCEPTED_TYPES.join(",")

/**
 * Decodes the file, honouring EXIF orientation so photos taken on a phone are
 * not rotated. createImageBitmap handles this natively; the <img> fallback
 * covers browsers that reject the imageOrientation option.
 */
const decode = async (file) => {
    try {
        return await createImageBitmap(file, { imageOrientation: "from-image" })
    } catch {
        return await new Promise((resolve, reject) => {
            const url = URL.createObjectURL(file)
            const image = new Image()

            image.onload = () => {
                URL.revokeObjectURL(url)
                resolve(image)
            }
            image.onerror = () => {
                URL.revokeObjectURL(url)
                reject(new Error("That file could not be read as an image."))
            }

            image.src = url
        })
    }
}

export const fileToAvatarDataUrl = async (file) => {
    if (!file) {
        throw new Error("No file selected.")
    }

    if (!ACCEPTED_TYPES.includes(file.type)) {
        throw new Error("Please choose a JPEG, PNG or WebP image.")
    }

    if (file.size > MAX_UPLOAD_BYTES) {
        const actual = (file.size / (1024 * 1024)).toFixed(1)
        throw new Error(`That image is ${actual}MB. The maximum is ${MAX_UPLOAD_MB}MB.`)
    }

    const source = await decode(file)

    const width = source.width
    const height = source.height

    if (!width || !height) {
        throw new Error("That file could not be read as an image.")
    }

    // Centre-crop to a square, then scale. Never upscale a small source —
    // enlarging it would add bytes without adding detail.
    const side = Math.min(width, height)
    const target = Math.min(side, OUTPUT_SIZE)

    const canvas = document.createElement("canvas")
    canvas.width = target
    canvas.height = target

    const context = canvas.getContext("2d")

    // JPEG has no alpha; without this, transparent PNGs composite onto black.
    context.fillStyle = "#ffffff"
    context.fillRect(0, 0, target, target)

    context.drawImage(
        source,
        (width - side) / 2,
        (height - side) / 2,
        side,
        side,
        0,
        0,
        target,
        target
    )

    if (typeof source.close === "function") {
        source.close()
    }

    return canvas.toDataURL("image/jpeg", QUALITY)
}
