import { useState } from "react";
import { format, subYears, startOfYear } from "date-fns";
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
    name: "60/40 Stocks/Bonds",
    allocations: [
      { symbol: "SPY", weight: 0.6 },
      { symbol: "AGG", weight: 0.4 },
    ],
  },
  {
    id: makeId(),
    name: "All Stocks",
    allocations: [{ symbol: "SPY", weight: 1.0 }],
  },
  {
    id: makeId(),
    name: "Three Fund",
    allocations: [
      { symbol: "VTI", weight: 0.6 },
      { symbol: "VXUS", weight: 0.2 },
      { symbol: "BND", weight: 0.2 },
    ],
  },
];

export default function Home() {
  const [mode, setMode] = useState<Mode>("tickers");

  // Tickers mode state
  const [tickers, setTickers] = useState<string[]>([]);

  // Portfolios mode state
  const [portfolios, setPortfolios] = useState<PortfolioDraft[]>([
    { id: makeId(), name: "Portfolio 1", allocations: [] },
  ]);
  const [rebalance, setRebalance] = useState<Rebalance>("yearly");

  // Shared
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
          name: p.name || "Untitled",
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
              <LayoutGrid className="h-4 w-4" /> Compare Tickers
            </TabsTrigger>
            <TabsTrigger value="portfolios" className="gap-2">
              <Layers className="h-4 w-4" /> Compare Portfolios
            </TabsTrigger>
          </TabsList>

          <TabsContent value="tickers" className="mt-6">
            <Card className="border-border/60 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle>Backtest Configuration</CardTitle>
                <CardDescription>Select up to 6 tickers and configure your backtest parameters.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-3">
                  <Label>Assets to Compare</Label>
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
                  amountLabel="Initial Amount (per asset)"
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
                        Running...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Play className="h-4 w-4" /> Run Backtest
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
                <CardTitle>Portfolio Configuration</CardTitle>
                <CardDescription>
                  Build up to 4 portfolios with weighted allocations. Each portfolio starts with the same initial amount.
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
                  amountLabel="Initial Amount (per portfolio)"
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
                        Running...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Play className="h-4 w-4" /> Run Portfolio Backtest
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
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>
                {errorMessage || "Failed to run backtest. Please try again."}
              </AlertDescription>
            </Alert>
          )}

          {!isPending && !isError && !hasResult && (
            <div className="flex flex-col items-center justify-center py-24 text-center border rounded-lg bg-card/50 border-dashed">
              <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mb-6">
                <BarChart3 className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Ready to analyze</h3>
              <p className="text-muted-foreground max-w-md mb-8">
                {mode === "tickers"
                  ? "Add some tickers above and configure your dates to see historical performance, drawdowns, and risk metrics."
                  : "Build a few portfolios with weighted allocations to compare their long-term performance, drawdowns, and risk."}
              </p>
              <Button onClick={handleSample} variant="outline" className="gap-2">
                <Play className="h-4 w-4" />
                {mode === "tickers" ? "Try a Sample Comparison" : "Load Sample Portfolios"}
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
        <Label>Time Period</Label>
        <div className="flex flex-wrap gap-2 mb-2">
          {["1Y", "3Y", "5Y", "10Y", "YTD"].map((p) => (
            <Button
              key={p}
              variant="outline"
              size="sm"
              className="h-7 text-xs px-2"
              onClick={() => applyPreset(p)}
            >
              {p}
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
                {startDate ? format(startDate, "MMM d, yyyy") : <span>Start</span>}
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
          <span className="text-muted-foreground">to</span>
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
                {endDate ? format(endDate, "MMM d, yyyy") : <span>End</span>}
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
        <Label>Sampling Frequency</Label>
        <Select value={frequency} onValueChange={(val) => setFrequency(val as Frequency)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="daily">Daily</SelectItem>
            <SelectItem value="weekly">Weekly</SelectItem>
            <SelectItem value="monthly">Monthly</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {showRebalance && (
        <div className="space-y-3">
          <Label>Rebalance</Label>
          <Select
            value={rebalance ?? "none"}
            onValueChange={(val) => setRebalance!(val as Rebalance)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None (Buy &amp; Hold)</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
              <SelectItem value="quarterly">Quarterly</SelectItem>
              <SelectItem value="yearly">Yearly</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}
