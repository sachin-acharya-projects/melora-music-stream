import type { BugReportSeverity, BugReportStatus } from "@sachin-acharya-projects/bug-reporter"
import { queryOptions } from "@tanstack/react-query"

import {
    type AdminArtistQuery,
    adminService,
    type AdminSongQuery,
    type AdminUserQuery,
} from "@/features/admin/api"
import { bugReportsService } from "@/features/bug-reports"

export const BUGS_PAGE_SIZE = 20

export interface AdminBugsFilter {
    status: BugReportStatus | ""
    severity: BugReportSeverity | ""
    page: number
}

/** Query keys owned by the admin feature. */
export const adminKeys = {
    all: ["admin"] as const,
    dashboard: () => [...adminKeys.all, "dashboard"] as const,
    artists: () => [...adminKeys.all, "artists"] as const,
    artistList: (options: AdminArtistQuery) => [...adminKeys.artists(), options] as const,
    songs: () => [...adminKeys.all, "songs"] as const,
    songList: (options: AdminSongQuery) => [...adminKeys.songs(), options] as const,
    users: () => [...adminKeys.all, "users"] as const,
    userList: (options: AdminUserQuery) => [...adminKeys.users(), options] as const,
    bugs: () => [...adminKeys.all, "bugs"] as const,
    bugList: (filter: AdminBugsFilter) => [...adminKeys.bugs(), filter] as const,
}

export const adminQueries = {
    dashboard: () =>
        queryOptions({
            queryKey: adminKeys.dashboard(),
            queryFn: () => adminService.getDashboard(),
        }),
    artists: (options: AdminArtistQuery) =>
        queryOptions({
            queryKey: adminKeys.artistList(options),
            queryFn: () => adminService.getArtists(options),
        }),
    songs: (options: AdminSongQuery) =>
        queryOptions({
            queryKey: adminKeys.songList(options),
            queryFn: () => adminService.getSongs(options),
        }),
    users: (options: AdminUserQuery) =>
        queryOptions({
            queryKey: adminKeys.userList(options),
            queryFn: () => adminService.getUsers(options),
        }),
    bugs: ({ status, severity, page }: AdminBugsFilter) =>
        queryOptions({
            queryKey: adminKeys.bugList({ status, severity, page }),
            queryFn: () =>
                bugReportsService.listAll({
                    status: status || undefined,
                    severity: severity || undefined,
                    page,
                    page_size: BUGS_PAGE_SIZE,
                }),
        }),
}
