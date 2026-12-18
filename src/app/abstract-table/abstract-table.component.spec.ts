import {TestBed} from '@angular/core/testing'
import {of, Subject, throwError} from 'rxjs'
import {signal} from '@angular/core'
import {editableRows} from './editable-rows'
import {AbstractTableComponent} from './abstract-table.component'

it('sorts incoming rows and resets the page on filtering', async () => {
    const fixture = TestBed.createComponent(AbstractTableComponent)
    fixture.componentRef.setInput('columns', [{attr: 'name', title: 'Name'}])
    fixture.componentRef.setInput('sort', {active: 'name', direction: 'asc'})
    fixture.componentRef.setInput('canEdit', false)
    fixture.componentRef.setInput('rows', [{name: 'Old'}])
    await fixture.whenStable()
    fixture.componentRef.setInput('rows', [{name: 'Zoe'}, {name: 'Ada'}])
    await fixture.whenStable()
    const names = () =>
        Array.from(fixture.nativeElement.querySelectorAll('td'), (cell: HTMLElement) => cell.textContent.trim())
    expect(names()).toEqual(['Ada', 'Zoe'])
    const paginator = fixture.componentInstance.paginator()
    paginator.pageIndex = 1
    const input = fixture.nativeElement.querySelector('input')
    input.value = ' ZO '
    input.dispatchEvent(new Event('input'))
    await fixture.whenStable()
    expect(paginator.pageIndex).toBe(0)
    expect(names()).toEqual(['Zoe'])
})

it('discards late responses when the list source changes and keeps local edits', () => {
    const first = new Subject<{id: string}[]>()
    const source = signal(first.asObservable())
    const rows = TestBed.runInInjectionContext(() => editableRows(source))
    TestBed.tick()
    expect(rows.values()).toBeUndefined()
    first.next([{id: 'old'}])
    expect(rows.values()).toEqual([{id: 'old'}])
    source.set(of([{id: 'current'}]))
    TestBed.tick()
    rows.add({id: 'created'})
    rows.remove({id: 'current'})
    first.next([{id: 'late'}])
    expect(rows.values()).toEqual([{id: 'created'}])
    source.set(throwError(() => new Error('offline')))
    TestBed.tick()
    expect(rows.values()).toBeNull()
})

it('names the column of each value and offers only permitted actions', async () => {
    const fixture = TestBed.createComponent(AbstractTableComponent)
    fixture.componentRef.setInput('columns', [
        {attr: 'name', title: 'Name'},
        {attr: 'size', title: 'Größe'},
        {attr: 'note', title: 'Notiz'}
    ])
    fixture.componentRef.setInput('sort', {active: 'name', direction: 'asc'})
    fixture.componentRef.setInput('canEdit', true)
    fixture.componentRef.setInput('canDelete', false)
    fixture.componentRef.setInput('rows', [{name: 'Ada', size: 3, note: ''}])
    const edited: unknown[] = []
    fixture.componentInstance.editEmitter.subscribe(row => edited.push(row))
    await fixture.whenStable()

    const root: HTMLElement = fixture.nativeElement
    expect(root.querySelector('.lwm-card-title')!.textContent.trim()).toBe('Ada')
    expect(root.querySelector('[data-label="Größe"]')!.textContent.trim()).toBe('3')
    expect(root.querySelector('[data-label="Notiz"]:empty')).toBeTruthy()
    const buttons = root.querySelectorAll<HTMLElement>('td button')
    expect(Array.from(buttons, button => button.querySelector('.lwm-action-label')!.textContent)).toEqual([
        'Bearbeiten'
    ])
    buttons[0].click()
    expect(edited).toEqual([{name: 'Ada', size: 3, note: ''}])
})

it.each([
    [undefined, 'Wird geladen'],
    [null, 'konnten nicht geladen werden'],
    [[], 'Noch keine Einträge']
])('tells an empty table from one that is loading or has failed (%s)', async (rows, text) => {
    const fixture = TestBed.createComponent(AbstractTableComponent)
    fixture.componentRef.setInput('columns', [{attr: 'name', title: 'Name'}])
    fixture.componentRef.setInput('sort', {active: 'name', direction: 'asc'})
    fixture.componentRef.setInput('canEdit', false)
    fixture.componentRef.setInput('rows', rows)
    await fixture.whenStable()
    expect(fixture.nativeElement.querySelector('.empty').textContent).toContain(text)
})
