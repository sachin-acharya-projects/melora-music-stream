import { apiService } from "@/features/player/api"

export function openDownload(videoId: string): void {
    window.open(apiService.getDownloadUrl(videoId), "_blank")
}

export function openDownloads(videoIds: string[]): void {
    videoIds.forEach(openDownload)
}
