import {TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import {Subject} from 'rxjs'
import {vi} from 'vitest'
import {ReportCardEvaluation} from '../../models/report-card-evaluation'
import {LoadingService} from '../../services/loading.service'
import {ReportCardEntryService} from '../../services/report-card-entry.service'
import {ReportCardEvaluationService} from '../../services/report-card-evaluation.service'
import {EvaluationListComponent} from './evaluation-list.component'

const row: ReportCardEvaluation = {
    student: {id: 'student', systemId: 'sid', firstname: 'F', lastname: 'L'},
    passed: true,
    kind: null,
    lastModified: new Date(2026, 1, 2)
}

async function setup() {
    const initial = new Subject<ReportCardEvaluation[]>()
    const result = new Subject<ReportCardEvaluation[]>()
    const create = vi.fn(() => result)
    TestBed.configureTestingModule({
        providers: [
            provideRouter([]),
            {provide: ReportCardEvaluationService, useValue: {getAll: () => initial, create}},
            {provide: ReportCardEntryService, useValue: {}}
        ]
    })
    const fixture = TestBed.createComponent(EvaluationListComponent)
    fixture.componentRef.setInput('labwork', {id: 'lab', course: {id: 'course'}})
    fixture.componentRef.setInput('hasPermission', true)
    await fixture.whenStable()
    const list = fixture.componentInstance
    const evaluate = () => list.onAction({type: 'evaluate'})
    return {list, initial, result, evaluate, create}
}

it('keeps the evaluation results when the initial request finishes late', async () => {
    const {list, initial, result, evaluate} = await setup()
    evaluate()
    result.next([row])
    result.complete()
    initial.next([{...row, passed: false}])
    expect(list.dataSource.data[0].passed).toBe(true)
    expect(list.summary()).toMatchObject({passed: 1})
})

it('ignores repeated clicks during an evaluation, allows retry and clears an empty summary', async () => {
    const {list, initial, result, evaluate, create} = await setup()
    const loading = TestBed.inject(LoadingService)
    initial.next([row])
    initial.complete()
    expect(list.summary()).toBeDefined()
    evaluate()
    evaluate()
    expect(create).toHaveBeenCalledOnce()
    expect(loading.isSpinning()).toBe(true)
    result.error(new Error('offline'))
    expect(loading.isSpinning()).toBe(false)
    const retry = new Subject<ReportCardEvaluation[]>()
    create.mockReturnValueOnce(retry)
    evaluate()
    expect(create).toHaveBeenCalledTimes(2)
    retry.next([])
    retry.complete()
    expect(list.dataSource.data).toEqual([])
    expect(list.summary()).toBeUndefined()
    expect(loading.isSpinning()).toBe(false)
})
