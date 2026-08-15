import User from "../models/user.model.js"

// Long enough for real names, short enough that the UI can render it.
const MAX_NAME_LENGTH = 60

/**
 * Hard ceiling on the stored avatar string.
 *
 * The browser downscales to 512x512 JPEG, which lands around 40-80KB binary
 * (~55-110KB once base64-encoded). 800KB leaves generous headroom for an
 * unusually detailed image while stopping a crafted request from parking
 * megabytes on the user document — the client-side resize is a convenience,
 * not a security boundary, so the limit is enforced here too.
 */
const MAX_AVATAR_BYTES = 800 * 1024

// Only raster formats a browser will render inline. No SVG: it can carry
// script, and this string is rendered straight into an <img src>.
const AVATAR_PATTERN = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/

/**
 * Updates the caller's own profile. Only the display name and avatar are
 * editable — email is the account identity and credits are set by the payment
 * flow, so neither is accepted here no matter what the request body contains.
 */
export const updateProfile = async (req, res) => {
    try {
        const updates = {}

        // Name is optional on this endpoint so the avatar can be changed alone,
        // but when present it must still be valid.
        if (req.body?.name !== undefined) {
            const name = typeof req.body.name === "string" ? req.body.name.trim() : ""

            if (!name) {
                return res.status(400).json({ message: "Name cannot be empty" })
            }

            if (name.length > MAX_NAME_LENGTH) {
                return res.status(400).json({ message: `Name must be ${MAX_NAME_LENGTH} characters or fewer` })
            }

            updates.name = name
        }

        if (req.body?.avatar !== undefined) {
            const avatar = typeof req.body.avatar === "string" ? req.body.avatar : null

            if (avatar === null) {
                return res.status(400).json({ message: "Avatar must be a string" })
            }

            // Empty string clears the picture and falls back to the initial.
            if (avatar !== "") {
                if (!AVATAR_PATTERN.test(avatar)) {
                    return res.status(400).json({ message: "Avatar must be a JPEG, PNG or WebP image" })
                }

                if (Buffer.byteLength(avatar, "utf8") > MAX_AVATAR_BYTES) {
                    return res.status(413).json({ message: "That image is too large. Please choose a smaller one." })
                }
            }

            updates.avatar = avatar
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ message: "Nothing to update" })
        }

        const user = await User.findByIdAndUpdate(
            req.userId,
            updates,
            { new: true, runValidators: true }
        )

        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }

        return res.status(200).json(user)
    } catch (error) {
        console.error("Update profile error:", error)
        return res.status(500).json({ message: "Failed to update profile" })
    }
}

export const getCurrentUser = async (req,res) => {
    try {
        const userId = req.userId
        const user = await User.findById(userId)
        if(!user) {
            return res.status(404).json({message:"user does not found"})
        }
        return res.status(200).json(user)
    } catch (error) {
         return res.status(500).json({message:`failed to get currentUser ${error}`})
    }
}