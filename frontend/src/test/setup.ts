// Vitest runs without `globals`, so Testing Library cannot register its own
// afterEach cleanup; it must be done here.
// eslint-disable-next-line testing-library/no-manual-cleanup
import { cleanup } from "@testing-library/react"
import { afterEach } from "vitest"

afterEach(() => {
    cleanup()
    localStorage.clear()
    sessionStorage.clear()
})
