import { useState } from "react";
import { format, subYears, startOfYear } from "date-fns";
import { CalendarIcon, Play, AlertCircle, BarChart3 } from "lucide-react";
import { useRunBacktest } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { TickerSearch } from "@/components/ticker-search";
import { ResultsCharts } from "@/components/results-charts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function Home() {
  const [tickers, setTickers] = useState<string[]>([]);
  const [startDate, setStartDate] = useState<Date>(subYears(new Date(), 1));
  const [endDate, setEndDate] = useState<Date>(new Date());
  const [initialAmount, setInitialAmount] = useState("10000");
  const [frequency, setFrequency] = useState<"daily" | "weekly" | "monthly">("daily");

  const runBacktest = useRunBacktest();

  const handleRun = () => {
    if (tickers.length === 0) return;
    
    runBacktest.mutate({
      data: {
        tickers,
        startDate: format(startDate, "yyyy-MM-dd"),
        endDate: format(endDate, "yyyy-MM-dd"),
        initialAmount: Number(initialAmount) || 10000,
        frequency,
      }
    });
  };

  const handleSample = () => {
    const sampleTickers = ["SPY", "QQQ", "AAPL"];
    const start = subYears(new Date(), 5);
    const end = new Date();
    
    setTickers(sampleTickers);
    setStartDate(start);
    setEndDate(end);
    setInitialAmount("10000");
    setFrequency("daily");
    
    runBacktest.mutate({
      data: {
        tickers: sampleTickers,
        startDate: format(start, "yyyy-MM-dd"),
        endDate: format(end, "yyyy-MM-dd"),
        initialAmount: 10000,
        frequency: "daily",
      }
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

  return (
    <Layout>
      <div className="container max-w-7xl py-8 px-4 space-y-8">
        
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
                onAddTicker={(t) => setTickers(prev => [...prev, t])}
                onRemoveTicker={(t) => setTickers(prev => prev.filter(x => x !== t))}
                maxTickers={6}
              />
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-3">
                <Label>Time Period</Label>
                <div className="flex gap-2 mb-2">
                  {["1Y", "3Y", "5Y", "10Y", "YTD"].map(p => (
                    <Button key={p} variant="outline" size="sm" className="h-7 text-xs px-2" onClick={() => applyPreset(p)}>
                      {p}
                    </Button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant={"outline"}
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !startDate && "text-muted-foreground"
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
                        variant={"outline"}
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !endDate && "text-muted-foreground"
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
                <Label>Initial Amount (per asset)</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                  <Input 
                    type="number" 
                    className="pl-7" 
                    value={initialAmount} 
                    onChange={e => setInitialAmount(e.target.value)}
                    min={1}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <Label>Frequency</Label>
                <Select value={frequency} onValueChange={(val: any) => setFrequency(val)}>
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

              <div className="flex items-end">
                <Button 
                  className="w-full h-10 font-medium" 
                  onClick={handleRun} 
                  disabled={tickers.length === 0 || runBacktest.isPending}
                >
                  {runBacktest.isPending ? (
                    <span className="flex items-center gap-2"><span className="animate-spin h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full" /> Running...</span>
                  ) : (
                    <span className="flex items-center gap-2"><Play className="h-4 w-4" /> Run Backtest</span>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="pt-4">
          {runBacktest.isPending && (
            <div className="space-y-8">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-[120px] w-full" />)}
              </div>
              <Skeleton className="h-[450px] w-full" />
              <Skeleton className="h-[300px] w-full" />
            </div>
          )}

          {runBacktest.isError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>
                {runBacktest.error?.message || "Failed to run backtest. Please try again."}
              </AlertDescription>
            </Alert>
          )}

          {!runBacktest.isPending && !runBacktest.isError && !runBacktest.data && (
            <div className="flex flex-col items-center justify-center py-24 text-center border rounded-lg bg-card/50 border-dashed">
              <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mb-6">
                <BarChart3 className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Ready to analyze</h3>
              <p className="text-muted-foreground max-w-md mb-8">
                Add some tickers above and configure your dates to see historical performance, drawdowns, and risk metrics.
              </p>
              <Button onClick={handleSample} variant="outline" className="gap-2">
                <Play className="h-4 w-4" /> Try a Sample Comparison
              </Button>
            </div>
          )}

          {!runBacktest.isPending && runBacktest.data && (
            <ResultsCharts data={runBacktest.data} />
          )}
        </div>

      </div>
    </Layout>
  );
}
