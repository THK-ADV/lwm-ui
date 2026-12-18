import {TestBed} from '@angular/core/testing'
import {ActivatedRoute, convertToParamMap} from '@angular/router'
import {BehaviorSubject, of, throwError} from 'rxjs'
import {vi} from 'vitest'
import {ReportCardEntryService} from '../../services/report-card-entry.service'
import {EvaluationVisualisationComponent} from './evaluation-visualisation.component'

afterEach(() => vi.unstubAllGlobals())

async function setup() {
    let resize!: (width: number) => void
    const disconnect = vi.fn()
    vi.stubGlobal(
        'ResizeObserver',
        class {
            constructor(callback: (entries: {contentRect: {width: number}}[]) => void) {
                resize = width => callback([{contentRect: {width}}])
            }
            observe = vi.fn()
            disconnect = disconnect
        }
    )

    const assignment = (index: number) => ({index, total: 4, attended: 3, certified: 2})
    const statistics = vi.fn(() =>
        of({
            course: 'AP',
            semester: 'WS',
            labworks: [{label: 'AP MI', assignments: [0, 1, 2].map(assignment)}]
        })
    )
    const paramMap = new BehaviorSubject(convertToParamMap({cid: 'course', sid: 'semester'}))
    TestBed.configureTestingModule({
        providers: [
            {provide: ActivatedRoute, useValue: {paramMap}},
            {provide: ReportCardEntryService, useValue: {statistics}}
        ]
    })
    const fixture = TestBed.createComponent(EvaluationVisualisationComponent)
    await fixture.whenStable()
    const element: HTMLElement = fixture.nativeElement
    return {fixture, element, resize, disconnect, statistics, paramMap}
}

it('draws every assignment and resizes the chart without duplicating or reloading statistics', async () => {
    const {fixture, element, resize, disconnect, statistics} = await setup()
    resize(912)
    await fixture.whenStable()
    const first = element.querySelector('svg')
    expect(first?.getAttribute('viewBox')).toBe('0 0 912 456')
    resize(912)
    await fixture.whenStable()
    expect(element.querySelector('svg')).toBe(first)
    resize(286)
    await fixture.whenStable()
    expect(element.querySelectorAll('svg')).toHaveLength(1)
    expect(element.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 286 320')
    expect(element.querySelectorAll('#svgContainer p')).toHaveLength(1)
    expect(statistics).toHaveBeenCalledExactlyOnceWith('course', 'semester')
    expect(element.textContent).toContain('Statistik für AP im WS')
    expect(element.textContent).toContain('AP MI')
    const ticks = Array.from(element.querySelectorAll('.tick text'), tick => tick.textContent)
    expect(ticks.slice(0, 3)).toEqual(['1', '2', '3'])
    const heights = Array.from(element.querySelectorAll('circle'), circle => circle.getAttribute('cy'))
    expect(heights).toHaveLength(6)
    expect(new Set(heights).size).toBe(2)
    expect(Array.from(element.querySelectorAll('tbody tr:first-child td'), cell => cell.textContent)).toEqual([
        'AP MI',
        '1',
        '3 von 4',
        '2 von 4'
    ])
    fixture.destroy()
    expect(disconnect).toHaveBeenCalledOnce()
})

it('clears stale statistics after a failed request and renders the next semester', async () => {
    const {fixture, element, resize, statistics, paramMap} = await setup()
    resize(360)
    await fixture.whenStable()
    expect(element.querySelector('svg')).toBeTruthy()
    statistics.mockReturnValueOnce(throwError(() => new Error('offline')))
    paramMap.next(convertToParamMap({cid: 'course', sid: 'failed'}))
    await fixture.whenStable()
    expect(element.querySelector('svg')).toBeNull()
    paramMap.next(convertToParamMap({cid: 'course', sid: 'next'}))
    await fixture.whenStable()
    expect(element.querySelector('svg')).toBeTruthy()
})
