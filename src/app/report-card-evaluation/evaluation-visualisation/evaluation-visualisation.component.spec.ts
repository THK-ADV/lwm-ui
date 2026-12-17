import {TestBed} from '@angular/core/testing'
import {ActivatedRoute, convertToParamMap} from '@angular/router'
import {of} from 'rxjs'
import {vi} from 'vitest'
import {ReportCardEntryService} from '../../services/report-card-entry.service'
import {EvaluationVisualisationComponent} from './evaluation-visualisation.component'

it('draws every assignment of the labworks', () => {
    const assignment = (index: number) => ({index, total: 4, attended: 3, certified: 2})
    const statistics = vi.fn(() =>
        of({
            course: 'AP',
            semester: 'WS',
            labworks: [{label: 'AP MI', assignments: [0, 1, 2].map(assignment)}]
        })
    )
    TestBed.configureTestingModule({
        providers: [
            {provide: ActivatedRoute, useValue: {paramMap: of(convertToParamMap({cid: 'course', sid: 'semester'}))}},
            {provide: ReportCardEntryService, useValue: {statistics}}
        ]
    })
    const fixture = TestBed.createComponent(EvaluationVisualisationComponent)
    document.body.append(fixture.nativeElement)
    fixture.detectChanges()

    const element: HTMLElement = fixture.nativeElement
    expect(statistics).toHaveBeenCalledWith('course', 'semester')
    expect(element.textContent).toContain('Statistik für AP im WS')
    expect(element.textContent).toContain('AP MI')
    const ticks = Array.from(element.querySelectorAll('.tick text'), tick => tick.textContent)
    expect(ticks.slice(0, 3)).toEqual(['1', '2', '3'])
    const heights = Array.from(element.querySelectorAll('circle'), circle => circle.getAttribute('cy'))
    expect(heights).toHaveLength(6)
    expect(new Set(heights).size).toBe(2)
})
