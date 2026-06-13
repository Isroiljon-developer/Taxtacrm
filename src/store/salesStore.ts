import { create } from "zustand";
import { salesApi } from "@/api/client";

// --- INTERFACES ---
export interface Sale {
  id: string;
  wagonId: string;
  companyId: string;
  date: string;
  soldKuba: number;
  sellPrice: number;
  sellPriceUZS: number;
  buyPrice: number; // ❗ JAMI tannarx
  buyer: string;
  profit: number;
  type: "sale" | "return";
  createdAt: string;
  wagon?: any;
}

interface SalesState {
  sales: Sale[];
  isLoading: boolean;
  loadSales: () => Promise<void>;
  addSale: (sale: Omit<Sale, "id" | "profit" | "createdAt">) => Promise<void>;
  deleteSale: (id: string) => Promise<void>;
  updateSale: (id: string, updates: Partial<Sale>) => Promise<void>;

  getSalesByWagon: (wagonId: string) => Sale[];
  getSalesByCompany: (companyId: string) => Sale[];

  getTotalProfit: () => number;
  getTodayProfit: () => number;
  getMonthProfit: () => number;
  getDailyProfits: (days: number) => { date: string; profit: number }[];
}

// --- HELPERS ---
const safeNumber = (value: any): number => {
  const parsed = parseFloat(value);
  return isNaN(parsed) ? 0 : parsed;
};

// --- STORE ---
export const useSalesStore = create<SalesState>((set, get) => ({
  sales: [],
  isLoading: false,

  loadSales: async () => {
    set({ isLoading: true });
    try {
      const data = await salesApi.getAll();
      set({
        sales: Array.isArray(data) ? data : data.sales || [],
        isLoading: false,
      });
    } catch (error) {
      console.error("Sotuvlarni yuklashda xatolik:", error);
      set({ isLoading: false });
    }
  },

  // ✅ ASOSIY O‘ZGARISH SHU YERDA
  addSale: async (saleData) => {
    try {
      // FOYDA = SOTUV - JAMI TAN NARX
      const profit =
        saleData.type === "return"
          ? -safeNumber(saleData.buyPrice)
          : safeNumber(saleData.sellPrice) - safeNumber(saleData.buyPrice);

      const payload = {
        ...saleData,
        profit,
      };

      const response = await salesApi.create(payload);
      const savedSale = response.sale || response;

      // state ga qo‘shamiz
      set((state) => ({
        sales: [...state.sales, savedSale],
      }));
    } catch (error) {
      console.error("Sotuv qo‘shishda xatolik:", error);
      throw error;
    }
  },

  deleteSale: async (id) => {
    try {
      await salesApi.delete(id);
      set((state) => ({
        sales: state.sales.filter((s) => s.id !== id),
      }));
    } catch (error) {
      console.error("Sotuvni o‘chirishda xatolik:", error);
      throw error;
    }
  },

  updateSale: async (id, updates) => {
    try {
      const response = await salesApi.update(id, updates);
      const updatedSale = response.sale || response;

      set((state) => ({
        sales: state.sales.map((s) =>
          s.id === id ? { ...s, ...updatedSale } : s,
        ),
      }));
    } catch (error) {
      console.error("Yangilashda xatolik:", error);
      throw error;
    }
  },

  getSalesByWagon: (wagonId) => {
    let sales = get().sales;

    return sales.filter((s) => s.wagonId === wagonId);
  },

  getSalesByCompany: (companyId) =>
    get().sales.filter((s) => s.companyId === companyId),

  getTotalProfit: () => {
    const { sales } = get();

    return sales.reduce((total, sale) => {
      const wagon = sale.wagon;
      if (!wagon) return total;

      const saleProfit = safeNumber(sale.profit);

      const wagonExpenses = (wagon.expenses || []).reduce(
        (sum, e) => sum + safeNumber(e.amountUSD),
        0,
      );

      return total + (saleProfit - wagonExpenses);
    }, 0);
  },

  getTodayProfit: () => {
    const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD

    return get().sales.reduce((sum, sale) => {
      if (!sale.date) return sum;

      const saleDate = sale.date.slice(0, 10);
      if (saleDate !== today) return sum;

      const wagon = sale.wagon;
      if (!wagon) return sum;

      const saleProfit = safeNumber(sale.profit);

      const wagonExpenses = (wagon.expenses || []).reduce(
        (sum, e) => sum + safeNumber(e.amountUSD),
        0,
      );

      return sum + (saleProfit - wagonExpenses);
    }, 0);
  },
  getMonthProfit: () => {
    const now = new Date();
    const monthStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      1,
      0,
      0,
      0,
      0,
    );

    return get().sales.reduce((sum, sale) => {
      if (!sale.createdAt) return sum;

      const saleDate = new Date(sale.createdAt);
      if (saleDate < monthStart) return sum;

      const wagon = sale.wagon;
      if (!wagon) return sum;

      const saleProfit = safeNumber(sale.profit);

      const wagonExpenses = (wagon.expenses || []).reduce(
        (sum, e) => sum + safeNumber(e.amountUSD),
        0,
      );

      return sum + (saleProfit - wagonExpenses);
    }, 0);
  },

  getDailyProfits: (days: number) => {
    const sales = get().sales;

    const result: { date: string; profit: number }[] = [];

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - i);

      const dateKey = date.toLocaleDateString("en-CA"); // YYYY-MM-DD

      const dayProfit = sales.reduce((sum, sale) => {
        const saleDate = sale.date?.slice(0, 10);
        return saleDate === dateKey ? sum + safeNumber(sale.profit) : sum;
      }, 0);

      result.push({ date: dateKey, profit: dayProfit });
    }

    return result;
  },
}));
