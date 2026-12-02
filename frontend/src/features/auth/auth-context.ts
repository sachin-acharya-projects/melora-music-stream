import type { AuthContextValue } from "@/features/auth/types"
import { createContext } from "react"

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)
