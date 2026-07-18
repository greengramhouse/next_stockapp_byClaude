import { beforeEach, vi } from "vitest"
import { mockDeep, mockReset } from "vitest-mock-extended"

import type { PrismaClient } from "@/src/generated/prisma/client"

export const prismaMock = mockDeep<PrismaClient>()

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }))

beforeEach(() => {
  mockReset(prismaMock)
})
