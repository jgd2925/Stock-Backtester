import { Router, type IRouter } from "express";
import { RunBacktestBody, RunBacktestResponse } from "@workspace/api-zod";
import { runBacktest } from "../lib/backtest";

const router: IRouter = Router();

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

router.post("/backtest", async (req, res) => {
  const parsed = RunBacktestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: "Invalid backtest request",
      details: parsed.error.flatten(),
    });
    return;
  }

  const body = parsed.data;
  const startDate = toIsoDate(body.startDate);
  const endDate = toIsoDate(body.endDate);

  try {
    const run = await runBacktest({
      tickers: body.tickers,
      startDate,
      endDate,
      initialAmount: body.initialAmount,
      frequency: body.frequency,
    });

    const data = RunBacktestResponse.parse({
      request: {
        tickers: body.tickers,
        startDate,
        endDate,
        initialAmount: body.initialAmount,
        frequency: body.frequency,
      },
      results: run.results,
      correlations: run.correlations,
      bestPerformer: run.bestPerformer,
      worstPerformer: run.worstPerformer,
      commonStartDate: run.commonStartDate,
      commonEndDate: run.commonEndDate,
    });
    res.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Backtest failed";
    req.log.error({ err }, "Backtest failed");
    res.status(400).json({ error: message });
  }
});

export default router;
