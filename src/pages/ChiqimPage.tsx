import { useEffect, useState } from "react";
import {
  ArrowUpCircle,
  Plus,
  TrendingUp,
  Package,
  Trash2,
  X,
  ArrowDownUp,
} from "lucide-react";
import { useCompanyStore, Wagon, Company } from "@/store/companyStore";
import { useSalesStore } from "@/store/salesStore";
import {
  formatCurrencyUSD,
  formatCurrencyUZS,
  formatKuba,
  formatDate,
} from "@/utils/formatters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import WagonDetailModal from "@/components/WagonDetailModal";

interface WagonWithCompany extends Wagon {
  companyName: string;
  company: Company;
}

export default function ChiqimPage() {
  const { companies, loadCompanies, updateWagon } = useCompanyStore();
  const {
    sales,
    loadSales,
    addSale,
    deleteSale,
    getTotalProfit,
    getTodayProfit,
    getMonthProfit,
  } = useSalesStore();

  const [saleModal, setSaleModal] = useState(false);
  const [selectedWagonForDetail, setSelectedWagonForDetail] =
    useState<WagonWithCompany | null>(null);
  const [showWagonDetailWithActions, setShowWagonDetailWithActions] =
    useState(true); // To control whether to show payment/expenses buttons
  const [saleForm, setSaleForm] = useState({
    wagonId: "",
    companyId: "",
    date: new Date().toISOString().split("T")[0],
    soldKuba: "",
    sellPriceUSD: "",
    sellPriceUZS: "",
    buyer: "",
    type: "sale" as "sale" | "return",
  });

  useEffect(() => {
    loadCompanies();
    loadSales();
  }, []);

  // Get all wagons (both available and sold)
  const allWagons: WagonWithCompany[] = companies.flatMap((company) =>
    company.wagons.map((wagon) => ({
      ...wagon,
      companyName: company.name,
      company,
    })),
  );

  // Get only available wagons (with remaining stock)
  const availableWagons: WagonWithCompany[] = allWagons.filter(
    (wagon) => wagon.totalKuba - wagon.soldKuba > 0,
  );

  const selectedWagon = allWagons.find((w) => w.id === saleForm.wagonId);
  const maxKuba = selectedWagon
    ? selectedWagon.totalKuba - selectedWagon.soldKuba
    : 0;

  const handleAddSale = async (e: React.FormEvent) => {
    e.preventDefault();

    // 1. Validatsiya (Sizning kodingiz)
    if (
      !selectedWagon ||
      !saleForm.soldKuba ||
      (saleForm.type === "sale" && !saleForm.sellPriceUSD)
    )
      return;

    const soldKuba = parseFloat(saleForm.soldKuba) || 0;
    const sellPriceUSD = parseFloat(saleForm.sellPriceUSD) || 0;
    const sellPriceUZS = parseFloat(saleForm.sellPriceUZS) || 0;

    if (saleForm.type === "sale" && soldKuba > maxKuba) {
      alert(`Xato: Mavjud qoldiqdan (${maxKuba}) ko'p sotib bo'lmaydi!`);
      return;
    }

    try {
      await addSale({
        wagonId: selectedWagon.id,
        companyId: selectedWagon.companyId.toString(),
        date: saleForm.date,
        soldKuba,
        sellPrice: sellPriceUSD,
        sellPriceUZS,
        buyPrice: selectedWagon.pricePerKubaUSD || 0,
        buyer: saleForm.buyer,
        type: saleForm.type,
      });

      await useCompanyStore
        .getState()
        .sellWagonKuba(
          selectedWagon.companyId,
          selectedWagon.id,
          soldKuba,
          saleForm.type as "sale" | "return",
        );
      setSaleModal(false);
      window.location.href = "/chiqim"
      window.location.reload()

      setSaleForm({
        wagonId: "",
        companyId: "",
        date: new Date().toISOString().split("T")[0],
        soldKuba: "",
        sellPriceUSD: "",
        sellPriceUZS: "",
        buyer: "",
        type: "sale",
      });
    } catch (error) {
      alert("Amaliyot bajarilmadi!");
    }
  };
  const totalProfit = getTotalProfit() || 0;
  const todayProfit = getTodayProfit() || 0;
  const monthProfit = getMonthProfit() || 0;

  // Calculate total kirim information
  const totalKirimKuba = allWagons.reduce((sum, w) => sum + +w.totalKuba, 0);
  const totalKirimValue = allWagons.reduce(
    (sum, w) => sum + +w.totalPriceUSD,
    0,
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-header">Chiqim</h1>
          <p className="text-muted-foreground">Sotuvlar va foyda</p>
        </div>
        {/* <Button
          onClick={() => setSaleModal(true)}
          disabled={availableWagons.length === 0}
        >
          <Plus className="w-4 h-4 mr-2" />
          Yangi tranzaksiya
        </Button> */}
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="stat-card">
          <p className="text-sm text-muted-foreground mb-1">Jami vagonlar</p>
          <p className="text-2xl font-bold">{allWagons.length} ta</p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-muted-foreground mb-1">Jami kuba</p>
          <p className="text-2xl font-bold">{formatKuba(totalKirimKuba)}</p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-muted-foreground mb-1">Jami qiymat</p>
          <p className="text-2xl font-bold">
            {formatCurrencyUSD(totalKirimValue)}
          </p>
        </div>
      </div>

      {/* Profit Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div
          className={cn(
            "stat-card",
            todayProfit >= 0 ? "stat-card-success" : "stat-card-danger",
          )}
        >
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "w-10 h-10 rounded-lg flex items-center justify-center",
                todayProfit >= 0 ? "bg-success/15" : "bg-destructive/15",
              )}
            >
              <TrendingUp
                className={cn(
                  "w-5 h-5",
                  todayProfit >= 0 ? "text-success" : "text-destructive",
                )}
              />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Bugungi foyda</p>
              <p
                className={cn(
                  "text-xl font-bold",
                  todayProfit >= 0 ? "text-success" : "text-destructive",
                )}
              >
                {formatCurrencyUSD(todayProfit)}
              </p>
            </div>
          </div>
        </div>

        <div
          className={cn(
            "stat-card",
            monthProfit >= 0 ? "stat-card-success" : "stat-card-danger",
          )}
        >
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "w-10 h-10 rounded-lg flex items-center justify-center",
                monthProfit >= 0 ? "bg-success/15" : "bg-destructive/15",
              )}
            >
              <TrendingUp
                className={cn(
                  "w-5 h-5",
                  monthProfit >= 0 ? "text-success" : "text-destructive",
                )}
              />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Oylik foyda</p>
              <p
                className={cn(
                  "text-xl font-bold",
                  monthProfit >= 0 ? "text-success" : "text-destructive",
                )}
              >
                {formatCurrencyUSD(monthProfit)}
              </p>
            </div>
          </div>
        </div>

        <div
          className={cn(
            "stat-card",
            totalProfit >= 0 ? "stat-card-success" : "stat-card-danger",
          )}
        >
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "w-10 h-10 rounded-lg flex items-center justify-center",
                totalProfit >= 0 ? "bg-success/15" : "bg-destructive/15",
              )}
            >
              <TrendingUp
                className={cn(
                  "w-5 h-5",
                  totalProfit >= 0 ? "text-success" : "text-destructive",
                )}
              />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Umumiy foyda</p>
              <p
                className={cn(
                  "text-xl font-bold",
                  totalProfit >= 0 ? "text-success" : "text-destructive",
                )}
              >
                {formatCurrencyUSD(totalProfit)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* All Wagons (Available and Sold) */}
      <div className="stat-card">
        <h3 className="section-title mb-4">Barcha vagonlar</h3>

        {/* Summary row for all wagons */}
        <div className="mb-4 p-4 bg-muted/50 rounded-lg">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div>
              <p className="text-sm text-muted-foreground">Jami kuba</p>
              <p className="text-lg font-bold">
                {formatKuba(
                  allWagons.reduce(
                    (sum, wagon) => sum + (+wagon.totalKuba || 0),
                    0,
                  ),
                )}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Sotilgan kuba</p>
              <p className="text-lg font-bold">
                {formatKuba(
                  allWagons.reduce(
                    (sum, wagon) => sum + (+wagon.soldKuba || 0),
                    0,
                  ),
                )}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Qolgan kuba</p>
              <p className="text-lg font-bold">
                {formatKuba(
                  allWagons.reduce(
                    (sum, wagon) =>
                      sum + ((wagon.totalKuba || 0) - (wagon.soldKuba || 0)),
                    0,
                  ),
                )}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Vagonlar soni</p>
              <p className="text-lg font-bold">{allWagons.length}</p>
            </div>
          </div>
        </div>

        {allWagons.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Package className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>Vagonlar mavjud emas</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {allWagons.map((wagon) => {
              const remaining = (wagon.totalKuba || 0) - (wagon.soldKuba || 0);
              const isSold = remaining <= 0;
              const progress =
                wagon.totalKuba > 0
                  ? ((wagon.soldKuba || 0) / wagon.totalKuba) * 100
                  : 0;

              return (
                <div
                  key={wagon.id}
                  className={cn(
                    "p-4 rounded-lg border transition-all hover:shadow-md",
                    isSold
                      ? "bg-destructive/10 border-destructive/30"
                      : "bg-muted/50 border-border",
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <p
                      className={cn(
                        "font-medium",
                        isSold && "text-destructive",
                      )}
                    >
                      {wagon.wagonNumber}
                    </p>
                    <span
                      className={cn(
                        "text-xs px-2 py-0.5 rounded-full",
                        isSold
                          ? "bg-destructive/20 text-destructive"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {isSold ? "Sotilgan" : wagon.sort}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    {wagon.companyName}
                  </p>
                  <div className="h-2 bg-background rounded-full overflow-hidden mb-2">
                    <div
                      className={cn(
                        "h-full rounded-full",
                        isSold ? "bg-destructive" : "bg-primary",
                      )}
                      style={{ width: `${isSold ? 100 : 100 - progress}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-sm mb-3">
                    <span className="text-muted-foreground">
                      {isSold ? "Sotilgan:" : "Qolgan:"}
                    </span>
                    <span
                      className={cn(
                        "font-medium",
                        isSold && "text-destructive",
                      )}
                    >
                      {formatKuba(isSold ? wagon.totalKuba : remaining)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => {
                        setSelectedWagonForDetail(wagon);
                        setShowWagonDetailWithActions(false); // Don't show payment/expenses buttons in Chiqim page
                      }}
                    >
                      Tafsilot
                    </Button>
                    {!isSold ? (
                      <Button
                        variant="default"
                        size="sm"
                        className="flex-1"
                        onClick={() => {
                          setSaleForm({
                            wagonId: wagon.id,
                            companyId: wagon.companyId.toString(),
                            date: new Date().toISOString().split("T")[0],
                            soldKuba: "",
                            sellPriceUSD: "",
                            sellPriceUZS: "",
                            buyer: "",
                            type: "sale",
                          });
                          setSaleModal(true);
                        }}
                      >
                        Sotish
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="flex-1"
                        onClick={() => {
                          setSaleForm({
                            wagonId: wagon.id,
                            companyId: wagon.companyId.toString(),
                            date: new Date().toISOString().split("T")[0],
                            soldKuba: "",
                            sellPriceUSD: "",
                            sellPriceUZS: "",
                            buyer: "",
                            type: "return",
                          });
                          setSaleModal(true);
                        }}
                      >
                        Qaytarish
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Sales List */}
      <div className="stat-card">
        <h3 className="section-title mb-4">Sotuvlar tarixi</h3>
        {sales.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <ArrowUpCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>Hali sotuv qilinmagan</p>
          </div>
        ) : (
          <div className="space-y-3">
            {sales
              .slice()
              .sort(
                (a, b) =>
                  new Date(b.date).getTime() - new Date(a.date).getTime(),
              )
              .map((sale) => {
                const profit =
                  sale?.wagon?.expenses?.reduce(
                    (a, b) => a + Number(b?.amountUSD),
                    0,
                  ) +
                  Number(sale?.wagon?.pricePerKubaUSD) * sale?.wagon?.totalKuba;
                let total = sale?.sellPrice - profit
                console.log("sale", sale);
                return (
                  <div
                    key={sale.id}
                    className="flex items-center justify-between p-4 rounded-lg bg-muted/50"
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={cn(
                          "w-10 h-10 rounded-lg flex items-center justify-center",
                          sale.type === "return"
                            ? "bg-destructive/15"
                            : (sale.profit || 0) >= 0
                              ? "bg-success/15"
                              : "bg-destructive/15",
                        )}
                      >
                        <TrendingUp
                          className={cn(
                            "w-5 h-5",
                            sale.type === "return"
                              ? "text-destructive"
                              : (sale.profit || 0) >= 0
                                ? "text-success"
                                : "text-destructive",
                          )}
                        />
                      </div>
                      <div>
                        <p className="font-medium">
                          {sale.buyer || "Noma'lum xaridor"}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {formatKuba(sale.soldKuba || 0)} •{" "}
                          {formatDate(sale.date)}
                          <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-muted">
                            {sale.type === "return" ? "Qaytarish" : "Sotuv"}
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="font-medium">
                          {formatCurrencyUSD(sale.sellPrice || 0)}
                        </p>
                        {sale.sellPriceUZS > 0 && (
                          <p className="text-sm text-muted-foreground">
                            {formatCurrencyUZS(sale.sellPriceUZS)}
                          </p>
                        )}
                        <p
                          className={cn(
                            "text-sm font-medium",
                            sale.type === "return"
                              ? "text-destructive"
                              : (total|| 0) >= 0
                                ? "text-success"
                                : "text-destructive",
                          )}
                        >
                          {sale.type === "return"
                            ? "-"
                            : (total|| 0) >= 0
                              ? "+"
                              : ""}
                          {formatCurrencyUSD(total)}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => deleteSale(sale.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {/* Sale Modal */}
      <Dialog open={saleModal} onOpenChange={setSaleModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {saleForm.type === "return"
                ? "Qaytarish tranzaksiyasi"
                : "Sotuv tranzaksiyasi"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleAddSale} className="space-y-4">
            <input type="hidden" value={saleForm.type} />

            <div className="space-y-2">
              <Label>Sotuv turi</Label>
              <div className="p-3 bg-muted/50 rounded-lg">
                <p className="font-medium">
                  {saleForm.type === "return" ? "Qaytarish" : "Sotuv"}
                </p>
                {selectedWagon && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Vagon: {selectedWagon.wagonNumber} | Kompaniya:{" "}
                    {selectedWagon.companyName}
                  </p>
                )}
              </div>
            </div>

            {selectedWagon && (
              <div className="bg-muted/50 p-3 rounded-lg text-sm space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Mavjud:</span>
                  <span className="font-medium">{formatKuba(maxKuba)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Olingan narx:</span>
                  <span className="font-medium">
                    {formatCurrencyUSD(selectedWagon.pricePerKubaUSD || 0)}/m³
                  </span>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label>Sotilgan sana</Label>
              <Input
                type="date"
                value={saleForm.date}
                onChange={(e) =>
                  setSaleForm({ ...saleForm, date: e.target.value })
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Sotilgan kuba (m³)</Label>
              <Input
                type="number"
                step="0.01"
                placeholder="10"
                max={maxKuba}
                value={saleForm.soldKuba}
                onChange={(e) =>
                  setSaleForm({ ...saleForm, soldKuba: e.target.value })
                }
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Sotuv summasi (USD) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="5000"
                  value={saleForm.sellPriceUSD}
                  onChange={(e) =>
                    setSaleForm({ ...saleForm, sellPriceUSD: e.target.value })
                  }
                  required
                  className="border-primary"
                />
                <p className="text-xs text-muted-foreground">Majburiy</p>
              </div>
              <div className="space-y-2">
                <Label>Sotuv summasi (UZS)</Label>
                <Input
                  type="number"
                  placeholder="62500000"
                  value={saleForm.sellPriceUZS}
                  onChange={(e) =>
                    setSaleForm({ ...saleForm, sellPriceUZS: e.target.value })
                  }
                />
                <p className="text-xs text-muted-foreground">Ixtiyoriy</p>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Xaridor (ixtiyoriy)</Label>
              <Input
                placeholder="Xaridor ismi"
                value={saleForm.buyer}
                onChange={(e) =>
                  setSaleForm({ ...saleForm, buyer: e.target.value })
                }
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setSaleModal(false)}
              >
                <X className="w-4 h-4 mr-2" />
                Bekor qilish
              </Button>
              <Button
                type="submit"
                className="flex-1"
                disabled={
                  !selectedWagon || !saleForm.soldKuba || !saleForm.sellPriceUSD
                }
              >
                <ArrowUpCircle className="w-4 h-4 mr-2" />
                {saleForm.type === "return" ? "Qaytarish" : "Sotish"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Wagon Detail Modal */}
      {selectedWagonForDetail && (
        <WagonDetailModal
          wagon={selectedWagonForDetail}
          company={selectedWagonForDetail.company}
          open={!!selectedWagonForDetail}
          onOpenChange={(open) => !open && setSelectedWagonForDetail(null)}
          showPaymentExpenseButtons={showWagonDetailWithActions}
        />
      )}
    </div>
  );
}
