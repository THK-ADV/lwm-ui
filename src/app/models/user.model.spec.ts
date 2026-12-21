import {campusIdFromToken} from './user.model'

it.each([
    {name: ' CampusA ', expected: 'campusa'},
    {name: '???', expected: undefined},
    {name: ' ', expected: undefined},
    {name: undefined, expected: undefined}
])('uses only a valid CampusID from preferred_username: $name', ({name, expected}) => {
    const tokenParsed = {preferred_username: name, systemId: 'legacy'}
    expect(campusIdFromToken(tokenParsed)).toBe(expected)
})
