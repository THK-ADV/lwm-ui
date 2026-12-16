import {AssignmentStatistics} from '../../services/report-card-entry.service'
import {EntryType} from '../../models/assignment-plan.model'
import * as d3 from 'd3'

interface LineData {
    x: number
    yp: number
    ya: number
    total: number
    label: string
}

interface AreaData {
    x: number
    y0p: number
    y1p: number
}

export type ChartSelection = d3.Selection<SVGGElement, unknown, HTMLElement, unknown>
export type LegendSelection = d3.Selection<d3.BaseType, unknown, HTMLElement, unknown>
export type LinearScale = d3.ScaleLinear<number, number>

const toLineData = (
    data: AssignmentStatistics[],
    label: EntryType,
    amount: (a: AssignmentStatistics) => number
): LineData[] =>
    data.map(a => ({x: a.index + 1, yp: (100 / a.total) * amount(a), ya: amount(a), total: a.total, label}))

const toAreaData = (data: AssignmentStatistics[]): AreaData[] =>
    data.map(a => ({x: a.index + 1, y0p: (100 / a.total) * a.certified, y1p: (100 / a.total) * a.attended}))

export function jsonDrawer(svg: ChartSelection, container: LegendSelection, scaleX: LinearScale, scaleY: LinearScale) {
    const allCircles = svg.selectAll('circle')

    function drawLine(data: LineData[], color: string) {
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
            .attr('stroke-width', 1.5)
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
            .style('opacity', '0.5')
            .style('mix-blend-mode', 'multiply')
    }

    function drawCircle(dataset: LineData[], itemColor: string) {
        const data = dataset.filter(d => d.yp > 0.0)

        allCircles
            .data(data)
            .enter()
            .append('circle')
            .attr('cx', d => scaleX(d.x)!)
            .attr('cy', d => scaleY(d.yp)!)
            .attr('r', 3)
            .attr('fill', itemColor)
            .on('mouseover', function (d) {
                const x = parseFloat(d3.select(this).attr('cx')) + 5 / 2
                const y = parseFloat(d3.select(this).attr('cy')) + 14

                showTooltip(x, y, d)
            })
            .on('mouseout', () => {
                removeTooltip()
            })
    }

    function showTooltip(x: number, y: number, d: LineData) {
        const body = d.ya + ' / ' + d.total + ' (' + d.yp.toFixed(2) + '%)'
        const head = d.label

        const tt = d3
            .select('#tooltip')
            .style('left', x + 'px')
            .style('top', y + 'px')

        tt.select('#bodyValue').text(body)

        tt.select('#headlineValue').text(head)

        d3.select('#tooltip').classed('hidden', false)
    }

    function removeTooltip() {
        d3.select('#tooltip').classed('hidden', true)
    }

    function drawLegend(name: string, itemColor: string) {
        container.append('p').text(name).style('color', itemColor)
    }

    function drawJson(data: AssignmentStatistics[], labworkLabel: string, itemColor: string) {
        const attendanceData = toLineData(data, 'Anwesenheitspflichtig', a => a.attended)
        const certificateData = toLineData(data, 'Testat', a => a.certified)
        const bothData = toAreaData(data)

        drawArea(bothData, itemColor)
        drawLine(attendanceData, itemColor)
        drawLine(certificateData, itemColor)
        drawLegend(labworkLabel, itemColor)
        drawCircle(attendanceData.concat(certificateData), itemColor)
    }

    return Object.freeze(drawJson)
}
