import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { EquipoStats } from "../types";

const tooltipStyle = {
  background: "#0f2117",
  border: "1px solid #245038",
  borderRadius: 8,
  color: "#e6f7ec",
};

const COLORS = {
  win: "#22c55e",
  draw: "#ffcc4d",
  loss: "#ff5d6c",
  favor: "#38bdf8",
  contra: "#f97316",
  primary: "#22c55e",
  secondary: "#38bdf8",
};

interface ResultDistributionProps {
  victorias: number;
  empates: number;
  derrotas: number;
  height?: number;
}

export function ResultDistributionChart({
  victorias,
  empates,
  derrotas,
  height = 220,
}: ResultDistributionProps) {
  const data = [
    { name: "Victorias", value: victorias, fill: COLORS.win },
    { name: "Empates", value: empates, fill: COLORS.draw },
    { name: "Derrotas", value: derrotas, fill: COLORS.loss },
  ];

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#245038" />
          <XAxis dataKey="name" stroke="#93c0a6" fontSize={12} />
          <YAxis stroke="#93c0a6" fontSize={12} allowDecimals={false} />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="value" name="Partidos" radius={[6, 6, 0, 0]}>
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

interface GoalsChartProps {
  golesFavor: number;
  golesContra: number;
  height?: number;
}

export function GoalsChart({ golesFavor, golesContra, height = 220 }: GoalsChartProps) {
  const data = [
    { name: "A favor", value: golesFavor, fill: COLORS.favor },
    { name: "En contra", value: golesContra, fill: COLORS.contra },
  ];

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#245038" />
          <XAxis dataKey="name" stroke="#93c0a6" fontSize={12} />
          <YAxis stroke="#93c0a6" fontSize={12} allowDecimals={false} />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="value" name="Goles" radius={[6, 6, 0, 0]}>
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

interface ProbabilityChartProps {
  items: { label: string; value: number }[];
  height?: number;
}

export function ProbabilityChart({ items, height = 240 }: ProbabilityChartProps) {
  const data = items.map((item) => ({
    name: item.label,
    probabilidad: Math.round(item.value * 100),
  }));

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ top: 8, right: 20, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#245038" />
          <XAxis type="number" domain={[0, 100]} stroke="#93c0a6" fontSize={12} unit="%" />
          <YAxis type="category" dataKey="name" stroke="#93c0a6" fontSize={12} width={100} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v}%`, "Probabilidad"]} />
          <Bar dataKey="probabilidad" name="Probabilidad" fill={COLORS.primary} radius={[0, 6, 6, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

interface TeamComparisonChartProps {
  equipoA: EquipoStats;
  equipoB: EquipoStats;
  height?: number;
}

export function TeamComparisonChart({ equipoA, equipoB, height = 260 }: TeamComparisonChartProps) {
  const data = [
    {
      metrica: "Forma",
      [equipoA.nombre]: Math.round(equipoA.forma_reciente * 100),
      [equipoB.nombre]: Math.round(equipoB.forma_reciente * 100),
    },
    {
      metrica: "Goles favor",
      [equipoA.nombre]: equipoA.promedio_goles_favor,
      [equipoB.nombre]: equipoB.promedio_goles_favor,
    },
    {
      metrica: "Goles contra",
      [equipoA.nombre]: equipoA.promedio_goles_contra,
      [equipoB.nombre]: equipoB.promedio_goles_contra,
    },
  ];

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#245038" />
          <XAxis dataKey="metrica" stroke="#93c0a6" fontSize={12} />
          <YAxis stroke="#93c0a6" fontSize={12} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend />
          <Bar dataKey={equipoA.nombre} fill={COLORS.primary} radius={[4, 4, 0, 0]} />
          <Bar dataKey={equipoB.nombre} fill={COLORS.secondary} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

interface H2HChartProps {
  victoriasLocal: number;
  empates: number;
  victoriasVisitante: number;
  nombreLocal: string;
  nombreVisitante: string;
  height?: number;
}

export function H2HChart({
  victoriasLocal,
  empates,
  victoriasVisitante,
  nombreLocal,
  nombreVisitante,
  height = 240,
}: H2HChartProps) {
  const data = [
    { name: nombreLocal, value: victoriasLocal, fill: COLORS.primary },
    { name: "Empates", value: empates, fill: COLORS.draw },
    { name: nombreVisitante, value: victoriasVisitante, fill: COLORS.secondary },
  ].filter((d) => d.value > 0);

  if (data.length === 0) return null;

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            outerRadius={80}
            label={({ name, value }) => `${name}: ${value}`}
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.fill} />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

interface UsageStatsChartProps {
  items: { label: string; value: number }[];
  height?: number;
}

export function UsageStatsChart({ items, height = 260 }: UsageStatsChartProps) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <BarChart data={items} margin={{ top: 8, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#245038" />
          <XAxis dataKey="label" stroke="#93c0a6" fontSize={12} />
          <YAxis stroke="#93c0a6" fontSize={12} allowDecimals={false} />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="value" name="Total" fill={COLORS.primary} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

interface BalanceHistoryChartProps {
  data: { date: string; saldo: number }[];
  height?: number;
}

export function BalanceHistoryChart({ data, height = 240 }: BalanceHistoryChartProps) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 20, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#245038" />
          <XAxis dataKey="date" stroke="#93c0a6" fontSize={11} />
          <YAxis stroke="#93c0a6" fontSize={11} unit="$" />
          <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`$${v.toFixed(2)}`, "Saldo"]} />
          <Line
            type="monotone"
            dataKey="saldo"
            name="Saldo"
            stroke={COLORS.primary}
            strokeWidth={2.5}
            dot={{ r: 4 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

interface MonthlyNetProfitChartProps {
  data: { month: string; ganancia: number }[];
  height?: number;
}

export function MonthlyNetProfitChart({ data, height = 240 }: MonthlyNetProfitChartProps) {
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 20, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#245038" />
          <XAxis dataKey="month" stroke="#93c0a6" fontSize={11} />
          <YAxis stroke="#93c0a6" fontSize={11} unit="$" />
          <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`$${v.toFixed(2)}`, "Ganancia Neta"]} />
          <Bar dataKey="ganancia" name="Ganancia Neta" fill={COLORS.secondary} radius={[6, 6, 0, 0]}>
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.ganancia >= 0 ? COLORS.win : COLORS.loss} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
