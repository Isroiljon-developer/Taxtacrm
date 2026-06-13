import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Package,
  CreditCard,
  Building2,
  ChevronRight,
  Clock,
  PlusCircle,
} from "lucide-react";
import { useCompanyStore, Payment, Wagon } from "@/store/companyStore";
import {
  formatCurrencyUSD,
  formatCurrencyUZS,
  formatKuba,
  formatDate,
  formatDateTime,
  getStatusLabel,
  getPaymentTypeLabel,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { expensesApi } from "@/api/client";

export default function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    getCompanyById,
    getCompanyStats,
    loadCompanies,
    addPayment,
    deletePayment,
    addWagon,
    deleteWagon,
    setActiveCompany,
  } = useCompanyStore();

  const [paymentModal, setPaymentModal] = useState(false);
  const [wagonModal, setWagonModal] = useState(false);
  const [wagonToDelete, setWagonToDelete] = useState<Wagon | null>(null);

  const [paymentForm, setPaymentForm] = useState({
    date: new Date().toISOString().split("T")[0],
    time: new Date().toLocaleTimeString("uz-UZ", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    amountUSD: "",
    amountUZS: "",
    type: "naqd" as Payment["type"],
  });

  const [wagonForm, setWagonForm] = useState({
    wagonNumber: "",
    date: new Date().toISOString().split("T")[0],
    totalKuba: "",
    totalPriceUSD: "",
    totalPriceUZS: "",
    sort: "",
    packCount: "",
    perPack: "",
  });

  const [initialExpenseForm, setInitialExpenseForm] = useState({
    amount: "",
    description: "",
  });

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [selectedWagon, setSelectedWagon] = useState<Wagon | null>(null);

  const [expenseForm, setExpenseForm] = useState({
    amountUSD: "",
    description: "",
  });

  const [expenses, setExpenses] = useState<
    { amountUSD: number; description: string }[]
  >([]);

  const handleAddExpenseToList = (e: React.FormEvent) => {
    e.preventDefault();

    const amount = parseFloat(expenseForm.amountUSD);
    if (!amount || amount <= 0) {
      alert("Chiqim summasini kiriting");
      return;
    }

    setExpenses((prev) => [
      ...prev,
      {
        amountUSD: amount,
        description: expenseForm.description,
      },
    ]);

    setExpenseForm({ amountUSD: "", description: "" });
  };

  const totalExpenseUSD = expenses.reduce((sum, exp) => sum + exp.amountUSD, 0);

  const [initialExpenses, setInitialExpenses] = useState<
    Array<{ amount: string; description: string }>
  >([]);
  const [showInitialExpenseForm, setShowInitialExpenseForm] = useState(false);

  // Removed lumber items since we now use direct kuba input

  const handleDeleteWagon = async () => {
    if (wagonToDelete && company) {
      try {
        await deleteWagon(company.id, wagonToDelete.id);
        setWagonToDelete(null);
        // O'chirilgandan so'ng statistikani yangilash uchun loadCompanies() ni store ichida chaqirgan ma'qul
      } catch (error) {
        console.error("Vagonni o'chirishda xato:", error);
      }
    }
  };

  useEffect(() => {
    loadCompanies();
    if (id) {
      setActiveCompany(id);
    }
  }, [id]);

  const company = id ? getCompanyById(+id) : undefined;
  const stats = id ? getCompanyStats(+id) : undefined;

  if (!company || !stats) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground">Kompaniya topilmadi</p>
        <Button
          variant="outline"
          className="mt-4"
          onClick={() => navigate("/companies")}
        >
          Orqaga
        </Button>
      </div>
    );
  }

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentForm?.amountUSD || !company) return;

    try {
      await addPayment(company.id, {
        date: paymentForm.date,
        time: paymentForm.time,
        amountUSD: parseFloat(paymentForm?.amountUSD),
        amountUZS: parseFloat(paymentForm?.amountUZS) || 0,
        type: paymentForm.type,
      });

      // Forma tozalash
      setPaymentForm({
        date: new Date().toISOString().split("T")[0],
        time: new Date().toLocaleTimeString("uz-UZ", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        amountUSD: "",
        amountUZS: "",
        type: "naqd",
      });
      setPaymentModal(false);
    } catch (error) {
      console.error("To'lov saqlashda xato:", error);
    } finally {
    }
  };

  // No need for lumber items calculation anymore

  const handleAddWagon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;

    const priceUSD = parseFloat(wagonForm.totalPriceUSD);
    const totalKuba = parseFloat(wagonForm.totalKuba);

    if (!totalKuba || totalKuba <= 0) return alert("Jami kubasini kiriting!");
    if (!priceUSD || priceUSD <= 0) return alert("Vagon summasini kiriting!");

    const newWagon = {
      wagonNumber: wagonForm.wagonNumber,
      date: wagonForm.date,
      totalKuba: totalKuba,
      totalPriceUSD: priceUSD,
      totalPriceUZS: parseFloat(wagonForm.totalPriceUZS) || 0,
      sort: wagonForm.sort || "",
      packCount: parseInt(wagonForm.packCount) || 0,
      perPack: parseInt(wagonForm.perPack) || 0,
      // Backendda Wagon bilan birga Expenses'ni ham create qilish mantiqi bo'lishi kerak
      expenses: initialExpenses.map((exp) => ({
        amountUSD: parseFloat(exp.amount),
        description: exp.description,
        date: wagonForm.date,
      })),
    };

    try {
      await addWagon(company.id, newWagon);

      // Formani tozalash
      setWagonForm({
        wagonNumber: "",
        date: new Date().toISOString().split("T")[0],
        totalKuba: "",
        totalPriceUSD: "",
        totalPriceUZS: "",
        sort: "",
        packCount: "",
        perPack: "",
      });
      setInitialExpenses([]);
      setWagonModal(false);
      setShowInitialExpenseForm(false);
    } catch (error) {
      console.error("Vagon saqlashda xato:", error);
    } finally {
    }
  };
  const handleSaveExpenses = async () => {
    if (!selectedWagon || expenses.length === 0) {
      alert("Kamida bitta chiqim qo‘shing");
      return;
    }

    try {
      await expensesApi.create({
        wagonId: selectedWagon.id,
        expenses,
      });

      setExpenses([]);
      setExpenseModalOpen(false);
      setSelectedWagon(null);

      loadCompanies(); // statistikani yangilash
    } catch (err) {
      console.error(err);
      alert("Chiqimlar saqlanmadi");
    }
  };

  const handleRemoveInitialExpense = (index: number) => {
    setInitialExpenses(initialExpenses.filter((_, i) => i !== index));
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWagon) return;

    const amount = parseFloat(expenseForm.amountUSD);
    if (!amount || amount <= 0) {
      alert("Chiqim summasini kiriting");
      return;
    }

    try {
      await expensesApi.create({
        wagonId: selectedWagon.id,
        companyId: company.id,
        amountUSD: amount,
        description: expenseForm.description,
        date: new Date().toISOString().split("T")[0],
      });

      setExpenseForm({ amountUSD: "", description: "" });
      setExpenseModalOpen(false);
      setSelectedWagon(null);

      // agar vagon/kompaniya qayta yuklash kerak bo‘lsa
      loadCompanies();
    } catch (err) {
      console.error(err);
      alert("Chiqim saqlanmadi");
    }
  };

  // Removed lumber item functions since we now use direct kuba input

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/companies")}
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex-1">
          <h1 className="page-header">{company.name}</h1>
          <p className="text-muted-foreground">
            {company.description || "Izoh mavjud emas"}
          </p>
        </div>
        <span
          className={cn(
            "status-badge",
            stats.status === "complete" && "status-badge-success",
            stats.status === "weOwe" && "status-badge-danger",
            stats.status === "theyOwe" && "status-badge-success",
            stats.status === "inProgress" && "status-badge-neutral",
          )}
        >
          {getStatusLabel(stats.status)}
        </span>
      </div>

      {/* Status Banner */}
      {stats.status === "complete" && (
        <div className="bg-success/10 border border-success/20 rounded-xl p-4 text-center">
          <p className="text-success font-medium">
            ✓ Bu kompaniya bilan racho't yopildi!
          </p>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="stat-card">
          <p className="text-sm text-muted-foreground mb-1">Jami summa</p>
          <p className="text-xl font-bold text-primary">
            {formatCurrencyUSD(stats.agreedAmountUSD)}
          </p>
          {/* {stats.agreedAmountUZS > 0 && (
            <p className="text-xs text-muted-foreground">
              {formatCurrencyUZS(stats.agreedAmountUZS)}
            </p>
          )} */}
        </div>
        <div className="stat-card">
          <p className="text-sm text-muted-foreground mb-1">Vagonlar qiymati</p>
          <p className="text-xl font-bold">
            {formatCurrencyUSD(stats.totalWagonSumUSD)}
          </p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-muted-foreground mb-1">To'langan</p>
          <p className="text-xl font-bold text-success">
            {formatCurrencyUSD(stats.totalPaidSumUSD)}
          </p>
        </div>
        <div
          className={cn(
            "stat-card",
            stats.remainingSumUSD > 0 && "stat-card-success",
            stats.remainingSumUSD < 0 && "stat-card-danger",
          )}
        >
          <p className="text-sm text-muted-foreground mb-1">Zavod qarzi</p>
          <p
            className={cn(
              "text-xl font-bold",
              stats.remainingSumUSD > 0 && "text-success",
              stats.remainingSumUSD < 0 && "text-destructive",
            )}
          >
            {formatCurrencyUSD(Math.abs(stats.remainingSumUSD))}
          </p>
          {stats.remainingSumUSD > 0 && (
            <p className="text-xs text-success mt-1">Biz qarzdamiz</p>
          )}
          {stats.remainingSumUSD < 0 && (
            <p className="text-xs text-destructive mt-1">Zavod qarzda</p>
          )}
        </div>
        <div className="stat-card">
          <p className="text-sm text-muted-foreground mb-1">Qolgan kuba</p>
          <p
            className={cn(
              "text-xl font-bold",
              stats.remainingKuba > 0 && "text-warning",
            )}
          >
            {formatKuba(stats.remainingKuba)}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="wagons" className="w-full">
        <TabsList className="w-full justify-start">
          <TabsTrigger value="wagons">
            Vagonlar ({company.wagons.length})
          </TabsTrigger>
          <TabsTrigger value="payments">
            To'lovlar ({company.payments.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="wagons" className="mt-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="section-title">Vagonlar</h3>
            <Button
              onClick={() => setWagonModal(true)}
              disabled={stats.remainingKuba <= 0}
            >
              <Plus className="w-4 h-4 mr-2" />
              Vagon qo'shish
            </Button>
          </div>

          {company.wagons.length === 0 ? (
            <div className="text-center py-12 bg-card rounded-xl border border-border">
              <Package className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
              <p className="text-muted-foreground">Hali vagon qo'shilmagan</p>
            </div>
          ) : (
            <div className="space-y-3">
              {company.wagons.map((wagon) => {
                return (
                  <Link
                    key={wagon.id}
                    to={`/companies/${company.id}/wagons/${wagon.id}`}
                    className="stat-card flex items-center justify-between hover:shadow-lg transition-all group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Package className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{wagon.wagonNumber}</p>
                        <p className="text-sm text-muted-foreground">
                          {wagon.sort} • {formatDate(wagon.date)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <p className="font-medium">
                          {formatKuba(wagon.totalKuba)}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {formatCurrencyUSD(wagon.pricePerKubaUSD)}/m³
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Jami:{" "}
                          {formatCurrencyUSD(
                            wagon.totalKuba * wagon.pricePerKubaUSD +
                              (wagon?.expenses?.length > 0
                                ? wagon?.expenses?.reduce(
                                    (sum, exp) => sum + Number(exp.amountUSD),
                                    0,
                                  )
                                : 0),
                          )}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">
                          Sotilgan
                        </p>
                        <p className="font-medium">
                          {formatKuba(wagon.soldKuba)}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-blue hover:text-blue opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setSelectedWagon(wagon);
                          setExpenseModalOpen(true);
                        }}
                      >
                        <PlusCircle className="w-4 h-4" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setWagonToDelete(wagon);
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                      <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="payments" className="mt-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="section-title">To'lovlar</h3>
            <Button onClick={() => setPaymentModal(true)}>
              <Plus className="w-4 h-4 mr-2" />
              To'lov qo'shish
            </Button>
          </div>

          <div className="mb-4 p-4 bg-muted/50 rounded-xl">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">
                Jami to'langan (USD):
              </span>
              <span className="font-medium text-success">
                {formatCurrencyUSD(stats.totalPaidSumUSD)}
              </span>
            </div>
            {stats.totalPaidSumUZS > 0 && (
              <div className="flex justify-between text-sm mt-1">
                <span className="text-muted-foreground">
                  Jami to'langan (UZS):
                </span>
                <span className="font-medium text-success">
                  {formatCurrencyUZS(stats.totalPaidSumUZS)}
                </span>
              </div>
            )}
          </div>

          {company.payments.length === 0 ? (
            <div className="text-center py-12 bg-card rounded-xl border border-border">
              <CreditCard className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
              <p className="text-muted-foreground">Hali to'lov qilinmagan</p>
            </div>
          ) : (
            <div className="space-y-2">
              {company.payments.map((payment) => (
                <div
                  key={payment?.id}
                  className="stat-card flex items-center justify-between py-3"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                      <CreditCard className="w-5 h-5 text-success" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-success">
                          {formatCurrencyUSD(payment?.amountUSD || 0)}
                        </p>
                        {(payment?.amountUZS || 0) > 0 && (
                          <p className="text-sm text-muted-foreground">
                            + {formatCurrencyUZS(payment?.amountUZS || 0)}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{getPaymentTypeLabel(payment?.type)}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDateTime(payment?.date, payment?.time)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                    onClick={() => deletePayment(company.id, payment?.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Payment Modal */}
      <Dialog open={paymentModal} onOpenChange={setPaymentModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>To'lov qo'shish</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleAddPayment} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Sana</Label>
                <Input
                  type="date"
                  value={paymentForm.date}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, date: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Vaqt</Label>
                <Input
                  type="time"
                  value={paymentForm.time}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, time: e.target.value })
                  }
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Summa (USD) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="1000"
                  value={paymentForm?.amountUSD}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      amountUSD: e.target.value,
                    })
                  }
                  required
                  className="border-primary"
                />
                <p className="text-xs text-muted-foreground">Majburiy</p>
              </div>
              <div className="space-y-2">
                <Label>Summa (UZS)</Label>
                <Input
                  type="number"
                  placeholder="12500000"
                  value={paymentForm?.amountUZS}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      amountUZS: e.target.value,
                    })
                  }
                />
                <p className="text-xs text-muted-foreground">Ixtiyoriy</p>
              </div>
            </div>

            <div className="space-y-2">
              <Label>To'lov turi</Label>
              <Select
                value={paymentForm.type}
                onValueChange={(v) =>
                  setPaymentForm({ ...paymentForm, type: v as Payment["type"] })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="naqd">Naqd</SelectItem>
                  <SelectItem value="karta">Karta</SelectItem>
                  <SelectItem value="otkazma">O'tkazma</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setPaymentModal(false)}
              >
                Bekor qilish
              </Button>
              <Button type="submit" className="flex-1">
                Qo'shish
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Wagon Modal */}
      <Dialog open={wagonModal} onOpenChange={setWagonModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Vagon qo'shish</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleAddWagon} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Vagon raqami</Label>
                <Input
                  placeholder="V-001"
                  value={wagonForm.wagonNumber}
                  onChange={(e) =>
                    setWagonForm({ ...wagonForm, wagonNumber: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Kelgan sana</Label>
                <Input
                  type="date"
                  value={wagonForm.date}
                  onChange={(e) =>
                    setWagonForm({ ...wagonForm, date: e.target.value })
                  }
                  required
                />
              </div>
            </div>

            {/* Jami kubasi */}
            <div className="space-y-2">
              <Label>Jami kubasi (m³) *</Label>
              <Input
                type="number"
                step="0.01"
                placeholder="12.5"
                value={wagonForm.totalKuba}
                onChange={(e) =>
                  setWagonForm({ ...wagonForm, totalKuba: e.target.value })
                }
                required
                className="border-primary"
              />
              <p className="text-xs text-muted-foreground">Majburiy</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Vagon umumiy summasi (USD) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="12880"
                  value={wagonForm.totalPriceUSD}
                  onChange={(e) =>
                    setWagonForm({
                      ...wagonForm,
                      totalPriceUSD: e.target.value,
                    })
                  }
                  required
                  className="border-primary"
                />
                <p className="text-xs text-muted-foreground">Majburiy</p>
              </div>
              <div className="space-y-2">
                <Label>Vagon umumiy summasi (UZS)</Label>
                <Input
                  type="number"
                  placeholder="160000000"
                  value={wagonForm.totalPriceUZS}
                  onChange={(e) =>
                    setWagonForm({
                      ...wagonForm,
                      totalPriceUZS: e.target.value,
                    })
                  }
                />
                <p className="text-xs text-muted-foreground">Ixtiyoriy</p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Initial Expense Form - shown if enabled */}

              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setWagonModal(false)}
                >
                  Bekor qilish
                </Button>
                {/* <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() =>
                    setShowInitialExpenseForm(!showInitialExpenseForm)
                  }
                >
                  {showInitialExpenseForm ? "Yopish" : "Chiqim qo'shish"}
                </Button> */}
                <Button type="submit" className="flex-1">
                  Qo'shish
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Wagon Delete Confirmation */}
      <AlertDialog
        open={!!wagonToDelete}
        onOpenChange={(open) => !open && setWagonToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Vagonni o'chirish</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{wagonToDelete?.wagonNumber}</strong> raqamli vagonni
              o'chirishni xohlaysizmi? Bu amal orqaga qaytarilmaydi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteWagon}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              O'chirish
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={expenseModalOpen} onOpenChange={setExpenseModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Chiqimlar – {selectedWagon?.wagonNumber}</DialogTitle>
          </DialogHeader>

          {/* FORM */}
          <form onSubmit={handleAddExpenseToList} className="space-y-4">
            <div className="space-y-2">
              <Label>Chiqim summasi (USD)</Label>
              <Input
                type="number"
                step="0.01"
                value={expenseForm.amountUSD}
                onChange={(e) =>
                  setExpenseForm({ ...expenseForm, amountUSD: e.target.value })
                }
              />
            </div>

            <div className="space-y-2">
              <Label>Tavsif</Label>
              <Input
                value={expenseForm.description}
                onChange={(e) =>
                  setExpenseForm({
                    ...expenseForm,
                    description: e.target.value,
                  })
                }
              />
            </div>

            <Button type="submit" className="w-full">
              + Ro‘yxatga qo‘shish
            </Button>
          </form>

          {/* EXPENSE LIST */}
          {expenses.length > 0 && (
            <div className="mt-4 border-t pt-3 space-y-2">
              {expenses.map((exp, i) => (
                <div
                  key={i}
                  className="flex justify-between text-sm bg-muted/40 px-3 py-2 rounded"
                >
                  <span>{exp.description || "—"}</span>
                  <span className="font-medium">
                    {formatCurrencyUSD(exp.amountUSD)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* TOTAL */}
          <div className="flex justify-between font-semibold pt-3 border-t mt-4">
            <span>Jami:</span>
            <span className="text-success">
              {formatCurrencyUSD(totalExpenseUSD)}
            </span>
          </div>

          {/* ACTIONS */}
          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setExpenseModalOpen(false)}
            >
              Bekor qilish
            </Button>
            <Button
              className="flex-1"
              onClick={handleSaveExpenses}
              disabled={expenses.length === 0}
            >
              Saqlash
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
