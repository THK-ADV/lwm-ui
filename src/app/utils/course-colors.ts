const palette = [
    '#2f6fb5',
    '#c4541a',
    '#a23b78',
    '#1e8a6a',
    '#8a7a12',
    '#6b57b8',
    '#14808f',
    '#c2415e',
    '#4f6b1e',
    '#7a5c3e'
]

// Courses that usually appear together get colors that are easy to tell apart.
const known = [
    'a3a0b357-39ff-4f9d-9090-ef84bf778eb2',
    '01a4dd0f-742c-416b-9458-dba2d1d34a79',
    'c110fc00-796f-4dc6-9fa3-74c6afaaefb8',
    'b31d14bf-cfd5-4033-84c1-1eea404f5a25',
    '0f219d9d-d016-4b54-8dbf-8072c84ee016',
    'f022e726-4d1c-43b8-8b86-a48984910266',
    '0c23b50c-e486-4cdb-b36b-b14031c3df9e',
    'b08b3cb2-d4ba-445e-bff4-aac8fd7d183b',
    '6593a769-f8bc-417a-ade5-a69cdb884693'
]

export const colorForCourse = (id: string): string => {
    const index = known.indexOf(id)
    if (index >= 0) return palette[index]
    let hash = 0
    for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
    return palette[hash % palette.length]
}
