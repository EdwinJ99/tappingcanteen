export const allowedRoles = ["ADMIN", "OPERATOR", "MANAGEMENT"] as const

export type AppRole = (typeof allowedRoles)[number]

export const defaultRole: AppRole = "OPERATOR"
