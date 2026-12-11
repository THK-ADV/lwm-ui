import {Component, DestroyRef, OnInit, inject, signal, ChangeDetectionStrategy} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {dateOrderingDESC} from '../../utils/functions'
import {EMPTY} from 'rxjs'
import {HttpBackend, HttpClient} from '@angular/common/http'
import {format} from '../../utils/lwmdate-adapter'
import {catchError} from 'rxjs/operators'
import {AbstractHeaderComponent} from '../../abstract-header/abstract-header.component'

interface ReleaseNote {
    date: Date
    dateLabel: string
    notes: string[]
    version: string
}

@Component({
    selector: 'lwm-release-notes',
    templateUrl: './release-notes.component.html',
    styleUrls: ['./release-notes.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [AbstractHeaderComponent]
})
export class ReleaseNotesComponent implements OnInit {
    private readonly destroyRef = inject(DestroyRef)
    // bypasses the interceptors (auth header, backend url) because the release notes are a local asset
    private readonly http = new HttpClient(inject(HttpBackend))

    readonly notes = signal<ReleaseNote[]>([])

    ngOnInit(): void {
        this.http.get('assets/release.json')
            .pipe(
                catchError(_ => EMPTY),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe(this.updateUI)
    }

    private updateUI = (json: Object) => {
        this.notes.set(Object.values(json)
            .map<ReleaseNote>(a => {
                const date = new Date(a.date)

                return ({
                    version: a.version,
                    date: date,
                    notes: a.notes,
                    dateLabel: format(date, 'dd.MM.yyyy')
                })
            })
            .filter(a => a.notes.length > 0)
            .sort((a, b) => dateOrderingDESC(a.date, b.date)))
    }
}
