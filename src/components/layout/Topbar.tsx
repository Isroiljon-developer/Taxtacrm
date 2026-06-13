import { Building2, TrendingUp, TrendingDown, Wallet } from "lucide-react";
import { useCompanyStore } from "@/store/companyStore";
import { useSalesStore } from "@/store/salesStore";
import { formatCurrencyUSD } from "@/utils/formatters";
import { cn } from "@/lib/utils";

export function Topbar() {
  const { companies, activeCompanyId, getCompanyById } = useCompanyStore();
  const { getTotalProfit, sales } = useSalesStore();

  const activeCompany = activeCompanyId
    ? getCompanyById(+activeCompanyId)
    : null;

  // Calculate totals in USD
  const totalIncome = companies?.reduce(
    (sum, c) =>
      sum + c.payments?.reduce((ps, p) => ps + Number(p?.amountUSD), 0),
    0,
  );

  // const totalExpense = companies?.reduce((sum, c) =>
  //   sum + c.wagons?.reduce((ws, w) => ws + (w.totalKuba * w.pricePerKubaUSD), 0), 0
  // );

  const totalProfit = getTotalProfit();
  const balance = Number(totalIncome)

  return (
    <header className="h-16 bg-card border-b border-border flex items-center justify-between px-6">
      {/* Active Company */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
          <Building2 className="w-5 h-5 text-primary" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Aktiv kompaniya</p>
          <p className="font-medium text-sm">
            {activeCompany?.name || "Tanlanmagan"}
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-6">
        {/* Balance */}
        <div className="flex items-center gap-2">
          <Wallet
            className={cn(
              "w-5 h-5",
              balance >= 0 ? "text-success" : "text-destructive",
            )}
          />
          <div>
            <p className="text-xs text-muted-foreground">Balans</p>
            <p
              className={cn(
                "font-semibold text-sm",
                balance >= 0 ? "text-success" : "text-destructive",
              )}
            >
              {formatCurrencyUSD(balance)}
            </p>
          </div>
        </div>

        {/* Profit */}
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-success" />
          <div>
            <p className="text-xs text-muted-foreground">Foyda</p>
            <p className="font-semibold text-sm text-success">
              {formatCurrencyUSD(totalProfit > 0 ? totalProfit : 0)}
            </p>
          </div>
        </div>

        {/* Loss */}
        <div className="flex items-center gap-2">
          <TrendingDown className="w-5 h-5 text-destructive" />
          <div>
            <p className="text-xs text-muted-foreground">Zarar</p>
            <p className="font-semibold text-sm text-destructive">
              {formatCurrencyUSD(totalProfit < 0 ? Math.abs(totalProfit) : 0)}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
