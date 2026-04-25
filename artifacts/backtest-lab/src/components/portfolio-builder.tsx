import { useMemo } from "react";
import { Plus, Trash2, AlertTriangle } from "lucide-react";
import { TickerSearch, getTickerColor } from "./ticker-search";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export interface PortfolioAllocationDraft {
  symbol: string;
  weight: number;
}

export interface PortfolioDraft {
  id: string;
  name: string;
  allocations: PortfolioAllocationDraft[];
}

interface PortfolioBuilderProps {
  portfolios: PortfolioDraft[];
  onChange: (portfolios: PortfolioDraft[]) => void;
  maxPortfolios?: number;
  portfolioColorIndexOffset?: number;
}

const DEFAULT_NEW_NAME = (n: number) => `Portfolio ${n}`;

function makeId() {
  return `p_${Math.random().toString(36).slice(2, 10)}`;
}

function totalWeight(allocs: PortfolioAllocationDraft[]) {
  return allocs.reduce((acc, a) => acc + (Number.isFinite(a.weight) ? a.weight : 0), 0);
}

export function PortfolioBuilder({
  portfolios,
  onChange,
  maxPortfolios = 4,
}: PortfolioBuilderProps) {
  const update = (next: PortfolioDraft[]) => onChange(next);

  const addPortfolio = () => {
    if (portfolios.length >= maxPortfolios) return;
    const next: PortfolioDraft = {
      id: makeId(),
      name: DEFAULT_NEW_NAME(portfolios.length + 1),
      allocations: [],
    };
    update([...portfolios, next]);
  };

  const removePortfolio = (id: string) => {
    update(portfolios.filter((p) => p.id !== id));
  };

  const renamePortfolio = (id: string, name: string) => {
    update(portfolios.map((p) => (p.id === id ? { ...p, name } : p)));
  };

  const addAllocation = (id: string, symbol: string) => {
    update(
      portfolios.map((p) => {
        if (p.id !== id) return p;
        if (p.allocations.some((a) => a.symbol === symbol)) return p;
        const remaining = Math.max(0, 1 - totalWeight(p.allocations));
        const fallbackEqual = 1 / (p.allocations.length + 1);
        const weight = remaining > 0.0001 ? remaining : fallbackEqual;
        return {
          ...p,
          allocations: [...p.allocations, { symbol, weight }],
        };
      }),
    );
  };

  const removeAllocation = (id: string, symbol: string) => {
    update(
      portfolios.map((p) =>
        p.id === id
          ? { ...p, allocations: p.allocations.filter((a) => a.symbol !== symbol) }
          : p,
      ),
    );
  };

  const updateWeight = (id: string, symbol: string, weight: number) => {
    update(
      portfolios.map((p) =>
        p.id === id
          ? {
              ...p,
              allocations: p.allocations.map((a) =>
                a.symbol === symbol ? { ...a, weight } : a,
              ),
            }
          : p,
      ),
    );
  };

  const equalize = (id: string) => {
    update(
      portfolios.map((p) => {
        if (p.id !== id || p.allocations.length === 0) return p;
        const w = 1 / p.allocations.length;
        return {
          ...p,
          allocations: p.allocations.map((a) => ({ ...a, weight: w })),
        };
      }),
    );
  };

  const normalize = (id: string) => {
    update(
      portfolios.map((p) => {
        if (p.id !== id) return p;
        const total = totalWeight(p.allocations);
        if (total <= 0) return p;
        return {
          ...p,
          allocations: p.allocations.map((a) => ({
            ...a,
            weight: a.weight / total,
          })),
        };
      }),
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        {portfolios.map((portfolio, pIdx) => (
          <PortfolioCard
            key={portfolio.id}
            portfolio={portfolio}
            colorIndex={pIdx}
            onRename={(name) => renamePortfolio(portfolio.id, name)}
            onRemove={() => removePortfolio(portfolio.id)}
            onAddAllocation={(sym) => addAllocation(portfolio.id, sym)}
            onRemoveAllocation={(sym) => removeAllocation(portfolio.id, sym)}
            onUpdateWeight={(sym, w) => updateWeight(portfolio.id, sym, w)}
            onEqualize={() => equalize(portfolio.id)}
            onNormalize={() => normalize(portfolio.id)}
          />
        ))}
      </div>

      {portfolios.length < maxPortfolios && (
        <Button
          variant="outline"
          className="w-full h-12 border-dashed"
          onClick={addPortfolio}
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Portfolio ({portfolios.length}/{maxPortfolios})
        </Button>
      )}
    </div>
  );
}

interface PortfolioCardProps {
  portfolio: PortfolioDraft;
  colorIndex: number;
  onRename: (name: string) => void;
  onRemove: () => void;
  onAddAllocation: (symbol: string) => void;
  onRemoveAllocation: (symbol: string) => void;
  onUpdateWeight: (symbol: string, weight: number) => void;
  onEqualize: () => void;
  onNormalize: () => void;
}

function PortfolioCard({
  portfolio,
  colorIndex,
  onRename,
  onRemove,
  onAddAllocation,
  onRemoveAllocation,
  onUpdateWeight,
  onEqualize,
  onNormalize,
}: PortfolioCardProps) {
  const total = useMemo(() => totalWeight(portfolio.allocations), [portfolio.allocations]);
  const totalPct = total * 100;
  const isExact = Math.abs(totalPct - 100) < 0.5;
  const isEmpty = portfolio.allocations.length === 0;

  return (
    <Card className="overflow-hidden relative">
      <div
        className="absolute top-0 left-0 w-1 h-full"
        style={{ backgroundColor: getTickerColor(colorIndex) }}
      />
      <CardHeader className="pb-3 pt-4 pl-6">
        <div className="flex items-center justify-between gap-2">
          <Input
            value={portfolio.name}
            onChange={(e) => onRename(e.target.value)}
            className="font-semibold text-base h-9 border-0 px-1 focus-visible:ring-1 focus-visible:ring-ring bg-transparent shadow-none"
            placeholder="Portfolio name"
          />
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
            onClick={onRemove}
            aria-label="Remove portfolio"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pl-6 space-y-4">
        <div>
          <Label className="text-xs uppercase tracking-wide text-muted-foreground">
            Add ticker
          </Label>
          <div className="mt-2">
            <TickerSearch
              selectedTickers={portfolio.allocations.map((a) => a.symbol)}
              onAddTicker={onAddAllocation}
              onRemoveTicker={onRemoveAllocation}
              maxTickers={12}
            />
          </div>
        </div>

        {!isEmpty && (
          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wide text-muted-foreground">
              Weights
            </Label>
            <div className="space-y-2">
              {portfolio.allocations.map((alloc) => (
                <div key={alloc.symbol} className="flex items-center gap-2">
                  <Badge variant="outline" className="font-mono w-20 justify-center">
                    {alloc.symbol}
                  </Badge>
                  <div className="relative flex-1">
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      className="pr-8 h-8 text-right tabular-nums"
                      value={Number((alloc.weight * 100).toFixed(2))}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        onUpdateWeight(alloc.symbol, Number.isFinite(v) ? v / 100 : 0);
                      }}
                    />
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                      %
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    onClick={() => onRemoveAllocation(alloc.symbol)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">Total:</span>
                <span
                  className={cn(
                    "font-semibold tabular-nums",
                    isExact ? "text-emerald-500" : "text-amber-500",
                  )}
                >
                  {totalPct.toFixed(2)}%
                </span>
                {!isExact && (
                  <span title="Weights will be normalized to sum to 100% before backtesting">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                  </span>
                )}
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" size="sm" className="h-7 text-xs px-2" onClick={onEqualize}>
                  Equal
                </Button>
                <Button variant="ghost" size="sm" className="h-7 text-xs px-2" onClick={onNormalize}>
                  Normalize
                </Button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
