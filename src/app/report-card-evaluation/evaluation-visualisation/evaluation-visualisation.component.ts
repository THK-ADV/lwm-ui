import {
    Component,
    ElementRef,
    ViewEncapsulation,
    afterRenderEffect,
    computed,
    inject,
    signal,
    viewChild
} from '@angular/core'
import {toSignal} from '@angular/core/rxjs-interop'
import * as d3 from 'd3'
import {CourseStatistics, ReportCardEntryService} from '../../services/report-card-entry.service'
import {catchError, of, switchMap} from 'rxjs'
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
export class EvaluationVisualisationComponent {
    private readonly reportCardEntryService = inject(ReportCardEntryService)
    private readonly route = inject(ActivatedRoute)

    private readonly chart = viewChild.required<ElementRef<HTMLElement>>('chart')

    private readonly margin = {top: 30, right: 20, bottom: 60, left: 60}
    private width = 0
    private height = 0
    private readonly colors = ['#1E8A6A', '#C4541A', '#2F6FB5', '#A23B78', '#8A7A12']

    private readonly params = toSignal(this.route.paramMap, {requireSync: true})
    private readonly statistics = toSignal(
        this.route.paramMap.pipe(
            switchMap(params => {
                const cid = params.get('cid')
                const sid = params.get('sid')
                if (!cid || !sid) return of(null)
                // HttpService reports the error. Clear any previous chart and keep listening for route changes.
                return this.reportCardEntryService.statistics(cid, sid).pipe(catchError(() => of(null)))
            })
        )
    )
    readonly labworks = computed(() => this.statistics()?.labworks ?? [])
    readonly back = computed(() => ({label: 'Zum Modul', path: ['/e/courses', this.params().get('cid')!]}))
    readonly title = computed(() => {
        const stats = this.statistics()
        return stats ? `Statistik für ${stats.course} im ${stats.semester}` : 'Statistik'
    })

    constructor() {
        // Drawing changes the observed height. Schedule it outside the ResizeObserver callback.
        const availableWidth = signal(0)
        afterRenderEffect(onCleanup => {
            const observer = new ResizeObserver(([entry]) => availableWidth.set(Math.round(entry.contentRect.width)))
            observer.observe(this.chart().nativeElement)
            onCleanup(() => observer.disconnect())
        })
        afterRenderEffect(() => {
            const stats = this.statistics()
            const width = availableWidth()
            if (!width) return
            const chart = this.chart().nativeElement
            chart.replaceChildren()
            if (stats) this.renderSvg(chart, stats.labworks, width)
        })
    }

    private renderSvg = (chart: HTMLElement, labworks: CourseStatistics['labworks'], available: number) => {
        const numberOfAssignments = Math.max(1, ...labworks.flatMap(l => l.assignments.map(a => a.index + 1)))
        this.width = available - this.margin.left - this.margin.right
        this.height = Math.min(Math.max(available * 0.5, 320), 560) - this.margin.top - this.margin.bottom

        const container = d3.select(chart)
        const svg = this.addSvg(container)
        const [scaleX, scaleY] = this.addAxis(svg, numberOfAssignments)
        this.labelAxis(svg, 'Aufgaben', 'Teilnehmer in %')

        const draw = jsonDrawer(svg, container, scaleX, scaleY)
        labworks.forEach(({label, assignments}, i) => draw(assignments, label, this.colors[i % this.colors.length]))
    }

    private addSvg = (container: LegendSelection): ChartSelection =>
        container
            .append('svg')
            .attr(
                'viewBox',
                `0 0 ${this.width + this.margin.left + this.margin.right} ${this.height + this.margin.top + this.margin.bottom}`
            )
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

        svg.append('g').attr('class', 'grid').call(d3.axisLeft(scaleY).ticks(5).tickSize(-this.width))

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
