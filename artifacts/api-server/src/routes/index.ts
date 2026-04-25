import { Router, type IRouter } from "express";
import healthRouter from "./health";
import tickersRouter from "./tickers";
import backtestRouter from "./backtest";

const router: IRouter = Router();

router.use(healthRouter);
router.use(tickersRouter);
router.use(backtestRouter);

export default router;
