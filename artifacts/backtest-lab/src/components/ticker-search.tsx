import { useState, useRef, useEffect } from "react";
import { Search, X, Plus } from "lucide-react";
import { useSearchTickers, getSearchTickersQueryKey, useGetPopularTickers, getGetPopularTickersQueryKey } from "@workspace/api-client-react";
import { useDebounce } from "@/hooks/use-debounce";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

interface TickerSearchProps {
  selectedTickers: string[];
  onAddTicker: (ticker: string) => void;
  onRemoveTicker: (ticker: string) => void;
  maxTickers?: number;
}

const TICKER_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
];

export function getTickerColor(index: number) {
  return TICKER_COLORS[index % TICKER_COLORS.length];
}

export function TickerSearch({ selectedTickers, onAddTicker, onRemoveTicker, maxTickers = 6 }: TickerSearchProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 300);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: searchData, isLoading: isSearching } = useSearchTickers(
    { q: debouncedQuery },
    {
      query: {
        enabled: debouncedQuery.length > 0,
        queryKey: getSearchTickersQueryKey({ q: debouncedQuery }),
      },
    }
  );

  const { data: popularData, isLoading: isPopularLoading } = useGetPopularTickers({
    query: {
      queryKey: getGetPopularTickersQueryKey(),
    },
  });

  const canAdd = selectedTickers.length < maxTickers;

  const handleSelect = (symbol: string) => {
    if (canAdd && !selectedTickers.includes(symbol)) {
      onAddTicker(symbol);
    }
    setQuery("");
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && query.trim()) {
      e.preventDefault();
      const symbol = query.trim().toUpperCase();
      handleSelect(symbol);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 mb-2">
        {selectedTickers.map((symbol, i) => (
          <Badge
            key={symbol}
            variant="secondary"
            className="px-3 py-1.5 text-sm font-medium border relative overflow-hidden group"
            style={{ borderColor: getTickerColor(i) }}
          >
            <div 
              className="absolute left-0 top-0 bottom-0 w-1 opacity-50" 
              style={{ backgroundColor: getTickerColor(i) }}
            />
            <span className="ml-1">{symbol}</span>
            <button
              type="button"
              className="ml-2 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted p-0.5"
              onClick={() => onRemoveTicker(symbol)}
            >
              <X className="h-3 w-3" />
              <span className="sr-only">Remove {symbol}</span>
            </button>
          </Badge>
        ))}
        {selectedTickers.length === 0 && (
          <span className="text-sm text-muted-foreground py-1.5">No tickers added yet.</span>
        )}
      </div>

      <Popover open={open && canAdd} onOpenChange={(val) => canAdd && setOpen(val)}>
        <PopoverTrigger asChild>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              ref={inputRef}
              placeholder={canAdd ? "Search stocks, ETFs (e.g. AAPL, SPY)..." : `Max ${maxTickers} tickers reached`}
              className="pl-9 bg-background/50"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
              }}
              onFocus={() => canAdd && setOpen(true)}
              onKeyDown={handleKeyDown}
              disabled={!canAdd}
            />
          </div>
        </PopoverTrigger>
        <PopoverContent
          className="w-[--radix-popover-trigger-width] p-0"
          align="start"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <ScrollArea className="h-72">
            {debouncedQuery.length > 0 ? (
              <div className="p-2">
                {isSearching ? (
                  <div className="space-y-2 p-2">
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-8 w-full" />
                  </div>
                ) : searchData?.results && searchData.results.length > 0 ? (
                  <div className="space-y-1">
                    <div className="text-xs font-medium text-muted-foreground px-2 py-1.5">Search Results</div>
                    {searchData.results.map((ticker) => {
                      const isSelected = selectedTickers.includes(ticker.symbol);
                      return (
                        <button
                          key={ticker.symbol}
                          className={cn(
                            "w-full flex items-center justify-between px-2 py-2 text-sm rounded-sm hover:bg-muted text-left",
                            isSelected && "opacity-50 cursor-not-allowed"
                          )}
                          onClick={() => handleSelect(ticker.symbol)}
                          disabled={isSelected}
                        >
                          <div className="flex flex-col">
                            <span className="font-bold">{ticker.symbol}</span>
                            <span className="text-xs text-muted-foreground truncate max-w-[200px]">{ticker.name}</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Badge variant="outline" className="text-[10px] uppercase">{ticker.type}</Badge>
                            {!isSelected && <Plus className="h-4 w-4 text-muted-foreground" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-6 text-center text-sm text-muted-foreground">
                    No tickers found for "{debouncedQuery}".<br />
                    <span className="text-xs mt-1 block">Press Enter to add anyway.</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-2">
                {isPopularLoading ? (
                  <div className="space-y-4 p-2">
                    <div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-8 w-full" /></div>
                    <div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-8 w-full" /></div>
                  </div>
                ) : popularData?.groups ? (
                  <div className="space-y-4">
                    {popularData.groups.map((group) => (
                      <div key={group.category} className="space-y-1">
                        <div className="text-xs font-medium text-muted-foreground px-2 py-1 uppercase tracking-wider">{group.category}</div>
                        {group.items.map((ticker) => {
                          const isSelected = selectedTickers.includes(ticker.symbol);
                          return (
                            <button
                              key={ticker.symbol}
                              className={cn(
                                "w-full flex items-center justify-between px-2 py-1.5 text-sm rounded-sm hover:bg-muted text-left",
                                isSelected && "opacity-50 cursor-not-allowed"
                              )}
                              onClick={() => handleSelect(ticker.symbol)}
                              disabled={isSelected}
                            >
                              <div className="flex items-center space-x-2">
                                <span className="font-bold w-12">{ticker.symbol}</span>
                                <span className="text-xs text-muted-foreground truncate">{ticker.name}</span>
                              </div>
                              {!isSelected && <Plus className="h-3 w-3 text-muted-foreground" />}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            )}
          </ScrollArea>
        </PopoverContent>
      </Popover>
    </div>
  );
}
