import YahooFinance from "yahoo-finance2";

const YahooFinanceClass = YahooFinance as unknown as new () => {
  chart: (
    symbol: string,
    options: Record<string, unknown>,
  ) => Promise<unknown>;
  search: (
    query: string,
    options: Record<string, unknown>,
  ) => Promise<unknown>;
};

export const yahoo = new YahooFinanceClass();
