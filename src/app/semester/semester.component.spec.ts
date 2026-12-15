import {TestBed} from '@angular/core/testing'
import {DialogMode} from '../shared-dialogs/dialog.mode'
import {of} from 'rxjs'
import {SemesterService} from '../services/semester.service'
import {SemesterComponent} from './semester.component'

it('accepts a corrected semester end date without editing the start date again', () => {
    TestBed.configureTestingModule({providers: [
        {provide: SemesterService, useValue: {getAll: () => of([])}}
    ]})
    const {form} = TestBed.createComponent(SemesterComponent).componentInstance
    const {formGroup: group} = form.dialog(DialogMode.create)
    group.setValue({label: 'WS', abbreviation: 'W', start: new Date(2026, 8, 10),
        end: new Date(2026, 8, 5), examStart: new Date(2026, 8, 15)})
    expect(group.hasError('start')).toBe(true)
    group.controls.end.setValue(new Date(2026, 8, 10))
    expect(group.invalid).toBe(true)
    group.controls.end.setValue(new Date(2026, 8, 20))
    expect(group.valid).toBe(true)
})
