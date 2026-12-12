import {TestBed} from '@angular/core/testing'
import {FormControl, FormGroup, Validators} from '@angular/forms'
import {of} from 'rxjs'
import {SemesterService} from '../services/semester.service'
import {SemesterComponent} from './semester.component'

it('accepts a corrected semester end date without editing the start date again', () => {
    TestBed.configureTestingModule({providers: [
        {provide: SemesterService, useValue: {getAll: () => of([])}}
    ]})
    const {validator} = TestBed.createComponent(SemesterComponent).componentInstance.form
    const group = new FormGroup({
        start: new FormControl(new Date(2026, 8, 10), Validators.required),
        end: new FormControl(new Date(2026, 8, 5), Validators.required)
    }, validator)

    expect(group.hasError('start')).toBe(true)
    group.controls.end.setValue(new Date(2026, 8, 10))
    expect(group.invalid).toBe(true)
    group.controls.end.setValue(new Date(2026, 8, 20))
    expect(group.valid).toBe(true)
})
