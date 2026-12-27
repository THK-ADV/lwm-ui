import {LabworkAtom} from '../models/labwork.model'

export const initiateDownload = (fileName: string, blob: Blob) => {
    const downloadURL = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = downloadURL
    link.download = fileName
    link.click()
    URL.revokeObjectURL(downloadURL)
}

export const initiateDownloadWithDefaultFilenameSuffix = (
    filenamePrefix: string,
    labwork: LabworkAtom,
    blob: Blob,
    extension: 'xls' | 'csv' = 'xls'
) => initiateDownload(`${filenamePrefix}_${labwork.label}_${labwork.semester.abbreviation}.${extension}`, blob)
