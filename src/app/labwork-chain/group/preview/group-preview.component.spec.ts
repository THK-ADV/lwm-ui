import {TestBed} from '@angular/core/testing'
import {provideHttpClient} from '@angular/common/http'
import {GroupPreviewComponent} from './group-preview.component'

it('describes conflicts by group, time and number of people', () => {
    TestBed.configureTestingModule({providers: [provideHttpClient()]})
    const fixture = TestBed.createComponent(GroupPreviewComponent)
    const conflict = {group: 'g', date: '2026-04-01', start: '09:00:00', end: '10:30:00'}
    fixture.componentRef.setInput('labwork', {label: 'AP'})
    fixture.componentRef.setInput('applications', 1)
    fixture.componentRef.setInput('hasPermission', true)
    fixture.componentRef.setInput('preview', {
        plan: {labwork: 'l', groups: [{id: 'g', label: 'A', members: []}], entries: []},
        conflicts: [
            {...conflict, members: ['x']},
            {...conflict, members: ['x', 'y']}
        ],
        fitness: 0
    })
    fixture.detectChanges()
    const text = fixture.nativeElement.textContent
    expect(text).toContain('Grp. A, 01.04.2026, 09:00 - 10:30 Uhr: 1 Person hat zur selben Zeit')
    expect(text).toContain('2 Personen haben')
})
