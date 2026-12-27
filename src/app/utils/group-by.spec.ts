import {firstByKey, groupBy} from './group-by'

it('indexes rows while preserving the first occurrence and input order', () => {
    const rows = [{id: 'b'}, {id: 'a'}, {id: 'b'}]
    const index = firstByKey(rows, row => row.id)
    expect([...index.keys()]).toEqual(['b', 'a'])
    expect(index.get('b')).toBe(rows[0])
    expect(groupBy(rows, row => row.id).get('b')).toEqual([rows[0], rows[2]])
})
