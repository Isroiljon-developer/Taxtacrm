import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Building2, ChevronRight, Trash2 } from "lucide-react";
import { useCompanyStore, Company } from "@/store/companyStore";
import {
  formatCurrencyUSD,
  formatKuba,
  getStatusLabel,
} from "@/utils/formatters";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export default function CompaniesPage() {
  const {
    companies,
    loadCompanies,
    addCompany,
    deleteCompany,
    getCompanyStats,
  } = useCompanyStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [companyToDelete, setCompanyToDelete] = useState<Company | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    totalKuba: "",
    agreedAmountUSD: "",
    agreedAmountUZS: "",
    perKubaPriceUSD: "",
    description: "",
  });

  const handleDeleteClick = (e: React.MouseEvent, company: Company) => {
    e.preventDefault();
    e.stopPropagation();
    setCompanyToDelete(company);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (companyToDelete) {
      try {
        setIsLoading(true);
        await deleteCompany(companyToDelete.id);
        setCompanyToDelete(null);
        setDeleteDialogOpen(false);
      } catch (error) {
        console.error("Failed to delete company:", error);
        alert("Kompaniyani o'chirishda xatolik yuz berdi");
      } finally {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  const fetchCompanies = async () => {
    try {
      setIsLoading(true);
      await loadCompanies();
    } catch (error) {
      console.error("Failed to load companies:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.totalKuba || !formData.perKubaPriceUSD)
      return;

    try {
      setIsSaving(true);
      const newCompanyData = {
        name: formData.name,
        totalKuba: parseFloat(formData.totalKuba),
        perKubaPriceUSD: parseFloat(formData.perKubaPriceUSD),
        agreedAmountUZS: parseFloat(formData.agreedAmountUZS) || 0,
        agreedAmountUSD: parseFloat(formData.agreedAmountUSD) || 0,
        description: formData.description,
      };

      await addCompany(newCompanyData);

      setFormData({
        name: "",
        totalKuba: "",
        agreedAmountUSD: "",
        agreedAmountUZS: "",
        perKubaPriceUSD: "",
        description: "",
      });
      setIsModalOpen(false);
    } catch (error) {
      console.error("Failed to create company:", error);
      alert("Kompaniyani qo'shishda xatolik yuz berdi");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-header">Kompaniyalar</h1>
          <p className="text-muted-foreground">Barcha yetkazib beruvchilar</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} disabled={isLoading}>
          <Plus className="w-4 h-4 mr-2" />
          Yangi kompaniya
        </Button>
      </div>

      {/* Company Cards */}
      {isLoading ? (
        <div className="text-center py-16 bg-card rounded-xl border border-border">
          <p className="text-muted-foreground">Yuklanmoqda...</p>
        </div>
      ) : companies.length === 0 ? (
        <div className="text-center py-16 bg-card rounded-xl border border-border">
          <Building2 className="w-16 h-16 mx-auto mb-4 text-muted-foreground/50" />
          <h3 className="text-lg font-medium mb-2">Hali kompaniya yo'q</h3>
          <p className="text-muted-foreground mb-4">
            Birinchi kompaniyani qo'shish uchun yuqoridagi tugmani bosing
          </p>
          <Button onClick={() => setIsModalOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Kompaniya qo'shish
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {companies.map((company) => {
            const stats = getCompanyStats(company.id);
            console.log(stats);

            return (
              <div key={company.id} className="relative">
                <Link
                  to={`/companies/${company.id}`}
                  className="stat-card group hover:shadow-lg transition-all block"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Building2 className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold">{company.name}</h3>
                        <p className="text-xs text-muted-foreground">
                          {company.wagons.length} ta vagon
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={(e) => handleDeleteClick(e, company)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                      <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        Qolgan kuba:
                      </span>
                      <span className="font-medium">
                        {formatKuba(stats.remainingKuba)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        Qolgan summa:
                      </span>
                      <span
                        className={cn(
                          "font-medium",
                          stats.remainingSumUSD > 0 && "text-destructive",
                          stats.remainingSumUSD < 0 && "text-success",
                        )}
                      >
                        {stats.remainingSumUSD < 0 ? "-" : ""}
                        {formatCurrencyUSD(Math.abs(stats.remainingSumUSD))}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-border">
                    <span
                      className={cn(
                        "status-badge",
                        stats.status === "complete" && "status-badge-success",
                        stats.status === "weOwe" && "status-badge-danger",
                        stats.status === "theyOwe" && "status-badge-success",
                        stats.status === "inProgress" && "status-badge-neutral",
                      )}
                    >
                      {stats.status === "complete" && "✓"}
                      {stats.status === "weOwe" && "⚠"}
                      {stats.status === "theyOwe" && "↑"}
                      {getStatusLabel(stats.status)}
                    </span>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Company Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Yangi kompaniya</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Kompaniya nomi</Label>
              <Input
                id="name"
                placeholder="Masalan: Andijon Yog'och"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="totalKuba">Jami kuba (m³)</Label>
                <Input
                  id="totalKuba"
                  type="number"
                  step="0.01"
                  placeholder="1000"
                  value={formData.totalKuba}
                  onChange={(e) =>
                    setFormData({ ...formData, totalKuba: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="totalKuba">Kuba narxi</Label>
                <Input
                  id="totalKuba"
                  type="number"
                  step="0.01"
                  placeholder="1000"
                  value={formData.perKubaPriceUSD}
                  onChange={(e) =>
                    setFormData({ ...formData, perKubaPriceUSD: e.target.value })
                  }
                  required
                />
              </div>
              {/* <div className="space-y-2">
                <Label htmlFor="agreedAmountUSD">Kelishilgan summa (USD) *</Label>
                <Input
                  id="agreedAmountUSD"
                  type="number"
                  placeholder="200000"
                  value={formData.agreedAmountUSD}
                  onChange={(e) => setFormData({ ...formData, agreedAmountUSD: e.target.value })}
                  required
                  className="border-primary"
                />
              </div> */}
            </div>

            {/* <div className="space-y-2">
              <Label htmlFor="agreedAmountUZS">Kelishilgan summa (UZS)</Label>
              <Input
                id="agreedAmountUZS"
                type="number"
                placeholder="2500000000"
                value={formData.agreedAmountUZS}
                onChange={(e) => setFormData({ ...formData, agreedAmountUZS: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">Ixtiyoriy</p>
            </div> */}

            <div className="space-y-2">
              <Label htmlFor="description">Izoh (ixtiyoriy)</Label>
              <Textarea
                id="description"
                placeholder="Qo'shimcha ma'lumotlar..."
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setIsModalOpen(false)}
                disabled={isSaving}
              >
                Bekor qilish
              </Button>
              <Button type="submit" className="flex-1" disabled={isSaving}>
                {isSaving ? "Saqlanmoqda..." : "Saqlash"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Kompaniyani o'chirish</AlertDialogTitle>
            <AlertDialogDescription>
              <strong className="text-foreground">
                {companyToDelete?.name}
              </strong>{" "}
              kompaniyasini o'chirmoqchimisiz?
              <br />
              <br />
              Bu amal qaytarilmaydi. Kompaniyaga tegishli barcha vagonlar va
              to'lovlar ham o'chiriladi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>
              Bekor qilish
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isLoading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isLoading ? "O'chirilmoqda..." : "O'chirish"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
