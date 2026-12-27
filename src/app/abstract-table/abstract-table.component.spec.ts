import {TestBed} from '@angular/core/testing'
import {of, Subject} from 'rxjs'
import {vi} from 'vitest'
import {AlertService} from '../services/alert.service'
import {signal} from '@angular/core'
import {editableRows} from './editable-rows'
import {AbstractTableComponent} from './abstract-table.component'

it('sorts incoming rows and resets the page on filtering', async () => {
    const fixture = TestBed.createComponent(AbstractTableComponent)
    fixture.componentRef.setInput('columns', [{attr: 'name', title: 'Name'}])
    fixture.componentRef.setInput('sort', {active: 'name', direction: 'asc'})
    fixture.componentRef.setInput('actions', [])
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
    first.next([{id: 'old'}])
    expect(rows.values()).toEqual([{id: 'old'}])
    source.set(of([{id: 'current'}]))
    TestBed.tick()
    rows.add({id: 'created'})
    rows.remove({id: 'current'})
    first.next([{id: 'late'}])
    expect(rows.values()).toEqual([{id: 'created'}])
})

it('names the column of each value and offers only permitted actions', async () => {
    const fixture = TestBed.createComponent(AbstractTableComponent)
    fixture.componentRef.setInput('columns', [
        {attr: 'name', title: 'Name'},
        {attr: 'size', title: 'Größe'},
        {attr: 'note', title: 'Notiz'}
    ])
    fixture.componentRef.setInput('sort', {active: 'name', direction: 'asc'})
    fixture.componentRef.setInput('actions', ['edit'])
    fixture.componentRef.setInput('rows', [{name: 'Ada', size: 3, note: ''}])
    const edited: unknown[] = []
    fixture.componentInstance.performAction.subscribe(event => edited.push(event))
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
    root.querySelector<HTMLElement>('td')!.click()
    const event = {action: 'edit', row: {name: 'Ada', size: 3, note: ''}}
    expect(edited).toEqual([event, event])
})

it('filters and sorts by what the cells show', async () => {
    const fixture = TestBed.createComponent(AbstractTableComponent)
    const row = (id: string, lastname: string, day: number) => ({
        id,
        lecturer: {lastname},
        date: new Date(2026, 3, day)
    })
    fixture.componentRef.setInput('columns', [
        {attr: 'lecturer', title: 'Dozent'},
        {attr: 'date', title: 'Datum'}
    ])
    fixture.componentRef.setInput('tableContent', (r: ReturnType<typeof row>, attr: string) =>
        attr === 'date' ? `${r.date.getDate()}.4.` : r.lecturer.lastname
    )
    fixture.componentRef.setInput('sort', {active: 'lecturer', direction: 'asc'})
    fixture.componentRef.setInput('actions', ['sync'])
    fixture.componentRef.setInput('rows', [row('1', 'Zuse', 3), row('2', 'Ada', 20), row('3', 'Noether', 10)])
    await fixture.whenStable()

    const root: HTMLElement = fixture.nativeElement
    const names = () => Array.from(root.querySelectorAll('td[data-label=Dozent]'), cell => cell.textContent.trim())
    expect(names()).toEqual(['Ada', 'Noether', 'Zuse'])

    // As text, 10 and 20 would come before 3.
    root.querySelectorAll<HTMLElement>('th')[1].click()
    await fixture.whenStable()
    expect(names()).toEqual(['Zuse', 'Noether', 'Ada'])

    const filter = async (value: string) => {
        fixture.componentInstance.applyFilter(value)
        await fixture.whenStable()
        return names()
    }
    expect(await filter('NOE')).toEqual(['Noether'])
    expect(await filter('20.4')).toEqual(['Ada'])
    // The ID is not shown.
    expect(await filter('1')).toEqual(['Noether'])

    // Only editing is offered on the whole row.
    const events: unknown[] = []
    fixture.componentInstance.performAction.subscribe(event => events.push(event))
    root.querySelector<HTMLElement>('td')!.click()
    expect(events).toEqual([])
})

it('describes changes in words', () => {
    const report = vi.spyOn(TestBed.inject(AlertService), 'reportSuccess')
    const rows = TestBed.runInInjectionContext(() => editableRows<{id: string; label?: string}>(() => of([])))
    TestBed.tick()
    rows.add({id: '1', label: 'Raum A'})
    rows.addMany([{id: '2'}, {id: '3'}])
    rows.update({id: '2'})
    rows.remove({id: '1'})
    expect(report.mock.calls.flat()).toEqual([
        '„Raum A“ hinzugefügt.',
        '2 Einträge hinzugefügt.',
        'Eintrag gespeichert.',
        '„Raum A“ gelöscht.'
    ])
})
