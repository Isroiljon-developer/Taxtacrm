import { useState } from "react";
import {
  Download,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  DollarSign,
  Calculator,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  useCompanyStore,
  Wagon,
  LumberItem,
  Company,
} from "@/store/companyStore";
import { useSalesStore } from "@/store/salesStore";
import { formatDate, formatKuba, formatCurrencyUSD } from "@/utils/formatters";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface WagonDetailModalProps {
  wagon: Wagon;
  company: Company;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  showPaymentExpenseButtons?: boolean;
}

export default function WagonDetailModal({
  wagon,
  company,
  open,
  onOpenChange,
  showPaymentExpenseButtons = true,
}: WagonDetailModalProps) {
  const {
    addLumberItem,
    deleteLumberItem,
    updateWagon,
    addWagonPayment,
    addWagonExpense,
  } = useCompanyStore();
  const { addSale } = useSalesStore();

  const [showAddForm, setShowAddForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showPaymentForm, setShowPaymentForm] = useState(false); // For tracking payments
  const [showExpenseForm, setShowExpenseForm] = useState(false); // For tracking expenses
  const [showSellForm, setShowSellForm] = useState(false); // For selling the wagon
  const [showReceipts, setShowReceipts] = useState(false); // For showing/hiding receipts
  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    currency: "USD",
    description: "",
  });
  const [expenseForm, setExpenseForm] = useState({
    amount: "",
    description: "",
  });
  const [sellForm, setSellForm] = useState({
    sellPrice: "",
    sellPriceUZS: "",
    buyer: "",
  });
  const [editForm, setEditForm] = useState({
    wagonNumber: wagon.wagonNumber,
    date: wagon.date,
    totalKuba: wagon.totalKuba.toString(),
    totalPriceUSD: (
      wagon.totalPriceUSD || wagon.totalKuba * wagon.pricePerKubaUSD
    ).toString(),
    totalPriceUZS: (
      wagon.totalPriceUZS || wagon.totalKuba * wagon.pricePerKubaUZS
    ).toString(),
    sort: wagon.sort,
    packCount: wagon.packCount.toString(),
    perPack: wagon.perPack.toString(),
  });
  const [itemForm, setItemForm] = useState({
    sort: "A",
    poroda: "Sosna",
    vlajnost: "GR",
    tolshina: "",
    shirina: "",
    dlina: "",
    count: "",
    packCount: "",
  });

  const isSold = wagon.soldKuba >= wagon.totalKuba;
  const lumberItems = wagon.lumberItems || [];
  // Calculate total paid for the company, not per wagon
  const totalPaid = wagon?.payments
    ? wagon?.payments?.reduce(
        (sum, payment) => sum + (payment?.amountUSD || 0),
        0,
      )
    : 0;
  const totalExpenses = wagon?.expenses
    ? wagon?.expenses?.reduce(
        (sum, expense) => sum + (expense?.amountUSD || 0),
        0,
      )
    : 0;

  // Calculate total cost including base cost and all expenses
  const totalCostWithExpenses =
    wagon.totalKuba * wagon.pricePerKubaUSD + totalExpenses;

  // Calculate totals
  const totalCount = lumberItems?.reduce((sum, item) => sum + item?.count, 0);
  const totalVolume = Number(
    lumberItems?.reduce((sum, item) => sum + item?.volume, 0),
  );

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const tolshina = parseFloat(itemForm.tolshina) || 0;
    const shirina = parseFloat(itemForm.shirina) || 0;
    const dlina = parseFloat(itemForm.dlina) || 0;
    const count = parseInt(itemForm.count) || 0;
    const packCount = parseInt(itemForm.packCount) || 0;

    const volume = (tolshina / 1000) * (shirina / 1000) * dlina * count;

    addLumberItem(company.id, wagon.id, {
      sort: itemForm.sort,
      poroda: itemForm.poroda,
      vlajnost: itemForm.vlajnost,
      tolshina,
      shirina,
      dlina,
      count,
      packCount,
      volume,
    });

    setItemForm({
      sort: "A",
      poroda: "Sosna",
      vlajnost: "GR",
      tolshina: "",
      shirina: "",
      dlina: "",
      count: "",
      packCount: "",
    });
    setShowAddForm(false);
  };

  const handleAddPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const amountUSD = parseFloat(paymentForm.amount) || 0;

    // Create a payment record with current timestamp
    const paymentData = {
      date: new Date().toISOString().split("T")[0],
      time: new Date().toTimeString().substring(0, 5),
      amountUSD,
      amountUZS: amountUSD * 12000, // approximate conversion rate
      type: "naqd" as const,
      description: paymentForm.description,
    };

    // Add payment to the specific wagon
    addWagonPayment(company.id, wagon.id, paymentData);

    setPaymentForm({ amount: "", currency: "USD", description: "" });
    setShowPaymentForm(false);
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amountUSD = parseFloat(expenseForm.amount) || 0;

    // Validate amount
    if (amountUSD <= 0) {
      alert("Xato: Chiqim miqdorini to'g'ri kiriting!");
      return;
    }

    // Create an expense record with current timestamp
    const expenseData = {
      date: new Date().toISOString().split("T")[0],
      time: new Date().toTimeString().substring(0, 5),
      amountUSD,
      amountUZS: amountUSD * 12000, // approximate conversion rate
      description: expenseForm.description,
    };

    // Add expense to the specific wagon
    addWagonExpense(company.id, wagon.id, expenseData);

    setExpenseForm({ amount: "", description: "" });
    setShowExpenseForm(false);
  };

  const handleSellWagon = (e: React.FormEvent) => {
    e.preventDefault();
    const sellPriceUSD = parseFloat(sellForm.sellPrice) || 0;
    const sellPriceUZS = parseFloat(sellForm.sellPriceUZS) || 0;

    updateWagon(company.id, wagon.id, {
      soldKuba: wagon.totalKuba,
      sellPriceUSD,
      sellPriceUZS,
    });

    addSale({
      wagonId: wagon.id,
      companyId: `${company.id}`,
      date: new Date().toISOString().split("T")[0],
      soldKuba: wagon.totalKuba - wagon.soldKuba,
      sellPrice: sellPriceUSD,
      sellPriceUZS,
      buyPrice: wagon.pricePerKubaUSD,
      buyer: sellForm.buyer,
      type: "sale",
    });

    setShowSellForm(false);
    // Show profit calculation
    const buyPriceTotal = wagon.totalKuba * wagon.pricePerKubaUSD;
    const sellPriceTotal = wagon.totalKuba * sellPriceUSD;
    const profit = sellPriceTotal - buyPriceTotal;
    alert(`Vagon sotingizda ${profit.toFixed(2)} USD foyda odingiz!`);
  };

  const handleSaveEdit = () => {
    const totalKuba = parseFloat(editForm.totalKuba) || 0;
    const totalPriceUSD = parseFloat(editForm.totalPriceUSD) || 0;
    const totalPriceUZS = parseFloat(editForm.totalPriceUZS) || 0;

    updateWagon(company.id, wagon.id, {
      wagonNumber: editForm.wagonNumber,
      date: editForm.date,
      totalKuba,
      totalPriceUSD,
      totalPriceUZS,
      pricePerKubaUSD: totalKuba > 0 ? totalPriceUSD / totalKuba : 0,
      pricePerKubaUZS: totalKuba > 0 ? totalPriceUZS / totalKuba : 0,
      sort: editForm.sort,
      packCount: parseInt(editForm.packCount) || 0,
      perPack: parseInt(editForm.perPack) || 0,
    });
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditForm({
      wagonNumber: wagon.wagonNumber,
      date: wagon.date,
      totalKuba: wagon.totalKuba.toString(),
      totalPriceUSD: (
        wagon.totalPriceUSD || wagon.totalKuba * wagon.pricePerKubaUSD
      ).toString(),
      totalPriceUZS: (
        wagon.totalPriceUZS || wagon.totalKuba * wagon.pricePerKubaUZS
      ).toString(),
      sort: wagon.sort,
      packCount: wagon.packCount.toString(),
      perPack: wagon.perPack.toString(),
    });
    setIsEditing(false);
  };

  const handleExportPDF = () => {
    const doc = new jsPDF();

    doc.setFontSize(14);
    doc.text(`(${company.name.charAt(0)}) ${company.name}`, 14, 20);
    doc.text(`Vagon № ${wagon.wagonNumber}`, 105, 20, { align: "center" });
    doc.text(formatDate(wagon.date) + " y", 196, 20, { align: "right" });

    const tableData = lumberItems.map((item, index) => [
      index + 1,
      item.sort,
      item.poroda,
      item.vlajnost,
      item.tolshina,
      item.shirina,
      item.dlina.toFixed(1),
      item.count,
      item.packCount,
      item.volume.toFixed(3),
    ]);

    autoTable(doc, {
      head: [
        [
          "№",
          "сорт",
          "порода",
          "Влажность",
          "Толщина,мм",
          "Ширина,мм",
          "Длина м",
          "кол-во,шт",
          "пачка",
          "Объем м3",
        ],
      ],
      body: tableData.concat([
        [
          "",
          "",
          "",
          "",
          "",
          "",
          "Жами",
          totalCount.toString(),
          "",
          totalVolume.toFixed(3),
        ],
      ]),
      startY: 30,
      styles: {
        fontSize: 10,
        cellPadding: 3,
      },
      headStyles: {
        fillColor: [240, 240, 240],
        textColor: [0, 0, 0],
        fontStyle: "bold",
      },
    });

    doc.save(`${company.name}_Vagon_${wagon.wagonNumber}.pdf`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <DialogTitle
                className={cn("text-xl", isSold && "text-destructive")}
              >
                Vagon № {wagon.wagonNumber}
              </DialogTitle>
              {isSold && (
                <span className="bg-destructive/10 text-destructive px-3 py-1 rounded-full text-sm font-medium">
                  Sotilgan
                </span>
              )}
            </div>
            {!isEditing ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEditing(true)}
              >
                <Edit2 className="w-4 h-4 mr-2" />
                Tahrirlash
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleCancelEdit}>
                  <X className="w-4 h-4 mr-2" />
                  Bekor qilish
                </Button>
                <Button size="sm" onClick={handleSaveEdit}>
                  <Check className="w-4 h-4 mr-2" />
                  Saqlash
                </Button>
              </div>
            )}
          </div>
          <div className="flex items-center justify-between text-sm text-muted-foreground pt-2">
            <span>
              ({company.name.charAt(0)}) {company.name}
            </span>
            <span>{formatDate(wagon.date)} y</span>
          </div>
        </DialogHeader>

        {/* Edit Form */}
        {isEditing && (
          <div className="bg-muted/50 p-4 rounded-lg space-y-4">
            <h4 className="font-medium">Vagon ma'lumotlarini tahrirlash</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <Label className="text-xs">Vagon raqami</Label>
                <Input
                  value={editForm.wagonNumber}
                  onChange={(e) =>
                    setEditForm({ ...editForm, wagonNumber: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Sana</Label>
                <Input
                  type="date"
                  value={editForm.date}
                  onChange={(e) =>
                    setEditForm({ ...editForm, date: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Jami kuba (m³)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={editForm.totalKuba}
                  onChange={(e) =>
                    setEditForm({ ...editForm, totalKuba: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Sort</Label>
                <Input
                  value={editForm.sort}
                  onChange={(e) =>
                    setEditForm({ ...editForm, sort: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Umumiy summa (USD)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={editForm.totalPriceUSD}
                  onChange={(e) =>
                    setEditForm({ ...editForm, totalPriceUSD: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Umumiy summa (UZS)</Label>
                <Input
                  type="number"
                  value={editForm.totalPriceUZS}
                  onChange={(e) =>
                    setEditForm({ ...editForm, totalPriceUZS: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Pachkalar soni</Label>
                <Input
                  type="number"
                  value={editForm.packCount}
                  onChange={(e) =>
                    setEditForm({ ...editForm, packCount: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Har pachkada</Label>
                <Input
                  type="number"
                  value={editForm.perPack}
                  onChange={(e) =>
                    setEditForm({ ...editForm, perPack: e.target.value })
                  }
                />
              </div>
            </div>
          </div>
        )}

        {/* Wagon Info Summary */}
        {!isEditing && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-muted/30 p-4 rounded-lg">
            <div>
              <p className="text-xs text-muted-foreground">Jami kuba</p>
              <p className="font-medium">{formatKuba(wagon.totalKuba)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Sotilgan</p>
              <p className="font-medium">{formatKuba(wagon.soldKuba)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Sort</p>
              <p className="font-medium">
                {wagon.sort || lumberItems[0]?.sort || "-"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">
                Sotish narxi (USD/m³)
              </p>
              <p className="font-medium">
                {new Intl.NumberFormat("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }).format(Number(wagon?.sellPriceUSD || 0))}
              </p>
            </div>
          </div>
        )}

        {/* Payment Summary */}
        {!isEditing && !isSold && showPaymentExpenseButtons && (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-4 bg-blue-50 p-4 rounded-lg">
            <div>
              <p className="text-xs text-muted-foreground">Sotib olish narxi</p>
              <p className="font-medium">
                ${(wagon.totalKuba * wagon.pricePerKubaUSD).toFixed(2)} USD
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">To'langan</p>
              <p className="font-medium">${totalPaid.toFixed(2)} USD</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Chiqimlar</p>
              <p className="font-medium">${totalExpenses.toFixed(2)} USD</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Qolgan to'lov</p>
              <p className="font-medium">
                $
                {(wagon.totalKuba * wagon.pricePerKubaUSD - totalPaid).toFixed(
                  2,
                )}{" "}
                USD
              </p>
            </div>
          </div>
        )}

        {/* Receipts Section - Hidden by default */}
        {!isEditing && showPaymentExpenseButtons && (
          <div className="mt-4 border rounded-lg overflow-hidden">
            <div className="flex justify-between items-center bg-gray-50 p-3">
              <h3 className="font-medium">Rasxodlar (To'lovlar)</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowReceipts(!showReceipts)}
                className="h-8 w-8 p-0"
              >
                {showReceipts ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </Button>
            </div>

            {showReceipts && (
              <div className="p-4">
                {/* Show total purchase cost at the beginning of the expense section */}
                <div className="mb-4 bg-blue-50 p-3 rounded-lg">
                  <div className="flex justify-between font-medium">
                    <span>Vagon shuncha summaga tushdi:</span>
                    <span>
                      ${(wagon.totalKuba * wagon.pricePerKubaUSD).toFixed(2)}{" "}
                      USD
                    </span>
                  </div>
                  <div className="flex justify-between text-sm mt-1">
                    <span>
                      (Jami {wagon.totalKuba.toFixed(2)} m³ x $
                      {wagon.pricePerKubaUSD.toFixed(2)} USD/m³)
                    </span>
                  </div>

                  {/* Include expenses/rashod in the total */}
                  {wagon.expenses && wagon.expenses.length > 0 && (
                    <div className="flex justify-between text-sm mt-2 pt-2 border-t">
                      <span>Chiqimlar (Rashodlar):</span>
                      <span>+${totalExpenses.toFixed(2)} USD</span>
                    </div>
                  )}

                  <div className="flex justify-between font-semibold mt-2 pt-2 border-t">
                    <span>Jami umumiy xarajat:</span>
                    <span>${totalCostWithExpenses.toFixed(2)} USD</span>
                  </div>
                </div>

                {/* Show expense list */}
                {wagon.expenses && wagon.expenses.length > 0 && (
                  <div className="mb-4 bg-muted p-3 rounded-lg">
                    <h5 className="font-medium mb-2">Rasxodlar ro'yxati:</h5>
                    <div className="space-y-1 max-h-40 overflow-y-auto">
                      {wagon.expenses.map((expense, index) => (
                        <div
                          key={`expense-${index}`}
                          className="flex justify-between text-sm"
                        >
                          <span>
                            {expense.description || `Chiqim ${index + 1}`}
                          </span>
                          <span>${expense?.amountUSD?.toFixed(2)} USD</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mb-4">
                  <h4 className="font-medium mb-2">To'lovlar</h4>
                  {wagon.payments && wagon.payments.length > 0 ? (
                    <div className="space-y-2">
                      {wagon.payments.slice(0, 10).map((payment, index) => (
                        <div
                          key={`payment-${index}`}
                          className="flex justify-between text-sm p-2 bg-blue-50 rounded"
                        >
                          <span>
                            {payment.description || `To'lov ${index + 1}`}
                          </span>
                          <span>${payment?.amountUSD?.toFixed(2)} USD</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground py-2">
                      Hali to'lov qo'shilmagan
                    </p>
                  )}
                </div>

                <div>
                  <h4 className="font-medium mb-2">Chiqimlar (Rasxodlar)</h4>
                  {wagon.expenses && wagon.expenses.length > 0 ? (
                    <div className="space-y-2">
                      {wagon.expenses.slice(0, 10).map((expense, index) => (
                        <div
                          key={`expense-${index}`}
                          className="flex justify-between text-sm p-2 bg-red-50 rounded"
                        >
                          <span>
                            {expense.description ||
                              `Chiqim sababi ${index + 1}`}
                          </span>
                          <span>${expense?.amountUSD?.toFixed(2)} USD</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground py-2">
                      Hali chiqim qo'shilmagan
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Lumber Items Table */}
        <div className="mt-4">
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="w-12 text-center">№</TableHead>
                  <TableHead className="text-center">сорт</TableHead>
                  <TableHead className="text-center">порода</TableHead>
                  <TableHead className="text-center">Влажность</TableHead>
                  <TableHead className="text-center">Толщина,мм</TableHead>
                  <TableHead className="text-center">Ширина,мм</TableHead>
                  <TableHead className="text-center">Длина м</TableHead>
                  <TableHead className="text-center">кол-во,шт</TableHead>
                  <TableHead className="text-center">пачка</TableHead>
                  <TableHead className="text-center">Объем м3</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lumberItems.map((item, index) => (
                  <>
                    <TableRow key={item.id}>
                      <TableCell className="text-center">{index + 1}</TableCell>
                      <TableCell className="text-center">{item?.sort}</TableCell>
                      <TableCell className="text-center">
                        {item?.poroda}
                      </TableCell>
                      <TableCell className="text-center">
                        {item?.vlajnost}
                      </TableCell>
                      <TableCell className="text-center">
                        {item?.tolshina}
                      </TableCell>
                      <TableCell className="text-center">
                        {item?.shirina}
                      </TableCell>
                      <TableCell className="text-center">
                        {Number(item?.dlina || 0).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-center">
                        {item?.count}
                      </TableCell>
                      <TableCell className="text-center">
                        {item?.packCount}
                      </TableCell>
                      <TableCell className="text-center">
                        {/* {item.volume.toFixed(3)} */}
                        {Number(item?.volume || 0).toFixed(3)}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() =>
                            deleteLumberItem(company.id, wagon.id, item.id)
                          }
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                    <TableRow key={`${item.id}-sub`} className="bg-muted/30">
                      <TableCell colSpan={7}></TableCell>
                      <TableCell className="text-center font-medium">
                        {item.count}
                      </TableCell>
                      <TableCell className="text-center font-medium">
                        {item.packCount}
                      </TableCell>
                      <TableCell className="text-center font-medium">
                        {Number(item.volume || 0).toFixed(3)}
                      </TableCell>
                      <TableCell></TableCell>
                    </TableRow>
                  </>
                ))}

                {lumberItems.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={11}
                      className="text-center py-8 text-muted-foreground"
                    >
                      Hali ma'lumot qo'shilmagan
                    </TableCell>
                  </TableRow>
                )}

                {/* Total Row */}
                {lumberItems.length > 0 && (
                  <TableRow className="bg-muted font-bold">
                    <TableCell colSpan={4} className="text-center">
                      Жами
                    </TableCell>
                    <TableCell colSpan={3}></TableCell>
                    <TableCell className="text-center">{totalCount}</TableCell>
                    <TableCell className="text-center">
                      {wagon.packCount || 0}
                    </TableCell>
                    <TableCell className="text-center">
                      {totalVolume.toFixed(3)}
                    </TableCell>
                    <TableCell></TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Add Item Form */}
        {showAddForm && (
          <div className="mt-4 p-4 border rounded-lg bg-muted/50">
            <form onSubmit={handleAddItem} className="space-y-4">
              <div className="grid grid-cols-8 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Сорт</Label>
                  <Input
                    value={itemForm.sort}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, sort: e.target.value })
                    }
                    placeholder="A"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Порода</Label>
                  <Input
                    value={itemForm.poroda}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, poroda: e.target.value })
                    }
                    placeholder="Sosna"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Влажность</Label>
                  <Input
                    value={itemForm.vlajnost}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, vlajnost: e.target.value })
                    }
                    placeholder="GR"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Толщина (мм)</Label>
                  <Input
                    type="number"
                    value={itemForm.tolshina}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, tolshina: e.target.value })
                    }
                    placeholder="17"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Ширина (мм)</Label>
                  <Input
                    type="number"
                    value={itemForm.shirina}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, shirina: e.target.value })
                    }
                    placeholder="80"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Длина (м)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={itemForm.dlina}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, dlina: e.target.value })
                    }
                    placeholder="4.0"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Кол-во</Label>
                  <Input
                    type="number"
                    value={itemForm.count}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, count: e.target.value })
                    }
                    placeholder="1122"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Пачка</Label>
                  <Input
                    type="number"
                    value={itemForm.packCount}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, packCount: e.target.value })
                    }
                    placeholder="10"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button type="submit" size="sm">
                  Qo'shish
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAddForm(false)}
                >
                  Bekor qilish
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Payment Form */}
        {showPaymentForm && (
          <div className="mt-4 p-4 border rounded-lg bg-blue-50">
            <form onSubmit={handleAddPayment} className="space-y-4">
              <h4 className="font-medium">To'lov qo'shish</h4>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs">Summa</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={paymentForm.amount}
                    onChange={(e) =>
                      setPaymentForm({ ...paymentForm, amount: e.target.value })
                    }
                    placeholder="1000"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Valyuta</Label>
                  <select
                    value={paymentForm.currency}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        currency: e.target.value,
                      })
                    }
                    className="w-full p-2 border rounded-md text-sm"
                  >
                    <option value="USD">USD</option>
                    <option value="UZS">UZS</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Tavsif</Label>
                  <Input
                    value={paymentForm.description}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        description: e.target.value,
                      })
                    }
                    placeholder="To'lov sababi"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button type="submit" size="sm">
                  Qo'shish
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowPaymentForm(false)}
                >
                  Bekor qilish
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Expense Form */}
        {showExpenseForm && (
          <div className="mt-4 p-4 border rounded-lg bg-red-50">
            <form onSubmit={handleAddExpense} className="space-y-4">
              <h4 className="font-medium">Chiqim qo'shish</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs">Summa (USD)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={expenseForm.amount}
                    onChange={(e) =>
                      setExpenseForm({ ...expenseForm, amount: e.target.value })
                    }
                    placeholder="100"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Tavsif</Label>
                  <Input
                    value={expenseForm.description}
                    onChange={(e) =>
                      setExpenseForm({
                        ...expenseForm,
                        description: e.target.value,
                      })
                    }
                    placeholder="Chiqim sababi"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button type="submit" size="sm">
                  Qo'shish
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowExpenseForm(false)}
                >
                  Bekor qilish
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Sell Form */}
        {showSellForm && (
          <div className="mt-4 p-4 border rounded-lg bg-green-50">
            <form onSubmit={handleSellWagon} className="space-y-4">
              <h4 className="font-medium">Vagonni sotish</h4>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs">Sotish narxi (USD/m³)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={sellForm.sellPrice}
                    onChange={(e) =>
                      setSellForm({ ...sellForm, sellPrice: e.target.value })
                    }
                    placeholder="24000"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Sotish narxi (UZS/m³)</Label>
                  <Input
                    type="number"
                    value={sellForm.sellPriceUZS}
                    onChange={(e) =>
                      setSellForm({ ...sellForm, sellPriceUZS: e.target.value })
                    }
                    placeholder="280000000"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Sotuvchi</Label>
                  <Input
                    value={sellForm.buyer}
                    onChange={(e) =>
                      setSellForm({ ...sellForm, buyer: e.target.value })
                    }
                    placeholder="Xaridor nomi"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button type="submit" size="sm">
                  Sotish
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowSellForm(false)}
                >
                  Bekor qilish
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t">
          <Button
            variant="outline"
            onClick={() => setShowAddForm(true)}
            disabled={showAddForm}
          >
            <Plus className="w-4 h-4 mr-2" />
            Qo'shish
          </Button>
          {showPaymentExpenseButtons && (
            <>
              <Button
                variant="outline"
                onClick={() => setShowPaymentForm(true)}
                disabled={showPaymentForm}
              >
                <DollarSign className="w-4 h-4 mr-2" />
                To'lov qo'shish
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowExpenseForm(true)}
                disabled={showExpenseForm}
              >
                <DollarSign className="w-4 h-4 mr-2" />
                Chiqim qo'shish
              </Button>
            </>
          )}
          <Button
            variant="outline"
            onClick={() => setShowSellForm(true)}
            disabled={showSellForm || isSold}
            className={isSold ? "opacity-50 cursor-not-allowed" : ""}
          >
            <Calculator className="w-4 h-4 mr-2" />
            Rashod (Sotish)
          </Button>
          <Button
            variant="outline"
            onClick={handleExportPDF}
            disabled={lumberItems.length === 0}
          >
            <Download className="w-4 h-4 mr-2" />
            PDF yuklash
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
