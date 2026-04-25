import { yahoo } from "./yahoo";

export type Frequency = "daily" | "weekly" | "monthly";

interface ChartQuote {
  date: Date;
  open?: number | null;
  high?: number | null;
  low?: number | null;
  close?: number | null;
  adjclose?: number | null;
  volume?: number | null;
}

interface ChartMeta {
  currency?: string;
  longName?: string;
  shortName?: string;
  symbol?: string;
}

interface ChartResult {
  meta?: ChartMeta;
  quotes: ChartQuote[];
}

export interface PricePoint {
  date: string;
  price: number;
}

export interface PriceSeries {
  symbol: string;
  name: string;
  currency: string;
  points: PricePoint[];
}

export interface EquityPoint {
  date: string;
  value: number;
  price: number;
  drawdown: number;
}

export interface MonthlyReturn {
  period: string;
  return: number;
}

export interface YearlyReturn {
  year: number;
  return: number;
}

export interface BacktestStats {
  startDate: string;
  endDate: string;
  startPrice: number;
  endPrice: number;
  startValue: number;
  endValue: number;
  totalReturn: number;
  cagr: number;
  volatility: number;
  sharpeRatio: number;
  maxDrawdown: number;
  bestDay: number;
  worstDay: number;
  positiveDaysPct: number;
}

export interface TickerBacktestResult {
  symbol: string;
  name: string;
  currency: string;
  series: EquityPoint[];
  monthlyReturns: MonthlyReturn[];
  yearlyReturns: YearlyReturn[];
  stats: BacktestStats;
}

export interface CorrelationCell {
  a: string;
  b: string;
  value: number;
}

const TRADING_DAYS_PER_YEAR = 252;

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export async function fetchPriceSeries(
  symbol: string,
  startDate: string,
  endDate: string,
): Promise<PriceSeries> {
  const period1 = new Date(startDate + "T00:00:00Z");
  // yahoo's period2 is exclusive at second precision, add 1 day to include endDate
  const period2 = new Date(
    new Date(endDate + "T00:00:00Z").getTime() + 24 * 60 * 60 * 1000,
  );

  const chart = (await yahoo.chart(symbol, {
    period1,
    period2,
    interval: "1d",
    return: "array",
  })) as ChartResult;

  const quotes = (chart?.quotes ?? []).filter(
    (q) => q.date && (q.adjclose != null || q.close != null),
  );

  if (quotes.length === 0) {
    throw new Error(`No price data returned for ${symbol}`);
  }

  const points: PricePoint[] = quotes.map((q) => ({
    date: toIsoDate(new Date(q.date)),
    price: Number(q.adjclose ?? q.close),
  }));

  const meta = chart.meta;

  return {
    symbol,
    name: meta?.longName ?? meta?.shortName ?? symbol,
    currency: meta?.currency ?? "USD",
    points,
  };
}

function intersectDates(seriesList: PriceSeries[]): string[] {
  if (seriesList.length === 0) return [];
  const sets = seriesList.map((s) => new Set(s.points.map((p) => p.date)));
  const first = seriesList[0]!;
  const common: string[] = [];
  for (const p of first.points) {
    if (sets.every((set) => set.has(p.date))) {
      common.push(p.date);
    }
  }
  return common;
}

function sampleDates(dates: string[], frequency: Frequency): string[] {
  if (frequency === "daily" || dates.length === 0) return dates;

  const sampled: string[] = [];
  let lastKey = "";
  for (const d of dates) {
    let key: string;
    if (frequency === "monthly") {
      key = d.slice(0, 7);
    } else {
      // weekly: ISO week year+week
      const dt = new Date(d + "T00:00:00Z");
      const onejan = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
      const week = Math.ceil(
        ((dt.getTime() - onejan.getTime()) / 86400000 + onejan.getUTCDay() + 1) /
          7,
      );
      key = `${dt.getUTCFullYear()}-W${week}`;
    }
    if (key !== lastKey) {
      // Push the LAST date of the previous bucket; this version pushes the first
      // entry of each bucket. To keep equity values reflecting end-of-bucket
      // value, we'll instead replace as we go and flush at end.
      sampled.push(d);
      lastKey = key;
    } else {
      sampled[sampled.length - 1] = d;
    }
  }
  // Always include the very last available date
  if (
    sampled.length > 0 &&
    sampled[sampled.length - 1] !== dates[dates.length - 1]
  ) {
    sampled.push(dates[dates.length - 1]!);
  }
  return sampled;
}

function computeStats(
  symbol: string,
  series: EquityPoint[],
  initialAmount: number,
  startPrice: number,
  endPrice: number,
): BacktestStats {
  if (series.length < 2) {
    throw new Error(
      `Not enough overlapping data points for ${symbol} in the chosen range`,
    );
  }

  const startDate = series[0]!.date;
  const endDate = series[series.length - 1]!.date;
  const startValue = initialAmount;
  const endValue = series[series.length - 1]!.value;

  const totalReturn = endValue / startValue - 1;

  const startMs = new Date(startDate + "T00:00:00Z").getTime();
  const endMs = new Date(endDate + "T00:00:00Z").getTime();
  const years = Math.max((endMs - startMs) / (365.25 * 86400000), 1 / 365);
  const cagr = Math.pow(endValue / startValue, 1 / years) - 1;

  // Daily returns based on the equity series
  const dailyReturns: number[] = [];
  for (let i = 1; i < series.length; i++) {
    const prev = series[i - 1]!.value;
    const cur = series[i]!.value;
    if (prev > 0) {
      dailyReturns.push(cur / prev - 1);
    }
  }

  const meanDaily =
    dailyReturns.reduce((acc, r) => acc + r, 0) / dailyReturns.length;
  const variance =
    dailyReturns.reduce((acc, r) => acc + (r - meanDaily) ** 2, 0) /
    Math.max(dailyReturns.length - 1, 1);
  const stdDaily = Math.sqrt(variance);
  const volatility = stdDaily * Math.sqrt(TRADING_DAYS_PER_YEAR);
  const sharpeRatio =
    stdDaily > 0
      ? (meanDaily / stdDaily) * Math.sqrt(TRADING_DAYS_PER_YEAR)
      : 0;

  let maxDrawdown = 0;
  for (const point of series) {
    if (point.drawdown < maxDrawdown) maxDrawdown = point.drawdown;
  }

  const bestDay = dailyReturns.length ? Math.max(...dailyReturns) : 0;
  const worstDay = dailyReturns.length ? Math.min(...dailyReturns) : 0;
  const positiveDaysPct = dailyReturns.length
    ? dailyReturns.filter((r) => r > 0).length / dailyReturns.length
    : 0;

  return {
    startDate,
    endDate,
    startPrice,
    endPrice,
    startValue,
    endValue,
    totalReturn,
    cagr,
    volatility,
    sharpeRatio,
    maxDrawdown,
    bestDay,
    worstDay,
    positiveDaysPct,
  };
}

function computeMonthlyReturns(series: EquityPoint[]): MonthlyReturn[] {
  if (series.length === 0) return [];
  const buckets = new Map<string, { first: number; last: number }>();
  for (const p of series) {
    const period = p.date.slice(0, 7);
    const existing = buckets.get(period);
    if (!existing) {
      buckets.set(period, { first: p.value, last: p.value });
    } else {
      existing.last = p.value;
    }
  }

  const periods = Array.from(buckets.keys()).sort();
  const out: MonthlyReturn[] = [];

  // For monthly returns, use end-of-prior-month value as the base when possible
  let prevLast: number | null = null;
  for (const period of periods) {
    const bucket = buckets.get(period)!;
    const base = prevLast ?? bucket.first;
    if (base > 0) {
      out.push({ period, return: bucket.last / base - 1 });
    }
    prevLast = bucket.last;
  }

  return out;
}

function computeYearlyReturns(series: EquityPoint[]): YearlyReturn[] {
  if (series.length === 0) return [];
  const buckets = new Map<number, { first: number; last: number }>();
  for (const p of series) {
    const year = Number(p.date.slice(0, 4));
    const existing = buckets.get(year);
    if (!existing) {
      buckets.set(year, { first: p.value, last: p.value });
    } else {
      existing.last = p.value;
    }
  }
  const years = Array.from(buckets.keys()).sort((a, b) => a - b);
  const out: YearlyReturn[] = [];
  let prevLast: number | null = null;
  for (const y of years) {
    const bucket = buckets.get(y)!;
    const base = prevLast ?? bucket.first;
    if (base > 0) {
      out.push({ year: y, return: bucket.last / base - 1 });
    }
    prevLast = bucket.last;
  }
  return out;
}

export interface RunBacktestArgs {
  tickers: string[];
  startDate: string;
  endDate: string;
  initialAmount: number;
  frequency?: Frequency;
}

export interface BacktestRun {
  results: TickerBacktestResult[];
  correlations: CorrelationCell[];
  bestPerformer: string;
  worstPerformer: string;
  commonStartDate: string;
  commonEndDate: string;
}

export async function runBacktest(args: RunBacktestArgs): Promise<BacktestRun> {
  const { tickers, startDate, endDate, initialAmount } = args;
  const frequency: Frequency = args.frequency ?? "daily";

  if (tickers.length === 0) {
    throw new Error("At least one ticker is required");
  }
  if (new Date(startDate) >= new Date(endDate)) {
    throw new Error("startDate must be before endDate");
  }

  const uniqueTickers = Array.from(
    new Set(tickers.map((t) => t.trim().toUpperCase())),
  );

  // Fetch all price series in parallel
  const seriesList = await Promise.all(
    uniqueTickers.map((t) => fetchPriceSeries(t, startDate, endDate)),
  );

  const commonDates = intersectDates(seriesList);
  if (commonDates.length < 2) {
    throw new Error(
      "No overlapping trading days for the chosen tickers in the chosen date range",
    );
  }

  const sampledDates = sampleDates(commonDates, frequency);

  // Build equity series for each ticker on the sampled dates
  const results: TickerBacktestResult[] = seriesList.map((s) => {
    const priceByDate = new Map(s.points.map((p) => [p.date, p.price]));
    const startPrice = priceByDate.get(commonDates[0]!)!;
    let peak = initialAmount;
    const series: EquityPoint[] = [];
    for (const date of sampledDates) {
      const price = priceByDate.get(date);
      if (price == null) continue;
      const value = (price / startPrice) * initialAmount;
      if (value > peak) peak = value;
      const drawdown = peak > 0 ? value / peak - 1 : 0;
      series.push({ date, value, price, drawdown });
    }

    const stats = computeStats(
      s.symbol,
      series,
      initialAmount,
      startPrice,
      series[series.length - 1]!.price,
    );
    const monthlyReturns = computeMonthlyReturns(series);
    const yearlyReturns = computeYearlyReturns(series);

    return {
      symbol: s.symbol,
      name: s.name,
      currency: s.currency,
      series,
      monthlyReturns,
      yearlyReturns,
      stats,
    };
  });

  // Correlations on aligned daily returns (use common dates, daily, not sampled)
  const dailyReturnsBySymbol = new Map<string, number[]>();
  for (const s of seriesList) {
    const priceByDate = new Map(s.points.map((p) => [p.date, p.price]));
    const returns: number[] = [];
    for (let i = 1; i < commonDates.length; i++) {
      const prev = priceByDate.get(commonDates[i - 1]!);
      const cur = priceByDate.get(commonDates[i]!);
      if (prev != null && cur != null && prev > 0) {
        returns.push(cur / prev - 1);
      }
    }
    dailyReturnsBySymbol.set(s.symbol, returns);
  }

  const correlations: CorrelationCell[] = [];
  for (let i = 0; i < seriesList.length; i++) {
    for (let j = 0; j < seriesList.length; j++) {
      const a = seriesList[i]!.symbol;
      const b = seriesList[j]!.symbol;
      const ra = dailyReturnsBySymbol.get(a)!;
      const rb = dailyReturnsBySymbol.get(b)!;
      const value = pearson(ra, rb);
      correlations.push({ a, b, value });
    }
  }

  // Best/worst performer by total return
  let best = results[0]!;
  let worst = results[0]!;
  for (const r of results) {
    if (r.stats.totalReturn > best.stats.totalReturn) best = r;
    if (r.stats.totalReturn < worst.stats.totalReturn) worst = r;
  }

  return {
    results,
    correlations,
    bestPerformer: best.symbol,
    worstPerformer: worst.symbol,
    commonStartDate: commonDates[0]!,
    commonEndDate: commonDates[commonDates.length - 1]!,
  };
}

export type Rebalance = "none" | "monthly" | "quarterly" | "yearly";

export interface PortfolioAllocation {
  symbol: string;
  weight: number;
}

export interface PortfolioInput {
  id: string;
  name: string;
  allocations: PortfolioAllocation[];
}

export interface PortfolioBacktestResult {
  id: string;
  name: string;
  currency: string;
  allocations: PortfolioAllocation[];
  series: EquityPoint[];
  monthlyReturns: MonthlyReturn[];
  yearlyReturns: YearlyReturn[];
  stats: BacktestStats;
}

export interface RunPortfolioBacktestArgs {
  portfolios: PortfolioInput[];
  startDate: string;
  endDate: string;
  initialAmount: number;
  frequency?: Frequency;
  rebalance?: Rebalance;
}

export interface PortfolioBacktestRun {
  results: PortfolioBacktestResult[];
  correlations: CorrelationCell[];
  bestPerformer: string;
  worstPerformer: string;
  commonStartDate: string;
  commonEndDate: string;
}

function rebalanceKey(date: string, mode: Rebalance): string {
  switch (mode) {
    case "monthly":
      return date.slice(0, 7);
    case "quarterly": {
      const month = Number(date.slice(5, 7));
      return `${date.slice(0, 4)}-Q${Math.ceil(month / 3)}`;
    }
    case "yearly":
      return date.slice(0, 4);
    default:
      return "";
  }
}

export async function runPortfolioBacktest(
  args: RunPortfolioBacktestArgs,
): Promise<PortfolioBacktestRun> {
  const { portfolios, startDate, endDate, initialAmount } = args;
  const frequency: Frequency = args.frequency ?? "daily";
  const rebalance: Rebalance = args.rebalance ?? "none";

  if (portfolios.length === 0) {
    throw new Error("At least one portfolio is required");
  }
  if (new Date(startDate) >= new Date(endDate)) {
    throw new Error("startDate must be before endDate");
  }

  const normalized: PortfolioInput[] = portfolios.map((p) => {
    if (!p.allocations || p.allocations.length === 0) {
      throw new Error(`Portfolio "${p.name}" has no allocations`);
    }
    const totalWeight = p.allocations.reduce((acc, a) => acc + a.weight, 0);
    if (totalWeight <= 0) {
      throw new Error(`Portfolio "${p.name}" has total weight <= 0`);
    }
    return {
      ...p,
      allocations: p.allocations.map((a) => ({
        symbol: a.symbol.trim().toUpperCase(),
        weight: a.weight / totalWeight,
      })),
    };
  });

  const uniqueTickers = Array.from(
    new Set(normalized.flatMap((p) => p.allocations.map((a) => a.symbol))),
  );
  if (uniqueTickers.length === 0) {
    throw new Error("No tickers found across portfolios");
  }

  const seriesList = await Promise.all(
    uniqueTickers.map((t) => fetchPriceSeries(t, startDate, endDate)),
  );
  const seriesBySymbol = new Map<string, PriceSeries>();
  for (const s of seriesList) seriesBySymbol.set(s.symbol, s);

  const commonDates = intersectDates(seriesList);
  if (commonDates.length < 2) {
    throw new Error(
      "No overlapping trading days for the chosen portfolios in the chosen date range",
    );
  }

  const sampledDates = sampleDates(commonDates, frequency);

  const priceLookups = new Map<string, Map<string, number>>();
  for (const s of seriesList) {
    priceLookups.set(s.symbol, new Map(s.points.map((p) => [p.date, p.price])));
  }

  const dailyReturnsByPortfolio = new Map<string, number[]>();

  const results: PortfolioBacktestResult[] = normalized.map((portfolio) => {
    const symbols = portfolio.allocations.map((a) => a.symbol);
    const weights = portfolio.allocations.map((a) => a.weight);

    const startPrices = symbols.map(
      (sym) => priceLookups.get(sym)!.get(commonDates[0]!)!,
    );

    let shares = symbols.map(
      (_sym, i) => (initialAmount * weights[i]!) / startPrices[i]!,
    );

    let lastRebalanceKey =
      rebalance === "none" ? "" : rebalanceKey(commonDates[0]!, rebalance);

    const valueByDate = new Map<string, number>();
    for (const date of commonDates) {
      if (rebalance !== "none") {
        const key = rebalanceKey(date, rebalance);
        if (key !== lastRebalanceKey) {
          const currentValue = symbols.reduce(
            (acc, sym, i) =>
              acc + shares[i]! * priceLookups.get(sym)!.get(date)!,
            0,
          );
          shares = symbols.map(
            (sym, i) =>
              (currentValue * weights[i]!) / priceLookups.get(sym)!.get(date)!,
          );
          lastRebalanceKey = key;
        }
      }

      const value = symbols.reduce(
        (acc, sym, i) => acc + shares[i]! * priceLookups.get(sym)!.get(date)!,
        0,
      );
      valueByDate.set(date, value);
    }

    const dailyReturns: number[] = [];
    for (let i = 1; i < commonDates.length; i++) {
      const prev = valueByDate.get(commonDates[i - 1]!)!;
      const cur = valueByDate.get(commonDates[i]!)!;
      if (prev > 0) dailyReturns.push(cur / prev - 1);
    }
    dailyReturnsByPortfolio.set(portfolio.id, dailyReturns);

    let peak = initialAmount;
    const series: EquityPoint[] = [];
    for (const date of sampledDates) {
      const value = valueByDate.get(date);
      if (value == null) continue;
      if (value > peak) peak = value;
      const drawdown = peak > 0 ? value / peak - 1 : 0;
      series.push({ date, value, price: value, drawdown });
    }

    const stats = computeStats(
      portfolio.id,
      series,
      initialAmount,
      initialAmount,
      series[series.length - 1]!.value,
    );
    const monthlyReturns = computeMonthlyReturns(series);
    const yearlyReturns = computeYearlyReturns(series);

    return {
      id: portfolio.id,
      name: portfolio.name,
      currency: seriesBySymbol.get(symbols[0]!)?.currency ?? "USD",
      allocations: portfolio.allocations,
      series,
      monthlyReturns,
      yearlyReturns,
      stats,
    };
  });

  const correlations: CorrelationCell[] = [];
  for (let i = 0; i < normalized.length; i++) {
    for (let j = 0; j < normalized.length; j++) {
      const a = normalized[i]!.id;
      const b = normalized[j]!.id;
      const ra = dailyReturnsByPortfolio.get(a)!;
      const rb = dailyReturnsByPortfolio.get(b)!;
      correlations.push({ a, b, value: pearson(ra, rb) });
    }
  }

  let best = results[0]!;
  let worst = results[0]!;
  for (const r of results) {
    if (r.stats.totalReturn > best.stats.totalReturn) best = r;
    if (r.stats.totalReturn < worst.stats.totalReturn) worst = r;
  }

  return {
    results,
    correlations,
    bestPerformer: best.id,
    worstPerformer: worst.id,
    commonStartDate: commonDates[0]!,
    commonEndDate: commonDates[commonDates.length - 1]!,
  };
}

function pearson(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  if (n === 0) return 0;
  let sumA = 0;
  let sumB = 0;
  for (let i = 0; i < n; i++) {
    sumA += a[i]!;
    sumB += b[i]!;
  }
  const meanA = sumA / n;
  const meanB = sumB / n;
  let num = 0;
  let denA = 0;
  let denB = 0;
  for (let i = 0; i < n; i++) {
    const da = a[i]! - meanA;
    const db = b[i]! - meanB;
    num += da * db;
    denA += da * da;
    denB += db * db;
  }
  const den = Math.sqrt(denA * denB);
  return den === 0 ? 0 : num / den;
}
