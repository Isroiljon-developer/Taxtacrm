import { useEffect, useState } from "react";
import { Package, Plus, Search } from "lucide-react";
import { useCompanyStore } from "@/store/companyStore";
import { useSalesStore } from "@/store/salesStore";
import { formatCurrencyUSD, formatKuba, formatDate } from "@/utils/formatters";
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

export default function KirimPage() {
  const { companies, loadCompanies, getCompanyStats } = useCompanyStore();
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    loadCompanies();
  }, []);

  // Get all wagons with company info
  const allWagons = companies
    .flatMap((company) =>
      company.wagons.map((wagon) => ({
        ...wagon,
        companyName: company.name,
        company,
      })),
    )
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const filteredWagons = allWagons.filter(
    (wagon) =>
      wagon.wagonNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      wagon.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      wagon.sort.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  // Calculate totals
  const totalKuba = allWagons.reduce((sum, w) => sum + Number(w.totalKuba), 0);
  const totalValue = allWagons.reduce(
    (sum, w) => sum + w.totalKuba * w.pricePerKubaUSD,
    0,
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-header">Kirim</h1>
          <p className="text-muted-foreground">Barcha kirgan vagonlar</p>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="stat-card">
          <p className="text-sm text-muted-foreground mb-1">Jami vagonlar</p>
          <p className="text-2xl font-bold">{allWagons.length} ta</p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-muted-foreground mb-1">Jami kuba</p>
          <p className="text-2xl font-bold">{formatKuba(totalKuba)}</p>
        </div>
        <div className="stat-card stat-card-danger">
          <p className="text-sm text-muted-foreground mb-1">Jami qiymat</p>
          <p className="text-2xl font-bold text-destructive">
            {formatCurrencyUSD(totalValue)}
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
        <Input
          placeholder="Vagon, kompaniya yoki sort bo'yicha qidirish..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Wagons List */}
      {filteredWagons.length === 0 ? (
        <div className="text-center py-16 bg-card rounded-xl border border-border">
          <Package className="w-16 h-16 mx-auto mb-4 text-muted-foreground/50" />
          <h3 className="text-lg font-medium mb-2">
            {allWagons.length === 0 ? "Hali vagon yo'q" : "Topilmadi"}
          </h3>
          <p className="text-muted-foreground">
            {allWagons.length === 0
              ? "Kompaniyaga vagon qo'shish uchun \"Kompaniyalar\" bo'limiga o'ting"
              : "Qidiruv natijasi bo'sh"}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredWagons.map((wagon) => {
            const remainingKuba = wagon.totalKuba - wagon.soldKuba;
            const progress = (wagon.soldKuba / wagon.totalKuba) * 100;

            return (
              <div key={wagon.id} className="stat-card">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Package className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <p className="font-semibold text-lg">
                        {wagon.wagonNumber}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {wagon.companyName} • {wagon.sort}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">
                      {formatDate(wagon.date)}
                    </p>
                    <p className="font-medium">
                      {formatCurrencyUSD(wagon.pricePerKubaUSD)}/m³
                    </p>
                  </div>
                </div>

                {/* Progress */}
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Sotilgan</span>
                    <span>
                      {formatKuba(wagon.soldKuba)} /{" "}
                      {formatKuba(wagon.totalKuba)}
                    </span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-success rounded-full transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Qolgan:</span>
                    <span
                      className={cn(
                        "font-medium",
                        remainingKuba === 0 ? "text-success" : "text-warning",
                      )}
                    >
                      {formatKuba(remainingKuba)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
