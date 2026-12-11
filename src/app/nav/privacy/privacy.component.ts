import {Component, OnInit} from '@angular/core'
import {AbstractHeaderComponent} from '../../abstract-header/abstract-header.component'

@Component({
    selector: 'lwm-privacy',
    templateUrl: './privacy.component.html',
    styleUrls: ['./privacy.component.scss'],
    imports: [AbstractHeaderComponent]
})
export class PrivacyComponent implements OnInit {

    constructor() {
    }

    ngOnInit(): void {
    }

}
