const ink = '#1d2523'

export const defaultColor = '#1f5f50'
export const blockedColor = '#b3261e'

/** Calendar entries are tinted in their color, so that the text on them stays dark and readable. */
export const eventColors = (color: string) => ({
    borderColor: color,
    backgroundColor: `color-mix(in srgb, ${color} 12%, white)`,
    textColor: `color-mix(in srgb, ${color} 45%, ${ink})`
})
