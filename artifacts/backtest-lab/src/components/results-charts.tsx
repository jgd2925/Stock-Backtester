import { useMemo } from "react";
import { format, parseISO } from "date-fns";
import { ko } from "date-fns/locale";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  AreaChart,
  Area,
  BarChart,
  Bar,
} from "recharts";
import { BacktestResponse, TickerBacktestResult } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getTickerColor } from "./ticker-search";
import { Badge } from "@/components/ui/badge";

interface ResultsChartsProps {
  data: BacktestResponse;
}

const formatPct = (val: number) => `${(val * 100).toFixed(2)}%`;
const formatCurrency = (val: number) =>
  new Intl.NumberFormat("ko-KR", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(val);
const formatDateShort = (val: string) =>
  format(parseISO(val), "yy년 MM월", { locale: ko });
const formatDateLong = (val: string) =>
  format(parseISO(val), "yyyy년 M월 d일", { locale: ko });

export function ResultsCharts({ data }: ResultsChartsProps) {
  const { results, bestPerformer, worstPerformer, correlations } = data;

  const equityData = useMemo(() => {
    if (!results.length) return [];
    
    // Group all data points by date
    const dateMap = new Map<string, any>();
    
    results.forEach((result, idx) => {
      result.series.forEach(point => {
        if (!dateMap.has(point.date)) {
          dateMap.set(point.date, { date: point.date });
        }
        const entry = dateMap.get(point.date);
        entry[`value_${idx}`] = point.value;
        entry[`drawdown_${idx}`] = point.drawdown * 100; // convert to percentage
      });
    });

    return Array.from(dateMap.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [results]);

  const yearlyReturnsData = useMemo(() => {
    if (!results.length) return [];
    
    const yearMap = new Map<number, any>();
    
    results.forEach((result, idx) => {
      result.yearlyReturns.forEach(yr => {
        if (!yearMap.has(yr.year)) {
          yearMap.set(yr.year, { year: yr.year });
        }
        const entry = yearMap.get(yr.year);
        entry[`return_${idx}`] = yr.return * 100;
      });
    });
    
    return Array.from(yearMap.values()).sort((a, b) => a.year - b.year);
  }, [results]);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {results.map((result, i) => {
          const isBest = result.symbol === bestPerformer;
          const isWorst = result.symbol === worstPerformer;
          
          return (
            <Card key={result.symbol} className="overflow-hidden relative">
              <div 
                className="absolute top-0 left-0 w-1 h-full" 
                style={{ backgroundColor: getTickerColor(i) }} 
              />
              <CardHeader className="pb-2 pt-4 pl-6">
                <CardTitle className="text-lg flex items-center justify-between">
                  <span>{result.symbol}</span>
                  {isBest && <Badge variant="default" className="bg-emerald-500 hover:bg-emerald-600">최고</Badge>}
                  {isWorst && <Badge variant="destructive">최저</Badge>}
                </CardTitle>
                <CardDescription className="truncate">{result.name}</CardDescription>
              </CardHeader>
              <CardContent className="pl-6">
                <div className="text-2xl font-bold tabular-nums">
                  {formatCurrency(result.stats.endValue)}
                </div>
                <div className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                  <span className={result.stats.totalReturn >= 0 ? "text-emerald-500" : "text-red-500"}>
                    {result.stats.totalReturn >= 0 ? "+" : ""}{formatPct(result.stats.totalReturn)}
                  </span>
                  <span>총수익률</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>자산 가치 추이</CardTitle>
          <CardDescription>동일 초기금액 기준으로 정규화한 평가금액의 변화</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[400px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={equityData} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={(val) => formatDateShort(val)}
                  minTickGap={50}
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                />
                <YAxis 
                  tickFormatter={(val) => `$${(val / 1000).toFixed(0)}k`}
                  domain={['auto', 'auto']}
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tick={{ fontVariant: 'tabular-nums' }}
                />
                <Tooltip 
                  labelFormatter={(val) => formatDateLong(val as string)}
                  formatter={(val: number, name: string) => {
                    const idx = parseInt(name.split('_')[1]);
                    return [formatCurrency(val), results[idx].symbol];
                  }}
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                />
                <Legend 
                  formatter={(value, entry: any) => {
                    const idx = parseInt(entry.dataKey.split('_')[1]);
                    return <span style={{ color: 'hsl(var(--foreground))' }}>{results[idx].symbol}</span>;
                  }}
                />
                {results.map((result, i) => (
                  <Line 
                    key={result.symbol}
                    type="monotone"
                    dataKey={`value_${i}`}
                    stroke={getTickerColor(i)}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>성과 통계</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>종목</TableHead>
                <TableHead className="text-right">최종 평가금액</TableHead>
                <TableHead className="text-right">총수익률</TableHead>
                <TableHead className="text-right">연평균 수익률</TableHead>
                <TableHead className="text-right">변동성</TableHead>
                <TableHead className="text-right">샤프 지수</TableHead>
                <TableHead className="text-right">최대 낙폭</TableHead>
                <TableHead className="text-right">최고 상승일</TableHead>
                <TableHead className="text-right">최대 하락일</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {results.map((result, i) => (
                <TableRow key={result.symbol}>
                  <TableCell className="font-medium flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: getTickerColor(i) }} />
                    {result.symbol}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatCurrency(result.stats.endValue)}</TableCell>
                  <TableCell className={`text-right tabular-nums ${result.stats.totalReturn >= 0 ? "text-emerald-500" : "text-red-500"}`}>
                    {formatPct(result.stats.totalReturn)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatPct(result.stats.cagr)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatPct(result.stats.volatility)}</TableCell>
                  <TableCell className="text-right tabular-nums">{result.stats.sharpeRatio.toFixed(2)}</TableCell>
                  <TableCell className="text-right tabular-nums text-red-500">{formatPct(result.stats.maxDrawdown)}</TableCell>
                  <TableCell className="text-right tabular-nums text-emerald-500">{formatPct(result.stats.bestDay)}</TableCell>
                  <TableCell className="text-right tabular-nums text-red-500">{formatPct(result.stats.worstDay)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-8 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>낙폭(Drawdown)</CardTitle>
            <CardDescription>최고점 대비 하락 비율</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={equityData} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(val) => formatDateShort(val)}
                    minTickGap={50}
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <YAxis 
                    tickFormatter={(val) => `${val}%`}
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tick={{ fontVariant: 'tabular-nums' }}
                  />
                  <Tooltip 
                    labelFormatter={(val) => formatDateLong(val as string)}
                    formatter={(val: number, name: string) => {
                      const idx = parseInt(name.split('_')[1]);
                      return [`${val.toFixed(2)}%`, results[idx].symbol];
                    }}
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                  />
                  {results.map((result, i) => (
                    <Area 
                      key={result.symbol}
                      type="step"
                      dataKey={`drawdown_${i}`}
                      stroke={getTickerColor(i)}
                      fill={getTickerColor(i)}
                      fillOpacity={0.1}
                      strokeWidth={1.5}
                    />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>연도별 수익률</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={yearlyReturnsData} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="year" 
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <YAxis 
                    tickFormatter={(val) => `${val}%`}
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tick={{ fontVariant: 'tabular-nums' }}
                  />
                  <Tooltip 
                    formatter={(val: number, name: string) => {
                      const idx = parseInt(name.split('_')[1]);
                      return [`${val.toFixed(2)}%`, results[idx].symbol];
                    }}
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                  />
                  <Legend 
                    formatter={(value, entry: any) => {
                      const idx = parseInt(entry.dataKey.split('_')[1]);
                      return <span style={{ color: 'hsl(var(--foreground))' }}>{results[idx].symbol}</span>;
                    }}
                  />
                  {results.map((result, i) => (
                    <Bar 
                      key={result.symbol}
                      dataKey={`return_${i}`}
                      fill={getTickerColor(i)}
                      radius={[2, 2, 0, 0]}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

    </div>
  );
}
