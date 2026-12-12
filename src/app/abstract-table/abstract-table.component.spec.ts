import {TestBed} from '@angular/core/testing'
import {of, Subject} from 'rxjs'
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
    const names = () => Array.from(fixture.nativeElement.querySelectorAll('td'), (cell: HTMLElement) => cell.textContent.trim())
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
