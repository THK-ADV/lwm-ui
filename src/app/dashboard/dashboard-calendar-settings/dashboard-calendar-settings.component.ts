import {Component, computed, output, signal, ChangeDetectionStrategy} from '@angular/core'
import {ReactiveFormsModule, FormsModule} from '@angular/forms'
import {MatSlideToggle} from '@angular/material/slide-toggle'

@Component({
    selector: 'lwm-dashboard-calendar-settings',
    templateUrl: './dashboard-calendar-settings.component.html',
    styleUrls: ['./dashboard-calendar-settings.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [MatSlideToggle, ReactiveFormsModule, FormsModule]
})
export class DashboardCalendarSettingsComponent {

    readonly ownEntriesOnly = signal(true) // defaults to true

    readonly toggleLabel = computed(() =>
        this.ownEntriesOnly() ? 'Nur meine Termine anzeigen' : 'Alle Termine anzeigen'
    )

    readonly ownEntriesOnlyChange = output<boolean>()

    onToggleChange = (checked: boolean) =>
        this.ownEntriesOnlyChange.emit(checked)
}
