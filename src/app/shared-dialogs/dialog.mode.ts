export enum DialogMode {
    edit,
    create
}

export const dialogTitle = (mode: DialogMode, modelName: string): string =>
    `${modelName} ${mode === DialogMode.create ? 'erstellen' : 'bearbeiten'}`

export const dialogSubmitTitle = (mode: DialogMode): string =>
    mode === DialogMode.create ? 'Erstellen' : 'Aktualisieren'
