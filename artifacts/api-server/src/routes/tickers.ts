import { Router, type IRouter } from "express";
import {
  SearchTickersQueryParams,
  SearchTickersResponse,
  GetPopularTickersResponse,
} from "@workspace/api-zod";
import { yahoo } from "../lib/yahoo";

interface RawSearchQuote {
  symbol?: string;
  quoteType?: string;
  shortname?: string;
  longname?: string;
  exchange?: string;
}

const router: IRouter = Router();

router.get("/tickers/search", async (req, res) => {
  const parsed = SearchTickersQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query parameters" });
    return;
  }

  const { q } = parsed.data;

  try {
    const search = (await yahoo.search(q, {
      quotesCount: 12,
      newsCount: 0,
    })) as { quotes?: RawSearchQuote[] };

    const allowedTypes = new Set(["EQUITY", "ETF", "INDEX", "MUTUALFUND"]);
    const results = (search.quotes ?? [])
      .filter(
        (quote): quote is RawSearchQuote & { symbol: string; quoteType: string } =>
          typeof quote.symbol === "string" &&
          typeof quote.quoteType === "string" &&
          allowedTypes.has(quote.quoteType),
      )
      .map((quote) => ({
        symbol: quote.symbol,
        name: quote.longname ?? quote.shortname ?? quote.symbol,
        exchange: quote.exchange,
        type: quote.quoteType,
      }));

    const data = SearchTickersResponse.parse({ results });
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Ticker search failed");
    res.status(502).json({ error: "Ticker search failed" });
  }
});

router.get("/tickers/popular", (_req, res) => {
  const data = GetPopularTickersResponse.parse({
    groups: [
      {
        category: "Broad market ETFs",
        items: [
          { symbol: "SPY", name: "SPDR S&P 500 ETF Trust", type: "ETF" },
          { symbol: "VOO", name: "Vanguard S&P 500 ETF", type: "ETF" },
          { symbol: "VTI", name: "Vanguard Total Stock Market ETF", type: "ETF" },
          { symbol: "QQQ", name: "Invesco QQQ Trust", type: "ETF" },
          { symbol: "DIA", name: "SPDR Dow Jones Industrial Avg ETF", type: "ETF" },
          { symbol: "IWM", name: "iShares Russell 2000 ETF", type: "ETF" },
        ],
      },
      {
        category: "International & emerging",
        items: [
          { symbol: "VXUS", name: "Vanguard Total International Stock ETF", type: "ETF" },
          { symbol: "EFA", name: "iShares MSCI EAFE ETF", type: "ETF" },
          { symbol: "EEM", name: "iShares MSCI Emerging Markets ETF", type: "ETF" },
          { symbol: "VWO", name: "Vanguard FTSE Emerging Markets ETF", type: "ETF" },
        ],
      },
      {
        category: "Bonds & cash",
        items: [
          { symbol: "AGG", name: "iShares Core US Aggregate Bond ETF", type: "ETF" },
          { symbol: "BND", name: "Vanguard Total Bond Market ETF", type: "ETF" },
          { symbol: "TLT", name: "iShares 20+ Year Treasury Bond ETF", type: "ETF" },
          { symbol: "SHY", name: "iShares 1-3 Year Treasury Bond ETF", type: "ETF" },
        ],
      },
      {
        category: "Commodities & alternatives",
        items: [
          { symbol: "GLD", name: "SPDR Gold Shares", type: "ETF" },
          { symbol: "SLV", name: "iShares Silver Trust", type: "ETF" },
          { symbol: "USO", name: "United States Oil Fund", type: "ETF" },
          { symbol: "DBC", name: "Invesco DB Commodity Index Tracking", type: "ETF" },
        ],
      },
      {
        category: "Mega-cap tech",
        items: [
          { symbol: "AAPL", name: "Apple Inc.", type: "EQUITY" },
          { symbol: "MSFT", name: "Microsoft Corporation", type: "EQUITY" },
          { symbol: "GOOGL", name: "Alphabet Inc.", type: "EQUITY" },
          { symbol: "AMZN", name: "Amazon.com Inc.", type: "EQUITY" },
          { symbol: "META", name: "Meta Platforms Inc.", type: "EQUITY" },
          { symbol: "NVDA", name: "NVIDIA Corporation", type: "EQUITY" },
          { symbol: "TSLA", name: "Tesla Inc.", type: "EQUITY" },
        ],
      },
      {
        category: "Sectors",
        items: [
          { symbol: "XLK", name: "Technology Select Sector SPDR", type: "ETF" },
          { symbol: "XLF", name: "Financial Select Sector SPDR", type: "ETF" },
          { symbol: "XLE", name: "Energy Select Sector SPDR", type: "ETF" },
          { symbol: "XLV", name: "Health Care Select Sector SPDR", type: "ETF" },
          { symbol: "XLY", name: "Consumer Discretionary Select Sector SPDR", type: "ETF" },
          { symbol: "XLU", name: "Utilities Select Sector SPDR", type: "ETF" },
        ],
      },
      {
        category: "Crypto-linked",
        items: [
          { symbol: "BITO", name: "ProShares Bitcoin Strategy ETF", type: "ETF" },
          { symbol: "COIN", name: "Coinbase Global Inc.", type: "EQUITY" },
          { symbol: "MSTR", name: "MicroStrategy Incorporated", type: "EQUITY" },
        ],
      },
    ],
  });
  res.json(data);
});

export default router;
