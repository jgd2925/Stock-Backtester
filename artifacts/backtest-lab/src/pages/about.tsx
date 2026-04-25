import { Layout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function About() {
  return (
    <Layout>
      <div className="container max-w-4xl py-12 px-4 md:px-8 space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">About Backtest Lab</h1>
          <p className="text-muted-foreground mt-2 text-lg">
            A productivity tool for historical performance analysis of stocks and ETFs.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Methodology</CardTitle>
              <CardDescription>How the numbers are calculated</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm leading-relaxed">
              <p>
                <strong>Data Source:</strong> Historical price data is sourced from Yahoo Finance via our backend API. Prices represent adjusted close values where available, which generally account for stock splits and dividends.
              </p>
              <p>
                <strong>Initial Amount:</strong> The backtest assumes a hypothetical initial investment (e.g., $10,000) made at the market close on the start date. No trading costs, taxes, or slippage are factored in.
              </p>
              <p>
                <strong>Normalization:</strong> All equity curves start at the defined initial amount for direct visual comparability, scaling historical prices proportionally.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Metrics Glossary</CardTitle>
              <CardDescription>Definitions of key statistics</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm leading-relaxed">
              <p>
                <strong>CAGR:</strong> Compound Annual Growth Rate. The annualized rate of return assuming steady growth from start to finish.
              </p>
              <p>
                <strong>Volatility:</strong> Annualized standard deviation of returns, indicating the degree of variation in trading prices.
              </p>
              <p>
                <strong>Sharpe Ratio:</strong> A measure of risk-adjusted return. Assumes a 0% risk-free rate for simplicity in this context.
              </p>
              <p>
                <strong>Max Drawdown:</strong> The largest peak-to-trough drop in portfolio value during the period, expressed as a percentage.
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Important Caveats</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <ul className="list-disc pl-5 space-y-2">
              <li>Past performance is not indicative of future results. This tool is for educational and analytical purposes only.</li>
              <li>Data availability depends on the upstream provider. Extremely old or delisted tickers may not return data.</li>
              <li>Calculations exclude non-trading days (weekends, market holidays).</li>
              <li>Always cross-reference with official broker data before making real investment decisions.</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
