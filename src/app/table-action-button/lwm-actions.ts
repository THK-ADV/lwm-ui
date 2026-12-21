import {LWMColor} from '../utils/colors'

export const actions = {
    chain: {color: 'primary', iconName: 'schedule', tooltipName: 'Staffelplan'},
    applications: {color: 'accent', iconName: 'assignment_ind', tooltipName: 'Anmeldungen'},
    groups: {color: 'accent', iconName: 'group', tooltipName: 'Gruppen'},
    graduates: {color: 'accent', iconName: 'school', tooltipName: 'Absolventen'},
    edit: {color: 'accent', iconName: 'edit', tooltipName: 'Bearbeiten'},
    delete: {color: 'warn', iconName: 'delete', tooltipName: 'Löschen'},
    create: {color: 'primary', iconName: 'add', tooltipName: 'Hinzufügen'},
    swap: {color: 'primary', iconName: 'swap_horiz', tooltipName: 'Wechseln'},
    preview: {color: 'accent', iconName: 'autorenew', tooltipName: 'Vorschau'},
    upload: {color: 'accent', iconName: 'cloud_upload', tooltipName: 'Übernehmen'},
    download: {color: 'accent', iconName: 'cloud_download', tooltipName: 'Herunterladen'},
    sync: {color: 'primary', iconName: 'sync', tooltipName: 'Mit LDAP abgleichen'},
    evaluate: {color: 'primary', iconName: 'school', tooltipName: 'Notenhefte evaluieren'},
    reportCardEntryType: {color: 'accent', iconName: 'assignment_turned_in', tooltipName: 'Abnahmen vergeben'},
    fire: {color: 'warn', iconName: 'local_fire_department', tooltipName: 'Sofort durchgefallen'},
    honor: {color: 'accent', iconName: 'emoji_events', tooltipName: 'Sofort bestanden'},
    chart: {color: 'accent', iconName: 'show_chart', tooltipName: 'Statistik'}
} as const satisfies Record<string, {color: LWMColor; iconName: string; tooltipName: string}>

export type LWMActionType = keyof typeof actions
