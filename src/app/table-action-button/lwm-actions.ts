interface Action {
    iconName: string
    tooltipName: string
    /** The main thing to do on a page */
    primary?: boolean
    danger?: boolean
}

export const actions = {
    edit: {iconName: 'edit', tooltipName: 'Bearbeiten'},
    delete: {iconName: 'delete', tooltipName: 'Löschen', danger: true},
    create: {iconName: 'add', tooltipName: 'Hinzufügen', primary: true},
    swap: {iconName: 'swap_horiz', tooltipName: 'Verschieben'},
    preview: {iconName: 'autorenew', tooltipName: 'Vorschau', primary: true},
    upload: {iconName: 'check', tooltipName: 'Übernehmen', primary: true},
    download: {iconName: 'download', tooltipName: 'Herunterladen'},
    sync: {iconName: 'sync', tooltipName: 'Mit LDAP abgleichen'},
    evaluate: {iconName: 'school', tooltipName: 'Notenhefte evaluieren', primary: true},
    fire: {iconName: 'person_off', tooltipName: 'Sofort durchgefallen', danger: true},
    honor: {iconName: 'emoji_events', tooltipName: 'Sofort bestanden'}
} as const satisfies Record<string, Action>

export type LWMActionType = keyof typeof actions

export const actionOf = (type: LWMActionType): Action => actions[type]
