import {Component, DestroyRef, OnInit, ViewEncapsulation, inject, signal} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import * as d3 from 'd3'
import {CourseStatistics, ReportCardEntryService} from '../../services/report-card-entry.service'
import {EMPTY} from 'rxjs'
import {switchMap} from 'rxjs/operators'
import {ActivatedRoute} from '@angular/router'
import {ChartSelection, jsonDrawer, LegendSelection, LinearScale} from './d3-drawer'
import {AbstractHeaderComponent} from '../../abstract-header/abstract-header.component'

@Component({
    selector: 'lwm-evaluation-visualisation',
    templateUrl: './evaluation-visualisation.component.html',
    styleUrls: ['./evaluation-visualisation.component.scss'],
    encapsulation: ViewEncapsulation.None,
    imports: [AbstractHeaderComponent]
})
export class EvaluationVisualisationComponent implements OnInit {
    private readonly reportCardEntryService = inject(ReportCardEntryService)
    private readonly route = inject(ActivatedRoute)
    private readonly destroyRef = inject(DestroyRef)

    // d3 constants
    private readonly width
    private readonly height
    private readonly margin
    private readonly colors = ['#A7414A', '#00743F', '#888C46', '#A3586D', '#0ABDA0']

    readonly title = signal('Statistik')

    constructor() {
        this.margin = {top: 30, right: 60, bottom: 60, left: 60}
        this.width = window.outerWidth - this.margin.left - this.margin.right
        this.height = window.outerHeight * 0.6 - this.margin.top - this.margin.bottom
    }

    ngOnInit() {
        this.route.paramMap
            .pipe(
                switchMap(params => {
                    const cid = params.get('cid')
                    const sid = params.get('sid')
                    return cid && sid ? this.reportCardEntryService.statistics(cid, sid) : EMPTY
                }),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe(({course, semester, labworks}) => {
                this.title.set(`Statistik für ${course} im ${semester}`)
                this.renderSvg(labworks)
            })
    }

    private renderSvg = (labworks: CourseStatistics['labworks']) => {
        const numberOfAssignments = Math.max(1, ...labworks.flatMap(l => l.assignments.map(a => a.index + 1)))
        const draw = this.prepareSvg(numberOfAssignments)
        labworks.forEach(({label, assignments}, i) => draw(assignments, label, this.colors[i % this.colors.length]))
    }

    private prepareSvg = (numberOfAssignments: number) => {
        const container = d3.select('#svgContainer')
        const svg = this.addSvg(container)
        const [scaleX, scaleY] = this.addAxis(svg, numberOfAssignments)
        this.labelAxis(svg, 'Aufgaben', 'Teilnehmer in %')

        return jsonDrawer(svg, container, scaleX, scaleY)
    }

    private addSvg = (container: LegendSelection): ChartSelection =>
        container
            .append('svg')
            .attr('width', this.width + this.margin.left + this.margin.right)
            .attr('height', this.height + this.margin.top + this.margin.bottom)
            .append('g')
            .attr('transform', 'translate(' + this.margin.left + ',' + this.margin.top + ')')

    private addAxis = (svg: ChartSelection, numberOfAssignments: number): [LinearScale, LinearScale] => {
        const ticks = [...new Array(numberOfAssignments)].map((_, i) => i + 1)

        const scaleX = d3.scaleLinear().domain([1, numberOfAssignments]).range([0, this.width])

        svg.append('g')
            .attr('transform', 'translate(0,' + this.height + ')')
            .call(
                d3
                    .axisBottom(scaleX)
                    .tickValues(ticks)
                    .tickFormat(_ => _.valueOf().toFixed())
            )

        const scaleY = d3.scaleLinear().domain([0, 100]).range([this.height, 0])

        svg.append('g').call(d3.axisLeft(scaleY))

        return [scaleX, scaleY]
    }

    private labelAxis = (svg: ChartSelection, xLabel: string, yLabel: string) => {
        svg.append('text')
            .attr('transform', 'translate(' + this.width / 2 + ' ,' + (this.height + this.margin.bottom * 0.75) + ')')
            .style('text-anchor', 'middle')
            .text(xLabel)

        svg.append('text')
            .attr('transform', 'rotate(-90)')
            .attr('y', 0 - this.margin.left)
            .attr('x', 0 - this.height / 2)
            .attr('dy', '1em')
            .style('text-anchor', 'middle')
            .text(yLabel)
    }
}
