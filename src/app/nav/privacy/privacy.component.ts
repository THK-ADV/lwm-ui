import {Component, OnInit, ChangeDetectionStrategy} from '@angular/core'
import {AbstractHeaderComponent} from '../../abstract-header/abstract-header.component'

@Component({
    selector: 'lwm-privacy',
    templateUrl: './privacy.component.html',
    styleUrls: ['./privacy.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [AbstractHeaderComponent]
})
export class PrivacyComponent implements OnInit {

    constructor() {
    }

    ngOnInit(): void {
    }

}
