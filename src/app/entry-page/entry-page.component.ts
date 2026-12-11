import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';

@Component({
    selector: 'app-entry-page',
    templateUrl: './entry-page.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrls: ['./entry-page.component.scss']
})
export class EntryPageComponent implements OnInit {

  constructor() { }

  ngOnInit() {
    console.log('entry page')
  }

}
