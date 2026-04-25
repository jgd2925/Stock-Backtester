import { PortfolioBacktestResponse, BacktestResponse } from "@workspace/api-client-react";
import { ResultsCharts } from "./results-charts";
import { getTickerColor } from "./ticker-search";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface PortfolioResultsProps {
  data: PortfolioBacktestResponse;
}

export function PortfolioResults({ data }: PortfolioResultsProps) {
  // Adapt portfolio result shape -> ticker-result shape so ResultsCharts can render it.
  // Each portfolio's `id` becomes the chart "symbol", and `name` stays as the display label.
  const adapted: BacktestResponse = {
    request: {
      tickers: data.results.map((r) => r.id),
      startDate: data.request.startDate,
      endDate: data.request.endDate,
      initialAmount: data.request.initialAmount,
      frequency: data.request.frequency,
    },
    results: data.results.map((r) => ({
      symbol: r.name,
      name: r.allocations
        .map((a) => `${a.symbol} ${(a.weight * 100).toFixed(0)}%`)
        .join(" · "),
      currency: r.currency,
      series: r.series,
      monthlyReturns: r.monthlyReturns,
      yearlyReturns: r.yearlyReturns,
      stats: r.stats,
    })),
    correlations: data.correlations.map((c) => {
      const aName = data.results.find((r) => r.id === c.a)?.name ?? c.a;
      const bName = data.results.find((r) => r.id === c.b)?.name ?? c.b;
      return { a: aName, b: bName, value: c.value };
    }),
    bestPerformer: data.results.find((r) => r.id === data.bestPerformer)?.name ?? data.bestPerformer,
    worstPerformer: data.results.find((r) => r.id === data.worstPerformer)?.name ?? data.worstPerformer,
    commonStartDate: data.commonStartDate,
    commonEndDate: data.commonEndDate,
  };

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle>Portfolio Composition</CardTitle>
          <CardDescription>
            Allocations used in this run. Weights are normalized to sum to 100%.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            {data.results.map((portfolio, pIdx) => (
              <div key={portfolio.id} className="space-y-3">
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: getTickerColor(pIdx) }}
                  />
                  <div className="font-semibold">{portfolio.name}</div>
                </div>
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
                  {portfolio.allocations.map((alloc, aIdx) => (
                    <div
                      key={alloc.symbol}
                      style={{
                        width: `${alloc.weight * 100}%`,
                        backgroundColor: getTickerColor(pIdx * 7 + aIdx + 1),
                      }}
                      title={`${alloc.symbol} ${(alloc.weight * 100).toFixed(1)}%`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {portfolio.allocations.map((alloc, aIdx) => (
                    <Badge
                      key={alloc.symbol}
                      variant="outline"
                      className="text-xs font-mono"
                    >
                      <span
                        className="mr-1.5 inline-block h-2 w-2 rounded-full"
                        style={{ backgroundColor: getTickerColor(pIdx * 7 + aIdx + 1) }}
                      />
                      {alloc.symbol}{" "}
                      <span className="ml-1 text-muted-foreground">
                        {(alloc.weight * 100).toFixed(1)}%
                      </span>
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <ResultsCharts data={adapted} />
    </div>
  );
}
