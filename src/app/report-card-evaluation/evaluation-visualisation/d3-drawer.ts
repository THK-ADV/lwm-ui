import {AssignmentStatistics} from '../../services/report-card-entry.service'
import {EntryType} from '../../models/assignment-plan.model'
import * as d3 from 'd3'

interface LineData {
    x: number
    yp: number
    ya: number
    total: number
    label: EntryType
}

interface AreaData {
    x: number
    y0p: number
    y1p: number
}

export type ChartSelection = d3.Selection<SVGGElement, unknown, null, undefined>
export type LegendSelection = d3.Selection<HTMLElement, unknown, null, undefined>
export type LinearScale = d3.ScaleLinear<number, number>

const toLineData = (
    data: AssignmentStatistics[],
    label: EntryType,
    amount: (a: AssignmentStatistics) => number
): LineData[] =>
    data.map(a => ({x: a.index + 1, yp: (100 / a.total) * amount(a), ya: amount(a), total: a.total, label}))

const toAreaData = (data: AssignmentStatistics[]): AreaData[] =>
    data.map(a => ({x: a.index + 1, y0p: (100 / a.total) * a.certified, y1p: (100 / a.total) * a.attended}))

const measures: Partial<Record<EntryType, string>> = {Anwesenheitspflichtig: 'anwesend', Testat: 'Testat bestanden'}

const labelOf = ({x, ya, total, yp, label}: LineData) =>
    `Aufgabe ${x}: ${ya} von ${total} ${measures[label]} (${yp.toFixed(0)} %)`

export function jsonDrawer(svg: ChartSelection, container: LegendSelection, scaleX: LinearScale, scaleY: LinearScale) {
    const allCircles = svg.selectAll('circle')

    function drawLine(data: LineData[], color: string, dashes = 'none') {
        const line = d3
            .line<LineData>()
            .curve(d3.curveCardinal.tension(0.8))
            .defined(d => d.yp > 0)
            .x(function (d) {
                return scaleX(d.x)!
            })
            .y(function (d) {
                return scaleY(d.yp)!
            })

        svg.append('path')
            .datum(data)
            .attr('fill', 'none')
            .attr('stroke', color)
            .attr('stroke-width', 2)
            .attr('stroke-dasharray', dashes)
            .attr('d', line)
    }

    function drawArea(data: AreaData[], color: string) {
        const area = d3
            .area<AreaData>()
            .defined(d => d.y0p > 0.0 && d.y1p > 0.0)
            .x(d => scaleX(d.x)!)
            .y0(d => scaleY(d.y0p)!)
            .y1(d => scaleY(d.y1p)!)

        svg.append('path')
            .datum(data)
            .attr('fill', color)
            .attr('stroke', 'none')
            .attr('d', area)
            .style('opacity', '0.12')
    }

    function drawCircle(dataset: LineData[], name: string, itemColor: string) {
        const data = dataset.filter(d => d.yp > 0.0)

        allCircles
            .data(data)
            .enter()
            .append('circle')
            .attr('cx', d => scaleX(d.x)!)
            .attr('cy', d => scaleY(d.yp)!)
            .attr('r', 4)
            .attr('fill', itemColor)
            .append('title')
            .text(d => `${name}, ${labelOf(d)}`)
    }

    function drawLegend(name: string, itemColor: string) {
        const entry = container.append('p')
        entry.append('i').style('background-color', itemColor)
        entry.append('span').text(name)
    }

    function drawJson(data: AssignmentStatistics[], labworkLabel: string, itemColor: string) {
        const attendanceData = toLineData(data, 'Anwesenheitspflichtig', a => a.attended)
        const certificateData = toLineData(data, 'Testat', a => a.certified)
        const bothData = toAreaData(data)

        drawArea(bothData, itemColor)
        drawLine(attendanceData, itemColor)
        drawLine(certificateData, itemColor, '6 4')
        drawLegend(labworkLabel, itemColor)
        drawCircle(attendanceData.concat(certificateData), labworkLabel, itemColor)
    }

    return Object.freeze(drawJson)
}
