import { useState } from "react";
import { format, subYears, startOfYear } from "date-fns";
import { ko } from "date-fns/locale";
import { CalendarIcon, Play, AlertCircle, BarChart3, LayoutGrid, Layers } from "lucide-react";
import { useRunBacktest, useRunPortfolioBacktest } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { TickerSearch } from "@/components/ticker-search";
import { ResultsCharts } from "@/components/results-charts";
import { PortfolioBuilder, PortfolioDraft } from "@/components/portfolio-builder";
import { PortfolioResults } from "@/components/portfolio-results";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type Mode = "tickers" | "portfolios";
type Frequency = "daily" | "weekly" | "monthly";
type Rebalance = "none" | "monthly" | "quarterly" | "yearly";

function makeId() {
  return `p_${Math.random().toString(36).slice(2, 10)}`;
}

const SAMPLE_PORTFOLIOS: PortfolioDraft[] = [
  {
    id: makeId(),
    name: "주식 60 / 채권 40",
    allocations: [
      { symbol: "SPY", weight: 0.6 },
      { symbol: "AGG", weight: 0.4 },
    ],
  },
  {
    id: makeId(),
    name: "100% 주식",
    allocations: [{ symbol: "SPY", weight: 1.0 }],
  },
  {
    id: makeId(),
    name: "쓰리 펀드",
    allocations: [
      { symbol: "VTI", weight: 0.6 },
      { symbol: "VXUS", weight: 0.2 },
      { symbol: "BND", weight: 0.2 },
    ],
  },
];

export default function Home() {
  const [mode, setMode] = useState<Mode>("tickers");

  // 종목 비교 모드
  const [tickers, setTickers] = useState<string[]>([]);

  // 포트폴리오 비교 모드
  const [portfolios, setPortfolios] = useState<PortfolioDraft[]>([
    { id: makeId(), name: "포트폴리오 1", allocations: [] },
  ]);
  const [rebalance, setRebalance] = useState<Rebalance>("yearly");

  // 공통 설정
  const [startDate, setStartDate] = useState<Date>(subYears(new Date(), 1));
  const [endDate, setEndDate] = useState<Date>(new Date());
  const [initialAmount, setInitialAmount] = useState("10000");
  const [frequency, setFrequency] = useState<Frequency>("daily");

  const runTickers = useRunBacktest();
  const runPortfolios = useRunPortfolioBacktest();

  const handleRunTickers = () => {
    if (tickers.length === 0) return;
    runTickers.mutate({
      data: {
        tickers,
        startDate: format(startDate, "yyyy-MM-dd"),
        endDate: format(endDate, "yyyy-MM-dd"),
        initialAmount: Number(initialAmount) || 10000,
        frequency,
      },
    });
  };

  const handleRunPortfolios = () => {
    const valid = portfolios.filter((p) => p.allocations.length > 0);
    if (valid.length === 0) return;
    runPortfolios.mutate({
      data: {
        portfolios: valid.map((p) => ({
          id: p.id,
          name: p.name || "이름 없음",
          allocations: p.allocations.map((a) => {
            const total = p.allocations.reduce((acc, x) => acc + (x.weight || 0), 0);
            return {
              symbol: a.symbol,
              weight: total > 0 ? a.weight / total : 0,
            };
          }),
        })),
        startDate: format(startDate, "yyyy-MM-dd"),
        endDate: format(endDate, "yyyy-MM-dd"),
        initialAmount: Number(initialAmount) || 10000,
        frequency,
        rebalance,
      },
    });
  };

  const handleSampleTickers = () => {
    const sampleTickers = ["SPY", "QQQ", "AAPL"];
    const start = subYears(new Date(), 5);
    const end = new Date();
    setTickers(sampleTickers);
    setStartDate(start);
    setEndDate(end);
    setInitialAmount("10000");
    setFrequency("daily");
    runTickers.mutate({
      data: {
        tickers: sampleTickers,
        startDate: format(start, "yyyy-MM-dd"),
        endDate: format(end, "yyyy-MM-dd"),
        initialAmount: 10000,
        frequency: "daily",
      },
    });
  };

  const handleSamplePortfolios = () => {
    const start = subYears(new Date(), 5);
    const end = new Date();
    const sample = SAMPLE_PORTFOLIOS.map((p) => ({ ...p, id: makeId() }));
    setPortfolios(sample);
    setStartDate(start);
    setEndDate(end);
    setInitialAmount("10000");
    setFrequency("monthly");
    setRebalance("yearly");
    runPortfolios.mutate({
      data: {
        portfolios: sample.map((p) => ({
          id: p.id,
          name: p.name,
          allocations: p.allocations,
        })),
        startDate: format(start, "yyyy-MM-dd"),
        endDate: format(end, "yyyy-MM-dd"),
        initialAmount: 10000,
        frequency: "monthly",
        rebalance: "yearly",
      },
    });
  };

  const applyPreset = (preset: string) => {
    const end = new Date();
    let start = new Date();
    switch (preset) {
      case "1Y": start = subYears(end, 1); break;
      case "3Y": start = subYears(end, 3); break;
      case "5Y": start = subYears(end, 5); break;
      case "10Y": start = subYears(end, 10); break;
      case "YTD": start = startOfYear(end); break;
      case "MAX": start = new Date("2000-01-01"); break;
    }
    setStartDate(start);
    setEndDate(end);
  };

  const isPending =
    mode === "tickers" ? runTickers.isPending : runPortfolios.isPending;
  const isError =
    mode === "tickers" ? runTickers.isError : runPortfolios.isError;
  const errorMessage =
    mode === "tickers"
      ? runTickers.error?.message
      : runPortfolios.error?.message;
  const hasResult =
    mode === "tickers" ? !!runTickers.data : !!runPortfolios.data;
  const canRun =
    mode === "tickers"
      ? tickers.length > 0
      : portfolios.some((p) => p.allocations.length > 0);
  const handleRun = mode === "tickers" ? handleRunTickers : handleRunPortfolios;
  const handleSample =
    mode === "tickers" ? handleSampleTickers : handleSamplePortfolios;

  return (
    <Layout>
      <div className="container max-w-7xl py-8 px-4 space-y-8">
        <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="tickers" className="gap-2">
              <LayoutGrid className="h-4 w-4" /> 종목 비교
            </TabsTrigger>
            <TabsTrigger value="portfolios" className="gap-2">
              <Layers className="h-4 w-4" /> 포트폴리오 비교
            </TabsTrigger>
          </TabsList>

          <TabsContent value="tickers" className="mt-6">
            <Card className="border-border/60 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle>백테스트 설정</CardTitle>
                <CardDescription>최대 6개의 종목을 선택해서 비교 조건을 설정하세요.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-3">
                  <Label>비교할 자산</Label>
                  <TickerSearch
                    selectedTickers={tickers}
                    onAddTicker={(t) => setTickers((prev) => [...prev, t])}
                    onRemoveTicker={(t) => setTickers((prev) => prev.filter((x) => x !== t))}
                    maxTickers={6}
                  />
                </div>
                <SharedControls
                  startDate={startDate}
                  endDate={endDate}
                  setStartDate={setStartDate}
                  setEndDate={setEndDate}
                  initialAmount={initialAmount}
                  setInitialAmount={setInitialAmount}
                  frequency={frequency}
                  setFrequency={setFrequency}
                  applyPreset={applyPreset}
                  amountLabel="초기 투자금 (자산별)"
                />
                <div className="flex justify-end">
                  <Button
                    className="h-10 font-medium px-6"
                    onClick={handleRun}
                    disabled={!canRun || isPending}
                  >
                    {isPending ? (
                      <span className="flex items-center gap-2">
                        <span className="animate-spin h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full" />
                        실행 중...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Play className="h-4 w-4" /> 백테스트 실행
                      </span>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="portfolios" className="mt-6">
            <Card className="border-border/60 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle>포트폴리오 설정</CardTitle>
                <CardDescription>
                  최대 4개의 포트폴리오를 비중과 함께 구성할 수 있습니다. 각 포트폴리오는 같은 초기 투자금으로 시작합니다.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <PortfolioBuilder
                  portfolios={portfolios}
                  onChange={setPortfolios}
                  maxPortfolios={4}
                />
                <SharedControls
                  startDate={startDate}
                  endDate={endDate}
                  setStartDate={setStartDate}
                  setEndDate={setEndDate}
                  initialAmount={initialAmount}
                  setInitialAmount={setInitialAmount}
                  frequency={frequency}
                  setFrequency={setFrequency}
                  applyPreset={applyPreset}
                  amountLabel="초기 투자금 (포트폴리오별)"
                  rebalance={rebalance}
                  setRebalance={setRebalance}
                />
                <div className="flex justify-end">
                  <Button
                    className="h-10 font-medium px-6"
                    onClick={handleRun}
                    disabled={!canRun || isPending}
                  >
                    {isPending ? (
                      <span className="flex items-center gap-2">
                        <span className="animate-spin h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full" />
                        실행 중...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Play className="h-4 w-4" /> 포트폴리오 백테스트 실행
                      </span>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="pt-4">
          {isPending && (
            <div className="space-y-8">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-[120px] w-full" />
                ))}
              </div>
              <Skeleton className="h-[450px] w-full" />
              <Skeleton className="h-[300px] w-full" />
            </div>
          )}

          {isError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>오류</AlertTitle>
              <AlertDescription>
                {errorMessage || "백테스트 실행에 실패했습니다. 다시 시도해 주세요."}
              </AlertDescription>
            </Alert>
          )}

          {!isPending && !isError && !hasResult && (
            <div className="flex flex-col items-center justify-center py-24 text-center border rounded-lg bg-card/50 border-dashed">
              <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mb-6">
                <BarChart3 className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">분석 준비 완료</h3>
              <p className="text-muted-foreground max-w-md mb-8">
                {mode === "tickers"
                  ? "위에 비교할 종목을 추가하고 기간을 설정하면 과거 성과·낙폭·리스크 지표를 확인할 수 있습니다."
                  : "비중을 설정한 포트폴리오를 몇 개 만들어서 장기 성과·낙폭·리스크를 비교해 보세요."}
              </p>
              <Button onClick={handleSample} variant="outline" className="gap-2">
                <Play className="h-4 w-4" />
                {mode === "tickers" ? "샘플 비교 불러오기" : "샘플 포트폴리오 불러오기"}
              </Button>
            </div>
          )}

          {mode === "tickers" && !runTickers.isPending && runTickers.data && (
            <ResultsCharts data={runTickers.data} />
          )}
          {mode === "portfolios" && !runPortfolios.isPending && runPortfolios.data && (
            <PortfolioResults data={runPortfolios.data} />
          )}
        </div>
      </div>
    </Layout>
  );
}

interface SharedControlsProps {
  startDate: Date;
  endDate: Date;
  setStartDate: (d: Date) => void;
  setEndDate: (d: Date) => void;
  initialAmount: string;
  setInitialAmount: (s: string) => void;
  frequency: Frequency;
  setFrequency: (f: Frequency) => void;
  applyPreset: (p: string) => void;
  amountLabel: string;
  rebalance?: Rebalance;
  setRebalance?: (r: Rebalance) => void;
}

function SharedControls({
  startDate,
  endDate,
  setStartDate,
  setEndDate,
  initialAmount,
  setInitialAmount,
  frequency,
  setFrequency,
  applyPreset,
  amountLabel,
  rebalance,
  setRebalance,
}: SharedControlsProps) {
  const showRebalance = !!setRebalance;
  return (
    <div
      className={cn(
        "grid gap-6 md:grid-cols-2",
        showRebalance ? "lg:grid-cols-4" : "lg:grid-cols-3",
      )}
    >
      <div className="space-y-3">
        <Label>기간</Label>
        <div className="flex flex-wrap gap-2 mb-2">
          {[
            { key: "1Y", label: "1년" },
            { key: "3Y", label: "3년" },
            { key: "5Y", label: "5년" },
            { key: "10Y", label: "10년" },
            { key: "YTD", label: "올해" },
          ].map((p) => (
            <Button
              key={p.key}
              variant="outline"
              size="sm"
              className="h-7 text-xs px-2"
              onClick={() => applyPreset(p.key)}
            >
              {p.label}
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !startDate && "text-muted-foreground",
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {startDate ? format(startDate, "yyyy.MM.dd", { locale: ko }) : <span>시작일</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={startDate}
                onSelect={(d) => d && setStartDate(d)}
                initialFocus
              />
            </PopoverContent>
          </Popover>
          <span className="text-muted-foreground">~</span>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !endDate && "text-muted-foreground",
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {endDate ? format(endDate, "yyyy.MM.dd", { locale: ko }) : <span>종료일</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={endDate}
                onSelect={(d) => d && setEndDate(d)}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <div className="space-y-3">
        <Label>{amountLabel}</Label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
          <Input
            type="number"
            className="pl-7"
            value={initialAmount}
            onChange={(e) => setInitialAmount(e.target.value)}
            min={1}
          />
        </div>
      </div>

      <div className="space-y-3">
        <Label>샘플링 주기</Label>
        <Select value={frequency} onValueChange={(val) => setFrequency(val as Frequency)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="daily">일별</SelectItem>
            <SelectItem value="weekly">주별</SelectItem>
            <SelectItem value="monthly">월별</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {showRebalance && (
        <div className="space-y-3">
          <Label>리밸런싱</Label>
          <Select
            value={rebalance ?? "none"}
            onValueChange={(val) => setRebalance!(val as Rebalance)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">없음 (매수 후 보유)</SelectItem>
              <SelectItem value="monthly">매월</SelectItem>
              <SelectItem value="quarterly">매분기</SelectItem>
              <SelectItem value="yearly">매년</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}
