import { useEffect, useState, useMemo } from "react";
import {
  FileText,
  Download,
  Filter,
  TrendingUp,
  Building2,
  BarChart3,
} from "lucide-react";
import { useCompanyStore } from "@/store/companyStore";
import { useSalesStore } from "@/store/salesStore";
import { formatCurrencyUSD, formatKuba, formatDate } from "@/utils/formatters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from "recharts";

const COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--success))",
  "hsl(var(--warning))",
  "hsl(var(--destructive))",
  "#8884d8",
  "#82ca9d",
];

export default function ReportsPage() {
  const { companies, loadCompanies, getCompanyStats } = useCompanyStore();
  const { sales, loadSales, getTotalProfit, getDailyProfits } = useSalesStore();

  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedCompany, setSelectedCompany] = useState<string>("all");

  useEffect(() => {
    loadCompanies();
    loadSales();
  }, []);

  // Filter sales
  const filteredSales = sales.filter((sale) => {
    const matchDate =
      (!dateFrom || sale.date >= dateFrom) && (!dateTo || sale.date <= dateTo);
    const matchCompany =
      selectedCompany === "all" || String(sale.companyId) === selectedCompany;
    return matchDate && matchCompany;
  });

  console.log(selectedCompany);
  console.log(sales);

  const filteredProfit = filteredSales.reduce(
    (sum, s) => sum + (s.profit || 0),
    0,
  );
  const filteredRevenue = filteredSales.reduce(
    (sum, s) => sum + (s.sellPrice || 0),
    0,
  );
  const filteredKuba = filteredSales.reduce(
    (sum, s) => sum + (s.soldKuba || 0),
    0,
  );

  // Monthly profit data
  const monthlyData = useMemo(() => {
    const months: {
      [key: string]: {
        month: string;
        profit: number;
        revenue: number;
        kuba: number;
      };
    } = {};

    sales.forEach((sale) => {
      const date = new Date(sale.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const monthName = date.toLocaleDateString("uz-UZ", {
        month: "short",
        year: "numeric",
      });

      if (!months[monthKey]) {
        months[monthKey] = { month: monthName, profit: 0, revenue: 0, kuba: 0 };
      }
      months[monthKey].profit += sale.profit || 0;
      months[monthKey].revenue += sale.sellPrice || 0;
      months[monthKey].kuba += sale.soldKuba || 0;
    });

    return Object.entries(months)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([, data]) => data);
  }, [sales]);

  // Company sales data for pie chart
  const companySalesData = useMemo(() => {
    const companyStats: {
      [key: string]: { name: string; value: number; kuba: number };
    } = {};

    sales.forEach((sale) => {
      const company = companies.find((c) => c.id === +sale.companyId);
      const companyName = company?.name || "Noma'lum";

      if (!companyStats[sale.companyId]) {
        companyStats[sale.companyId] = { name: companyName, value: 0, kuba: 0 };
      }
      companyStats[sale.companyId].value += sale.sellPrice || 0;
      companyStats[sale.companyId].kuba += sale.soldKuba || 0;
    });

    return Object.values(companyStats)
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [sales, companies]);

  // Daily profits for last 14 days
  const dailyProfits = getDailyProfits(14);

  // Export to CSV (sorted by date)
  const exportCSV = () => {
    const headers = [
      "Sana",
      "Xaridor",
      "Kuba",
      "Sotuv narxi",
      "Olish narxi",
      "Foyda",
    ];

    // Sort by date (oldest first)
    const sortedSales = [...filteredSales].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );

    const rows = sortedSales.map((sale) => [
      sale.date,
      sale.buyer || "Noma'lum",
      sale.soldKuba || 0,
      sale.sellPrice || 0,
      (sale.buyPrice || 0) * (sale.soldKuba || 0),
      sale.profit || 0,
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `hisobot-${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-header">Hisobotlar</h1>
          <p className="text-muted-foreground">Batafsil tahlil va eksport</p>
        </div>
        <Button onClick={exportCSV} disabled={filteredSales.length === 0}>
          <Download className="w-4 h-4 mr-2" />
          CSV yuklash
        </Button>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Profit Chart */}
        <div className="stat-card">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-5 h-5 text-primary" />
            <h3 className="section-title">Oylik daromad</h3>
          </div>
          {monthlyData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-muted-foreground">
              Ma'lumot yo'q
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(var(--border))"
                  />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12 }}
                    stroke="hsl(var(--muted-foreground))"
                  />
                  <YAxis
                    tick={{ fontSize: 12 }}
                    stroke="hsl(var(--muted-foreground))"
                  />
                  <Tooltip
                    formatter={(value: number) => formatCurrencyUSD(value)}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                  <Bar
                    dataKey="profit"
                    fill="hsl(var(--primary))"
                    radius={[4, 4, 0, 0]}
                    name="Foyda"
                  />
                  <Bar
                    dataKey="revenue"
                    fill="hsl(var(--success))"
                    radius={[4, 4, 0, 0]}
                    name="Tushum"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Company Sales Pie Chart */}
        <div className="stat-card">
          <div className="flex items-center gap-2 mb-4">
            <Building2 className="w-5 h-5 text-primary" />
            <h3 className="section-title">Eng ko'p sotilgan kompaniyalar</h3>
          </div>
          {companySalesData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-muted-foreground">
              Ma'lumot yo'q
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={companySalesData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                    label={({ name, percent }) =>
                      `${name} ${(percent * 100).toFixed(0)}%`
                    }
                  >
                    {companySalesData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => formatCurrencyUSD(value)}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Daily Profit Trend */}
      <div className="stat-card">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-5 h-5 text-primary" />
          <h3 className="section-title">Kunlik foyda trendi (oxirgi 14 kun)</h3>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={dailyProfits}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="hsl(var(--border))"
              />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12 }}
                stroke="hsl(var(--muted-foreground))"
                tickFormatter={(value) => {
                  const date = new Date(value);
                  return `${date.getDate()}/${date.getMonth() + 1}`;
                }}
              />
              <YAxis
                tick={{ fontSize: 12 }}
                stroke="hsl(var(--muted-foreground))"
              />
              <Tooltip
                formatter={(value: number) => formatCurrencyUSD(value)}
                labelFormatter={(label) => formatDate(label)}
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                }}
              />
              <Line
                type="monotone"
                dataKey="profit"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                dot={{ fill: "hsl(var(--primary))" }}
                name="Foyda"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Filters */}
      <div className="stat-card">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-5 h-5 text-muted-foreground" />
          <h3 className="section-title">Filtrlar</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>Boshlanish sanasi</Label>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Tugash sanasi</Label>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Kompaniya</Label>
            <Select value={selectedCompany} onValueChange={setSelectedCompany}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Barcha kompaniyalar</SelectItem>
                {companies.map((company) => {
                  return (
                    <SelectItem key={company.id} value={company.id.toString()}>
                      {company.name}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="stat-card">
          <p className="text-sm text-muted-foreground mb-1">Sotuvlar soni</p>
          <p className="text-2xl font-bold">{filteredSales.length} ta</p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-muted-foreground mb-1">Sotilgan kuba</p>
          <p className="text-2xl font-bold">{formatKuba(filteredKuba)}</p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-muted-foreground mb-1">Jami tushum</p>
          <p className="text-2xl font-bold">
            {formatCurrencyUSD(filteredRevenue)}
          </p>
        </div>
        <div
          className={cn(
            "stat-card",
            filteredProfit >= 0 ? "stat-card-success" : "stat-card-danger",
          )}
        >
          <p className="text-sm text-muted-foreground mb-1">Sof foyda</p>
          <p
            className={cn(
              "text-2xl font-bold",
              filteredProfit >= 0 ? "text-success" : "text-destructive",
            )}
          >
            {formatCurrencyUSD(filteredProfit)}
          </p>
        </div>
      </div>

      {/* Company Summary */}
      <div className="stat-card">
        <h3 className="section-title mb-4">Kompaniyalar holati</h3>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kompaniya</TableHead>
                <TableHead className="text-right">Jami kuba</TableHead>
                <TableHead className="text-right">Olingan</TableHead>
                <TableHead className="text-right">To'langan</TableHead>
                <TableHead className="text-right">Qarz</TableHead>
                <TableHead className="text-center">Holat</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {companies.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center text-muted-foreground py-8"
                  >
                    Ma'lumot yo'q
                  </TableCell>
                </TableRow>
              ) : (
                companies.map((company) => {
                  const stats = getCompanyStats(company.id);
                  return (
                    <TableRow key={company.id}>
                      <TableCell className="font-medium">
                        {company.name}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatKuba(company.totalKuba || 0)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatKuba(stats.totalBoughtKuba || 0)}
                      </TableCell>
                      <TableCell className="text-right text-success">
                        {formatCurrencyUSD(stats.totalPaidSumUSD || 0)}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "text-right font-medium",
                          (stats.remainingSumUSD || 0) > 0 &&
                            "text-destructive",
                          (stats.remainingSumUSD || 0) < 0 && "text-success",
                        )}
                      >
                        {(stats.remainingSumUSD || 0) < 0 ? "-" : ""}
                        {formatCurrencyUSD(
                          Math.abs(stats.remainingSumUSD || 0),
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <span
                          className={cn(
                            "status-badge",
                            stats.status === "complete" &&
                              "status-badge-success",
                            stats.status === "weOwe" && "status-badge-danger",
                            stats.status === "theyOwe" &&
                              "status-badge-success",
                            stats.status === "inProgress" &&
                              "status-badge-neutral",
                          )}
                        >
                          {stats.status === "complete" && "✓ Yopilgan"}
                          {stats.status === "weOwe" && "⚠ Qarz"}
                          {stats.status === "theyOwe" && "↑ Ular qarz"}
                          {stats.status === "inProgress" && "⏳ Jarayonda"}
                        </span>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Sales Table */}
      <div className="stat-card">
        <h3 className="section-title mb-4">Sotuvlar jadvali</h3>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sana</TableHead>
                <TableHead>Xaridor</TableHead>
                <TableHead className="text-right">Kuba</TableHead>
                <TableHead className="text-right">Sotuv narxi</TableHead>
                <TableHead className="text-right">Foyda</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSales.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="text-center text-muted-foreground py-8"
                  >
                    <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>Sotuv topilmadi</p>
                  </TableCell>
                </TableRow>
              ) : (
                filteredSales
                  .slice()
                  .reverse()
                  .map((sale) => (
                    <TableRow key={sale.id}>
                      <TableCell>{formatDate(sale.date)}</TableCell>
                      <TableCell>{sale.buyer || "Noma'lum"}</TableCell>
                      <TableCell className="text-right">
                        {formatKuba(sale.soldKuba || 0)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrencyUSD(sale.sellPrice || 0)}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "text-right font-medium",
                          (sale.profit || 0) >= 0
                            ? "text-success"
                            : "text-destructive",
                        )}
                      >
                        {(sale.profit || 0) >= 0 ? "+" : ""}
                        {formatCurrencyUSD(sale.profit || 0)}
                      </TableCell>
                    </TableRow>
                  ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
