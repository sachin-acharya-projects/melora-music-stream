import { toast } from "react-toastify"

import { ENDPOINTS } from "@/shared/api/endpoints"
import { http } from "@/shared/api/http"

function filenameFromDisposition(header: unknown, fallback: string): string {
    if (typeof header !== "string") return fallback
    const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(header)
    if (utf8) {
        try {
            return decodeURIComponent(utf8[1])
        } catch {
            // fall through to the plain filename
        }
    }
    const plain = /filename="?([^";]+)"?/i.exec(header)
    return plain ? plain[1] : fallback
}

// Downloads go through axios (not window.open) because the download endpoint
// requires the bearer token, which a plain navigation can't send.
export async function downloadSong(videoId: string): Promise<void> {
    try {
        const response = await http.get<Blob>(ENDPOINTS.DOWNLOAD(videoId), {
            responseType: "blob",
        })
        const url = URL.createObjectURL(response.data)
        const link = document.createElement("a")
        link.href = url
        link.download = filenameFromDisposition(
            response.headers["content-disposition"],
            `${videoId}.mp3`,
        )
        document.body.appendChild(link)
        link.click()
        link.remove()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
        toast.error("Download failed. Try again.")
    }
}

export function downloadSongs(videoIds: string[]): void {
    videoIds.forEach((id) => void downloadSong(id))
}
