import {firstByKey, groupBy} from './group-by'

it('indexes each row once while preserving the first occurrence and input order', () => {
    const rows = [{id: 'b'}, {id: 'a'}, {id: 'b'}, {id: '__proto__'}]
    let calls = 0
    const index = firstByKey(rows, row => {
        calls++
        return row.id
    })
    expect(calls).toBe(rows.length)
    expect([...index.keys()]).toEqual(['b', 'a', '__proto__'])
    expect(index.get('b')).toBe(rows[0])
    expect(groupBy(rows, row => row.id).get('b')).toEqual([rows[0], rows[2]])
})
