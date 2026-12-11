import {TestBed} from '@angular/core/testing'
import {of, Subject} from 'rxjs'
import {AbstractTableComponent} from './abstract-table.component'

it('sorts synchronous results, switches sources and resets the page on filtering', async () => {
    const fixture = TestBed.createComponent(AbstractTableComponent)
    const source = new Subject<{name: string}[]>()
    fixture.componentRef.setInput('columns', [{attr: 'name', title: 'Name'}])
    fixture.componentRef.setInput('sort', {active: 'name', direction: 'asc'})
    fixture.componentRef.setInput('canEdit', false)
    fixture.componentRef.setInput('data$', source)
    await fixture.whenStable()
    source.next([{name: 'Old'}])
    fixture.componentRef.setInput('data$', of([{name: 'Zoe'}, {name: 'Ada'}]))
    await fixture.whenStable()
    source.next([{name: 'Late'}])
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
