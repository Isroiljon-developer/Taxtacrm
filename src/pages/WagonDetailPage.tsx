import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  Package,
  Calendar,
  DollarSign,
  TrendingUp,
  Layers,
  Clock,
  CheckCircle2,
  Circle,
} from "lucide-react";
import { useCompanyStore } from "@/store/companyStore";
import { useSalesStore, Sale } from "@/store/salesStore";
import {
  formatCurrencyUSD,
  formatKuba,
  formatDate,
  getStatusLabel,
} from "@/utils/formatters";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export default function WagonDetailPage() {
  const { companyId, wagonId } = useParams<{
    companyId: string;
    wagonId: string;
  }>();
  const navigate = useNavigate();
  const { getCompanyById, loadCompanies, getCompanyStats } = useCompanyStore();
  const { sales, loadSales, getSalesByWagon } = useSalesStore();
  const [showExpenses, setShowExpenses] = useState(false);

  useEffect(() => {
    loadCompanies();
    loadSales();
  }, []);

  const company = companyId ? getCompanyById(+companyId) : undefined;
  const wagon = company?.wagons.find((w) => w.id === wagonId);
  const wagonSales = wagonId ? getSalesByWagon(wagonId) : [];
  const companyStats = companyId ? getCompanyStats(+companyId) : null;

  if (!company || !wagon) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground">Vagon topilmadi</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate(-1)}>
          Orqaga
        </Button>
      </div>
    );
  }

  // Calculate stats
  const remainingKuba = wagon.totalKuba - wagon.soldKuba;
  const soldPercentage =
    wagon.totalKuba > 0 ? (wagon.soldKuba / wagon.totalKuba) * 100 : 0;
  const totalCost = wagon.totalKuba * wagon.pricePerKubaUSD;
  const totalSoldValue = wagonSales.reduce((sum, s) => sum + s.sellPrice, 0);
  const profit = wagonSales.reduce((sum, s) => sum + s.profit, 0);
  const isFullySold = remainingKuba <= 0;
  console.log(wagon);
  const totalExpenseUSD =
    wagon.expenses?.reduce((sum, e) => sum + (Number(e.amountUSD  ) || 0), 0) ||
    0;
  const totalExpenseUZS =
    wagon.expenses?.reduce((sum, e) => sum + (e.amountUZS || 0), 0) || 0;

  // Combine all timeline events
  type TimelineEvent = {
    id: string;
    date: string;
    type: "arrival" | "sale";
    title: string;
    description: string;
    amount?: number;
    kuba?: number;
  };

  const timelineEvents: TimelineEvent[] = [
    {
      id: "arrival",
      date: wagon.date,
      type: "arrival" as const,
      title: "Vagon keldi",
      description: `${formatKuba(wagon.totalKuba)} kuba, ${wagon.sort}`,
      amount: totalCost,
      kuba: wagon.totalKuba,
    },
    ...wagonSales.map(
      (sale): TimelineEvent => ({
        id: sale.id,
        date: sale.date,
        type: "sale" as const,
        title: `Sotildi: ${sale.buyer}`,
        description: `${formatKuba(sale.soldKuba)} kuba`,
        amount: sale.sellPrice,
        kuba: sale.soldKuba,
      }),
    ),
  ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  // Check if company zachot is complete (show red if complete)
  const isZachotComplete = companyStats?.status === "complete";

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate(`/companies/${companyId}`)}
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className="page-header">{wagon.wagonNumber}</h1>
            {isFullySold && (
              <span className="status-badge status-badge-success">
                To'liq sotilgan
              </span>
            )}
          </div>
          <Link
            to={`/companies/${companyId}`}
            className="text-muted-foreground hover:text-primary transition-colors"
          >
            {company.name}
          </Link>
        </div>
      </div>

      {/* Zachot Banner - Red when complete */}
      {isZachotComplete && (
        <div className="bg-destructive/10 border border-destructive/20 rounded-xl p-4 text-center">
          <p className="text-destructive font-medium">
            🔴 Bu kompaniya bilan to'liq zachot yopilgan!
          </p>
        </div>
      )}
      <div className="flex justify-between items-center">
        <h3 className="section-title">Vagon chiqimlari</h3>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowExpenses(!showExpenses)}
        >
          {showExpenses ? "Yopish" : "Chiqimlarni ko‘rish"}
        </Button>
      </div>
      {showExpenses && (
        <div className="stat-card mt-4">
          {wagon.expenses.length === 0 ? (
            <p className="text-muted-foreground text-center py-6">
              Chiqimlar yo‘q
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4 text-sm text-muted-foreground">
                      Sana
                    </th>
                    <th className="text-left py-3 px-4 text-sm text-muted-foreground">
                      Izoh
                    </th>
                    <th className="text-right py-3 px-4 text-sm text-muted-foreground">
                      Summa (USD)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {wagon.expenses.map((expense) => (
                    <tr key={expense.id} className="border-b border-border/50">
                      <td className="py-3 px-4 text-sm">
                        {formatDate(expense.date)}
                      </td>
                      <td className="py-3 px-4 text-sm">
                        {expense.description}
                      </td>
                      <td className="py-3 px-4 text-sm text-right text-destructive">
                        -{formatCurrencyUSD(expense.amountUSD)}
                      </td>
                    </tr>
                  ))}

                  {/* JAMI */}
                  <tr className="bg-muted/30">
                    <td colSpan={2} className="py-3 px-4 font-bold">
                      Jami chiqim
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-destructive">
                      -{formatCurrencyUSD(totalExpenseUSD)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="stat-card">
          <div className="flex items-center gap-2 mb-2">
            <Package className="w-4 h-4 text-primary" />
            <p className="text-sm text-muted-foreground">Jami kuba</p>
          </div>
          <p className="text-2xl font-bold">{formatKuba(wagon.totalKuba)}</p>
        </div>

        <div className="stat-card">
          <div className="flex items-center gap-2 mb-2">
            <Layers className="w-4 h-4 text-success" />
            <p className="text-sm text-muted-foreground">Sotilgan</p>
          </div>
          <p className="text-2xl font-bold text-success">
            {formatKuba(wagon.soldKuba)}
          </p>
          <Progress value={soldPercentage} className="mt-2 h-2" />
          <p className="text-xs text-muted-foreground mt-1">
            {soldPercentage.toFixed(1)}%
          </p>
        </div>

        <div className="stat-card">
          <div className="flex items-center gap-2 mb-2">
            <Package className="w-4 h-4 text-warning" />
            <p className="text-sm text-muted-foreground">Qolgan</p>
          </div>
          <p
            className={cn(
              "text-2xl font-bold",
              remainingKuba > 0 && "text-warning",
              remainingKuba <= 0 && "text-success",
            )}
          >
            {formatKuba(remainingKuba)}
          </p>
        </div>

        <div
          className={cn(
            "stat-card",
            profit > 0 && "stat-card-success",
            profit < 0 && "stat-card-danger",
          )}
        >
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            <p className="text-sm text-muted-foreground">Foyda</p>
          </div>
          <p
            className={cn(
              "text-2xl font-bold",
              profit > 0 && "text-success",
              profit < 0 && "text-destructive",
            )}
          >
            {profit >= 0 ? "+" : ""}
            {formatCurrencyUSD(profit)}
          </p>
        </div>
      </div>

      {/* Wagon Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Details */}
        <div className="stat-card">
          <h3 className="section-title mb-4">Vagon ma'lumotlari</h3>
          <div className="space-y-3">
            <div className="flex justify-between py-2 border-b border-border">
              <span className="text-muted-foreground">Vagon raqami</span>
              <span className="font-medium">{wagon.wagonNumber}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-border">
              <span className="text-muted-foreground">Kelgan sana</span>
              <span className="font-medium">{formatDate(wagon.date)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-border">
              <span className="text-muted-foreground">Sort</span>
              <span className="font-medium">{wagon.sort}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-border">
              <span className="text-muted-foreground">Narxi (1 m³)</span>
              <span className="font-medium">
                {formatCurrencyUSD(wagon.pricePerKubaUSD)}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-border">
              <span className="text-muted-foreground">Pachkalar</span>
              <span className="font-medium">
                {wagon.packCount > 0
                  ? `${wagon.packCount} ta (${wagon.perPack} dona)`
                  : "-"}
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-muted-foreground">Jami xarid summasi</span>
              <span className="font-bold text-destructive">
                {formatCurrencyUSD(totalCost)}
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-muted-foreground">Jami sotilgan</span>
              <span className="font-bold text-success">
                {formatCurrencyUSD(totalSoldValue)}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Timeline */}
        <div className="stat-card lg:col-span-2">
          <h3 className="section-title mb-4">Timeline</h3>

          {timelineEvents.length === 0 ? (
            <div className="text-center py-8">
              <Clock className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
              <p className="text-muted-foreground">Hali harakat yo'q</p>
            </div>
          ) : (
            <div className="relative">
              {/* Timeline line */}
              <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-border" />

              <div className="space-y-6">
                {timelineEvents.map((event, index) => (
                  <div key={event.id} className="relative pl-12">
                    {/* Timeline dot */}
                    <div
                      className={cn(
                        "absolute left-0 w-8 h-8 rounded-full flex items-center justify-center",
                        event.type === "arrival" && "bg-primary/10",
                        event.type === "sale" && "bg-success/10",
                      )}
                    >
                      {event.type === "arrival" ? (
                        <Package className="w-4 h-4 text-primary" />
                      ) : (
                        <DollarSign className="w-4 h-4 text-success" />
                      )}
                    </div>

                    {/* Content */}
                    <div
                      className={cn(
                        "p-4 rounded-lg border",
                        event.type === "arrival" &&
                          "bg-primary/5 border-primary/20",
                        event.type === "sale" &&
                          "bg-success/5 border-success/20",
                      )}
                    >
                      <div className="flex items-start justify-between mb-1">
                        <h4 className="font-medium">{event.title}</h4>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(event.date)}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {event.description}
                      </p>
                      {event.amount !== undefined && (
                        <p
                          className={cn(
                            "text-sm font-medium mt-2",
                            event.type === "arrival" && "text-destructive",
                            event.type === "sale" && "text-success",
                          )}
                        >
                          {event.type === "arrival" ? "-" : "+"}
                          {formatCurrencyUSD(event.amount)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}

                {/* Completion indicator */}
                {isFullySold && (
                  <div className="relative pl-12">
                    <div className="absolute left-0 w-8 h-8 rounded-full bg-success/20 flex items-center justify-center">
                      <CheckCircle2 className="w-4 h-4 text-success" />
                    </div>
                    <div className="p-4 rounded-lg bg-success/10 border border-success/30">
                      <h4 className="font-medium text-success">
                        To'liq sotildi!
                      </h4>
                      <p className="text-sm text-success/80">
                        Umumiy foyda: {formatCurrencyUSD(profit)}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sales History Table */}
      <div className="stat-card">
        <h3 className="section-title mb-4">Sotuvlar tarixi</h3>

        {wagonSales.length === 0 ? (
          <div className="text-center py-8">
            <DollarSign className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
            <p className="text-muted-foreground">Hali sotuv yo'q</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                    Sana
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                    Xaridor
                  </th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                    Kuba
                  </th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                    Sotuv narxi
                  </th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                    Xarid narxi
                  </th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                    Foyda
                  </th>
                </tr>
              </thead>
              <tbody>
                {wagonSales.map((sale) => (
                  <tr
                    key={sale.id}
                    className="border-b border-border/50 hover:bg-muted/50 transition-colors"
                  >
                    <td className="py-3 px-4 text-sm">
                      {formatDate(sale.date)}
                    </td>
                    <td className="py-3 px-4 text-sm font-medium">
                      {sale.buyer}
                    </td>
                    <td className="py-3 px-4 text-sm text-right">
                      {formatKuba(sale.soldKuba)}
                    </td>
                    <td className="py-3 px-4 text-sm text-right text-success">
                      {formatCurrencyUSD(sale.sellPrice)}
                    </td>
                    <td className="py-3 px-4 text-sm text-right text-muted-foreground">
                      {formatCurrencyUSD(sale.soldKuba * sale.buyPrice)}
                    </td>
                    <td
                      className={cn(
                        "py-3 px-4 text-sm text-right font-medium",
                        sale.profit > 0 && "text-success",
                        sale.profit < 0 && "text-destructive",
                      )}
                    >
                      {sale.profit >= 0 ? "+" : ""}
                      {formatCurrencyUSD(sale.profit)}
                    </td>
                  </tr>
                ))}
                <tr className="bg-muted/30">
                  <td colSpan={2} className="py-3 px-4 text-sm font-medium">
                    Jami
                  </td>
                  <td className="py-3 px-4 text-sm text-right font-bold">
                    {formatKuba(
                      wagonSales.reduce((sum, s) => sum + s.soldKuba, 0),
                    )}
                  </td>
                  <td className="py-3 px-4 text-sm text-right font-bold text-success">
                    {formatCurrencyUSD(totalSoldValue)}
                  </td>
                  <td className="py-3 px-4 text-sm text-right font-bold text-muted-foreground">
                    {formatCurrencyUSD(
                      wagonSales.reduce(
                        (sum, s) => sum + s.soldKuba * s.buyPrice,
                        0,
                      ),
                    )}
                  </td>
                  <td
                    className={cn(
                      "py-3 px-4 text-sm text-right font-bold",
                      profit > 0 && "text-success",
                      profit < 0 && "text-destructive",
                    )}
                  >
                    {profit >= 0 ? "+" : ""}
                    {formatCurrencyUSD(profit)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
