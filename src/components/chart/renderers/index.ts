// /src/components/chart/renderers/index.ts
// Renderer registry that maps chart types to D3 rendering functions.
// This exists to keep ChartCanvas simple and enable modular chart implementations.
// RELEVANT FILES: src/components/chart/ChartCanvas.tsx, src/lib/services/GeminiClient.ts
import * as d3 from "d3";
import type { ChartConfig } from "@/lib/services/GeminiClient";

export type Renderer = (
  svg: d3.Selection<SVGSVGElement | null, unknown, null, undefined>,
  data: Array<Record<string, unknown>>,
  config: ChartConfig,
  size: { width: number; height: number }
) => VoidFunction | void;

const registry: Partial<Record<ChartConfig["type"], Renderer>> = {
  // Stubbed; full implementations added in renderers-core task.
  bar(svg, data, config, size) {
    const { width, height } = size;
    const margin = { top: 24, right: 16, bottom: 40, left: 48 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;
    const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
    const xKey = config.mappings.x!;
    const yKey = config.mappings.y as string;
    const accent = String((config.options as any)?.accent ?? "#2563EB");
    const x = d3
      .scaleBand()
      .domain(data.map((d) => String(d[xKey])))
      .range([0, innerW])
      .padding(0.2);
    const y = d3
      .scaleLinear()
      .domain([0, d3.max(data, (d) => Number(d[yKey]) || 0) ?? 0])
      .nice()
      .range([innerH, 0]);
    g.append("g").attr("transform", `translate(0,${innerH})`).call(d3.axisBottom(x).tickSizeOuter(0));
    g.append("g").call(d3.axisLeft(y));
    const bars = g
      .selectAll("rect")
      .data(data)
      .join("rect")
      .attr("x", (d) => x(String(d[xKey])) ?? 0)
      .attr("y", (d) => y(Number(d[yKey]) || 0))
      .attr("width", x.bandwidth())
      .attr("height", (d) => innerH - y(Number(d[yKey]) || 0))
      .attr("fill", accent);
    bars.append("title").text((d) => `${String(d[xKey])}: ${Number(d[yKey]) || 0}`);
  },
  line(svg, data, config, size) {
    const { width, height } = size;
    const margin = { top: 24, right: 16, bottom: 40, left: 48 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;
    const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
    const xKey = config.mappings.x!;
    const yKey = config.mappings.y as string;
    const parseDate = (v: unknown) => (v instanceof Date ? v : new Date(String(v)));
    const x = d3
      .scaleUtc()
      .domain(d3.extent(data, (d) => parseDate(d[xKey])) as [Date, Date])
      .range([0, innerW]);
    const y = d3
      .scaleLinear()
      .domain([0, d3.max(data, (d) => Number(d[yKey]) || 0) ?? 0])
      .nice()
      .range([innerH, 0]);
    g.append("g").attr("transform", `translate(0,${innerH})`).call(d3.axisBottom(x));
    g.append("g").call(d3.axisLeft(y));
    const accent = String((config.options as any)?.accent ?? "#2563EB");
    const line = d3
      .line<Record<string, unknown>>()
      .x((d) => x(parseDate(d[xKey])))
      .y((d) => y(Number(d[yKey]) || 0));
    g.append("path").datum(data).attr("fill", "none").attr("stroke", accent).attr("stroke-width", 2).attr("d", line);
    // Optional: points with tooltips
    g.selectAll("circle")
      .data(data)
      .join("circle")
      .attr("cx", (d) => x(parseDate(d[xKey])))
      .attr("cy", (d) => y(Number(d[yKey]) || 0))
      .attr("r", 2)
      .attr("fill", accent)
      .append("title")
      .text((d) => `${String(d[xKey])}: ${Number(d[yKey]) || 0}`);
  },
  "grouped-bar"(svg, data, config, size) {
    const { width, height } = size;
    const margin = { top: 24, right: 16, bottom: 40, left: 48 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;
    const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
    const xKey = config.mappings.x!;
    const groupKey = config.mappings.group!;
    const yKey = config.mappings.y as string;
    const groups = d3.group(data, (d) => String(d[xKey]));
    const subGroups = Array.from(new Set(data.map((d) => String(d[groupKey]))));
    const x0 = d3.scaleBand().domain(Array.from(groups.keys())).range([0, innerW]).padding(0.2);
    const x1 = d3.scaleBand().domain(subGroups).range([0, x0.bandwidth()]).padding(0.1);
    const y = d3
      .scaleLinear()
      .domain([0, d3.max(data, (d) => Number(d[yKey]) || 0) ?? 0])
      .nice()
      .range([innerH, 0]);
    const accent = String((config.options as any)?.accent ?? "#2563EB");
    const color = d3
      .scaleOrdinal<string>()
      .domain(subGroups)
      .range((d3.schemeTableau10 as any).map((c: string, i: number) => (i === 0 ? accent : c)));
    g.append("g").attr("transform", `translate(0,${innerH})`).call(d3.axisBottom(x0).tickSizeOuter(0));
    g.append("g").call(d3.axisLeft(y));
    for (const [cat, rows] of groups) {
      const gr = g
        .append("g")
        .attr("transform", `translate(${x0(cat)},0)`)
        .selectAll("rect")
        .data(rows)
        .join("rect")
        .attr("x", (d) => x1(String(d[groupKey])) ?? 0)
        .attr("y", (d) => y(Number(d[yKey]) || 0))
        .attr("width", x1.bandwidth())
        .attr("height", (d) => innerH - y(Number(d[yKey]) || 0))
        .attr("fill", (d) => color(String(d[groupKey])));
      gr.append("title").text((d) => `${cat} • ${String(d[groupKey])}: ${Number(d[yKey]) || 0}`);
    }
    // Legend with toggle
    if ((config.options as any)?.legend !== false) {
      const legend = svg.append("g").attr("transform", `translate(${width - 120},${16})`);
      subGroups.forEach((s, i) => {
        const yPos = i * 18;
        const entry = legend.append("g").attr("transform", `translate(0,${yPos})`).style("cursor", "pointer");
        entry.append("rect").attr("width", 12).attr("height", 12).attr("fill", color(s));
        entry.append("text").attr("x", 16).attr("y", 10).attr("font-size", 12).text(s);
        let visible = true;
        entry.on("click", () => {
          visible = !visible;
          entry.select("rect").attr("opacity", visible ? 1 : 0.3);
          // Toggle all bars of this subgroup
          g.selectAll("rect")
            .filter((d: any) => String(d[groupKey]) === s)
            .attr("opacity", visible ? 1 : 0.15);
        });
      });
    }
  },
  "stacked-bar"(svg, data, config, size) {
    const { width, height } = size;
    const margin = { top: 24, right: 16, bottom: 40, left: 48 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;
    const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
    const xKey = config.mappings.x!;
    // For stacked bar, y can be array of series names
    const ySeries = Array.isArray(config.mappings.y) ? (config.mappings.y as string[]) : [config.mappings.y as string];
    const x = d3.scaleBand().domain(data.map((d) => String(d[xKey]))).range([0, innerW]).padding(0.2);
    const y = d3
      .scaleLinear()
      .domain([
        0,
        d3.max(data, (d) => d3.sum(ySeries, (k) => Number((d as any)[k]) || 0)) ?? 0,
      ] as [number, number])
      .nice()
      .range([innerH, 0]);
    const accent = String((config.options as any)?.accent ?? "#2563EB");
    const color = d3
      .scaleOrdinal<string>()
      .domain(ySeries)
      .range((d3.schemeTableau10 as any).map((c: string, i: number) => (i === 0 ? accent : c)));
    const stacked = d3.stack<Record<string, unknown>>().keys(ySeries)(data as any);
    g.append("g").attr("transform", `translate(0,${innerH})`).call(d3.axisBottom(x).tickSizeOuter(0));
    g.append("g").call(d3.axisLeft(y));
    g
      .selectAll("g.layer")
      .data(stacked)
      .join("g")
      .attr("class", "layer")
      .attr("fill", (d) => color(d.key))
      .selectAll("rect")
      .data((d) => d)
      .join("rect")
      .attr("x", (_d, i) => x(String((data as any)[i][xKey])) ?? 0)
      .attr("y", (d) => y(d[1]))
      .attr("height", (d) => y(d[0]) - y(d[1]))
      .attr("width", x.bandwidth());
  },
  scatter(svg, data, config, size) {
    const { width, height } = size;
    const margin = { top: 24, right: 16, bottom: 40, left: 48 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;
    const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
    const xKey = config.mappings.x!;
    const yKey = config.mappings.y as string;
    const colorKey = config.mappings.color as string | undefined;
    const x = d3
      .scaleLinear()
      .domain(d3.extent(data, (d) => Number(d[xKey]) || 0) as [number, number])
      .nice()
      .range([0, innerW]);
    const y = d3
      .scaleLinear()
      .domain(d3.extent(data, (d) => Number(d[yKey]) || 0) as [number, number])
      .nice()
      .range([innerH, 0]);
    const accent = String((config.options as any)?.accent ?? "#2563EB");
    const color = colorKey
      ? d3
          .scaleOrdinal<string>()
          .domain(Array.from(new Set(data.map((d) => String(d[colorKey!])))))
          .range((d3.schemeTableau10 as any).map((c: string, i: number) => (i === 0 ? accent : c)))
      : () => accent;
    g.append("g").attr("transform", `translate(0,${innerH})`).call(d3.axisBottom(x));
    g.append("g").call(d3.axisLeft(y));
    const pts = g
      .selectAll("circle")
      .data(data)
      .join("circle")
      .attr("cx", (d) => x(Number(d[xKey]) || 0))
      .attr("cy", (d) => y(Number(d[yKey]) || 0))
      .attr("r", 3)
      .attr("fill", (d) => (colorKey ? (color as any)(String(d[colorKey])) : "#2563EB"))
      .attr("opacity", 0.8);
    pts.append("title").text((d) => `${xKey}: ${Number(d[xKey]) || 0}, ${yKey}: ${Number(d[yKey]) || 0}`);
    // Legend for color categories
    if (colorKey && (config.options as any)?.legend !== false) {
      const cats = Array.from(new Set(data.map((d) => String(d[colorKey]))));
      const legend = svg.append("g").attr("transform", `translate(${width - 120},${16})`);
      cats.forEach((s, i) => {
        const yPos = i * 18;
        const entry = legend.append("g").attr("transform", `translate(0,${yPos})`).style("cursor", "pointer");
        entry.append("rect").attr("width", 12).attr("height", 12).attr("fill", (color as any)(s));
        entry.append("text").attr("x", 16).attr("y", 10).attr("font-size", 12).text(s);
        let visible = true;
        entry.on("click", () => {
          visible = !visible;
          entry.select("rect").attr("opacity", visible ? 1 : 0.3);
          g.selectAll("circle")
            .filter((d: any) => String(d[colorKey]) === s)
            .attr("opacity", visible ? 0.8 : 0.1);
        });
      });
    }
  },
  pie(svg, data, config, size) {
    const { width, height } = size;
    const radius = Math.min(width, height) / 2 - 10;
    const g = svg
      .append("g")
      .attr("transform", `translate(${width / 2},${height / 2})`);
    const key = config.mappings.x as string;
    const valueKey = (config.mappings.y as string) || key;
    const pie = d3.pie<Record<string, unknown>>().value((d) => Number(d[valueKey]) || 1);
    const arcs = pie(data);
    const arc = d3.arc<d3.PieArcDatum<Record<string, unknown>>>().innerRadius(0).outerRadius(radius);
    const accent = String((config.options as any)?.accent ?? "#2563EB");
    const color = d3
      .scaleOrdinal<string>()
      .domain(data.map((d) => String(d[key])))
      .range((d3.schemeTableau10 as any).map((c: string, i: number) => (i === 0 ? accent : c)));
    g
      .selectAll("path")
      .data(arcs)
      .join("path")
      .attr("d", arc as any)
      .attr("fill", (d) => color(String(d.data[key])))
      .attr("stroke", "white")
      .attr("stroke-width", 1);
  },
  histogram(svg, data, config, size) {
    const { width, height } = size;
    const margin = { top: 24, right: 16, bottom: 40, left: 48 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;
    const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
    const xKey = config.mappings.x as string;
    const values = data.map((d) => Number(d[xKey]) || 0);
    const x = d3.scaleLinear().domain(d3.extent(values) as [number, number]).nice().range([0, innerW]);
    const bins = d3.bin().domain(x.domain() as [number, number]).thresholds(30)(values);
    const y = d3.scaleLinear().domain([0, d3.max(bins, (d) => d.length) ?? 0]).nice().range([innerH, 0]);
    g.append("g").attr("transform", `translate(0,${innerH})`).call(d3.axisBottom(x));
    g.append("g").call(d3.axisLeft(y));
    const accent = String((config.options as any)?.accent ?? "#2563EB");
    g
      .selectAll("rect")
      .data(bins)
      .join("rect")
      .attr("x", (d) => x(d.x0 ?? 0) + 1)
      .attr("y", (d) => y(d.length))
      .attr("width", (d) => Math.max(0, x(d.x1 ?? 0) - x(d.x0 ?? 0) - 1))
      .attr("height", (d) => innerH - y(d.length))
      .attr("fill", accent);
  },
};

export function getRenderer(type: ChartConfig["type"]): Renderer | undefined {
  return registry[type];
}


