import {Component, output} from '@angular/core'
import {MatIcon} from '@angular/material/icon'

@Component({
    selector: 'lwm-table-filter',
    templateUrl: './table-filter.component.html',
    styleUrls: ['./table-filter.component.scss'],
    imports: [MatIcon]
})
export class TableFilterComponent {
    readonly filter = output<string>()
}
