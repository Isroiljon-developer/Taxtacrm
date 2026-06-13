import { useEffect } from "react";
import {
  Package,
  ArrowDownCircle,
  ArrowUpCircle,
  TrendingUp,
  Building2,
} from "lucide-react";
import { useCompanyStore } from "@/store/companyStore";
import { useSalesStore } from "@/store/salesStore";
import { formatCurrencyUSD, formatKuba } from "@/utils/formatters";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import { cn } from "@/lib/utils";

export default function DashboardPage() {
  const { companies, loadCompanies } = useCompanyStore();
  const { sales, loadSales, getTotalProfit, getDailyProfits } = useSalesStore();

  useEffect(() => {
    loadCompanies();
    loadSales();
  }, []);

  // Calculate stats
  const totalKuba = companies.reduce(
    (sum, c) => sum + c.wagons.reduce((ws, w) => ws + w.totalKuba, 0),
    0,
  );

  const soldKuba = companies.reduce(
    (sum, c) => sum + c.wagons.reduce((ws, w) => ws + w.soldKuba, 0),
    0,
  );
  const parseKuba = (value: string | number) => {
    if (typeof value === "number") return value;
    return parseFloat(value.replace(/[^0-9.-]/g, ""));
  };

  const remainingKuba = parseKuba(totalKuba) - parseKuba(soldKuba);

  const totalIncome = companies.reduce(
    (sum, c) =>
      sum + c.payments.reduce((ps, p) => ps + Number(p?.amountUSD), 0),
    0,
  );

  const totalExpense = companies.reduce(
    (sum, c) =>
      sum + c.wagons.reduce((ws, w) => ws + w.totalKuba * w.pricePerKubaUSD, 0),
    0,
  );

  const totalProfit = getTotalProfit();

  // Chart data
  const dailyProfits = getDailyProfits(7);

  const incomeVsExpense = [
    { name: "Kirim", value: totalIncome, fill: "hsl(142, 70%, 35%)" },
    { name: "Chiqim", value: totalExpense, fill: "hsl(0, 72%, 51%)" },
  ];

  const stats = [
    {
      label: "Jami taxta",
      value: formatKuba(remainingKuba),
      icon: Package,
      variant: "default" as const,
    },
    {
      label: "Jami kirim",
      value: formatCurrencyUSD(totalIncome),
      icon: ArrowDownCircle,
      variant: "success" as const,
    },
    {
      label: "Jami chiqim",
      value: formatCurrencyUSD(totalExpense),
      icon: ArrowUpCircle,
      variant: "danger" as const,
    },
    {
      label: "Sof foyda",
      value: formatCurrencyUSD(totalProfit),
      icon: TrendingUp,
      variant: totalProfit >= 0 ? ("success" as const) : ("danger" as const),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="page-header">Dashboard</h1>
        <p className="text-muted-foreground">Umumiy statistika va tahlil</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className={cn(
              "stat-card",
              stat.variant === "success" && "stat-card-success",
              stat.variant === "danger" && "stat-card-danger",
            )}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">
                  {stat.label}
                </p>
                <p
                  className={cn(
                    "text-2xl font-bold",
                    stat.variant === "success" && "text-success",
                    stat.variant === "danger" && "text-destructive",
                  )}
                >
                  {stat.value}
                </p>
              </div>
              <div
                className={cn(
                  "w-10 h-10 rounded-lg flex items-center justify-center",
                  stat.variant === "success"
                    ? "bg-success/15"
                    : stat.variant === "danger"
                      ? "bg-destructive/15"
                      : "bg-primary/10",
                )}
              >
                <stat.icon
                  className={cn(
                    "w-5 h-5",
                    stat.variant === "success"
                      ? "text-success"
                      : stat.variant === "danger"
                        ? "text-destructive"
                        : "text-primary",
                  )}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Income vs Expense */}
        <div className="stat-card">
          <h3 className="section-title mb-4">Kirim vs Chiqim</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={incomeVsExpense}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="hsl(var(--border))"
                />
                <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" />
                <YAxis stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                  formatter={(value: number) => formatCurrencyUSD(value)}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Daily Profit */}
        <div className="stat-card">
          <h3 className="section-title mb-4">Kunlik foyda (7 kun)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyProfits}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="hsl(var(--border))"
                />
                <XAxis
                  dataKey="date"
                  stroke="hsl(var(--muted-foreground))"
                  tickFormatter={(value) =>
                    new Date(value).toLocaleDateString("uz-UZ", {
                      day: "numeric",
                      month: "short",
                    })
                  }
                />
                <YAxis stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                  formatter={(value: number) => formatCurrencyUSD(value)}
                  labelFormatter={(value) =>
                    new Date(value).toLocaleDateString("uz-UZ")
                  }
                />
                <Line
                  type="monotone"
                  dataKey="profit"
                  stroke="hsl(142, 70%, 35%)"
                  strokeWidth={2}
                  dot={{ fill: "hsl(142, 70%, 35%)" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Companies Overview */}
      <div className="stat-card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="section-title">Kompaniyalar</h3>
          <span className="text-sm text-muted-foreground">
            {companies.length} ta
          </span>
        </div>

        {companies.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Building2 className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>Hali kompaniya qo'shilmagan</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {companies.slice(0, 6).map((company) => {
              const stats = useCompanyStore
                .getState()
                .getCompanyStats(company.id);
              return (
                <div
                  key={company.id}
                  className="p-4 rounded-lg bg-muted/50 border border-border"
                >
                  <h4 className="font-medium mb-2">{company.name}</h4>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Qolgan:</span>
                    <span
                      className={cn(
                        stats.remainingSumUSD > 0
                          ? "text-destructive"
                          : stats.remainingSumUSD < 0
                            ? "text-success"
                            : "text-foreground",
                      )}
                    >
                      {formatCurrencyUSD(Math.abs(stats.remainingSumUSD))}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
