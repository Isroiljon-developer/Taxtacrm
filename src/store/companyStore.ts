import { create } from "zustand";
import { companyApi, lumberApi, paymentApi, wagonApi } from "@/api/client";

// --- INTERFACES ---
export interface LumberItem {
  id: string;
  sort: string;
  poroda: string;
  vlajnost: string;
  tolshina: number;
  shirina: number;
  dlina: number;
  count: number;
  packCount: number;
  volume: number;
}

export interface Payment {
  id: string;
  date: string;
  time: string;
  amountUSD: number;
  amountUZS: number;
  type: "naqd" | "karta" | "otkazma";
  description?: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  date: string;
  time: string;
  amountUSD: number;
  amountUZS: number;
  description: string;
  createdAt: string;
}

export interface Wagon {
  id: string;
  companyId: number;
  wagonNumber: string;
  date: string;
  totalKuba: number;
  soldKuba: number;
  pricePerKubaUSD: number;
  pricePerKubaUZS: number;
  totalPriceUSD: number;
  totalPriceUZS: number;
  sellPriceUSD?: number;
  sellPriceUZS?: number;
  sort: string;
  packCount: number;
  perPack: number;
  lumberItems: LumberItem[];
  payments: Payment[];
  expenses: Expense[];
  createdAt: string;
}

export interface Company {
  id: number;
  name: string;
  totalKuba: number;
  agreedAmountUSD: number;
  agreedAmountUZS: number;
  perKubaPriceUSD: number;
  description: string;
  payments: Payment[];
  wagons: Wagon[];
  createdAt: string;
}
interface CompanyState {
  companies: Company[];
  activeCompanyId: string | null;
  loadCompanies: () => Promise<void>;
  addCompany: (
    company: Omit<Company, "id" | "payments" | "wagons" | "createdAt">,
  ) => Promise<void>;
  updateCompany: (id: number, updates: Partial<Company>) => Promise<void>;
  deleteCompany: (id: number) => Promise<void>;
  setActiveCompany: (id: string | null) => void;

  // Backend bilan bog'langan sub-metodlar
  addPayment: (
    companyId: number,
    payment: Omit<Payment, "id" | "createdAt">,
  ) => Promise<void>;
  deletePayment: (companyId: number, paymentId: string) => Promise<void>;

  addWagon: (companyId: number, wagon: any) => Promise<any>;
  updateWagon: (
    companyId: number,
    wagonId: string,
    updateData: Partial<Wagon>,
  ) => Promise<void>;
  deleteWagon: (companyId: number, wagonId: string) => Promise<void>;

  addLumberItem: (
    companyId: number,
    wagonId: string,
    itemData: any,
  ) => Promise<void>;

  addWagonPayment: (
    companyId: number,
    wagonId: string,
    payment: any,
  ) => Promise<void>;
  addWagonExpense: (
    companyId: number,
    wagonId: string,
    expense: any,
  ) => Promise<void>;

  getCompanyById: (id: number) => Company | undefined;
  getCompanyStats: (id: number) => any;
  deleteLumberItem: (
    companyId: number,
    wagonId: string,
    itemId: string,
  ) => Promise<void>;
  sellWagonKuba: (
    companyId: number,
    wagonId: string,
    additionalKuba: number,
    type: string,
  ) => Promise<void>;
}
// --- HELPERS ---
const safeNumber = (value: any): number => {
  const parsed = parseFloat(value);
  return isNaN(parsed) ? 0 : parsed;
};

// --- STORE ---
export const useCompanyStore = create<CompanyState>((set, get) => ({
  companies: [],
  activeCompanyId: null,
  loadCompanies: async () => {
    try {
      const data = await companyApi.getAll();
      const rawCompanies = Array.isArray(data) ? data : data.companies || [];
      set({ companies: rawCompanies });
    } catch (error) {
      console.error("Yuklashda xatolik:", error);
    }
  },

  addCompany: async (companyData) => {
    try {
      await companyApi.create(companyData);

      await get().loadCompanies();
    } catch (error) {
      console.error("Kompaniya qo’shishda xatolik:", error);
      throw error;
    }
  },

  updateCompany: async (id, updates) => {
    try {
      const response = await companyApi.update(id, updates);
      set((state) => ({
        companies: state.companies.map((c) =>
          c.id === id ? { ...c, ...response } : c,
        ),
      }));
    } catch (error) {
      console.error("Yangilashda xatolik:", error);
      throw error;
    }
  },

  deleteCompany: async (id) => {
    try {
      await companyApi.delete(id);
      set((state) => ({
        companies: state.companies.filter((c) => c.id !== id),
      }));
    } catch (error) {
      console.error("O’chirishda xatolik:", error);
      throw error;
    }
  },

  // --- SUB-METODLAR (Backend bilan sinxron) ---

  addPayment: async (companyId, paymentData) => {
    try {
      // 1. Backendga yuboriladigan payload (companyId bilan)
      const payload = {
        ...paymentData,
        companyId: companyId,
      };

      // 2. API orqali POST so'rovi
      const result = await paymentApi.create(payload);

      // Backend { message: "...", payment: {...} } qaytaradi deb hisoblaymiz
      const savedPayment = result.payment;

      // 3. Store-dagi mahalliy holatni yangilash
      set((state) => ({
        companies: state.companies.map((c) =>
          c.id === companyId
            ? { ...c, payments: [...(c.payments || []), savedPayment] }
            : c,
        ),
      }));

      // 4. Statistikani qayta hisoblash uchun kompaniyalarni yangilash
      await get().loadCompanies();
    } catch (error) {
      console.error("Payment API error:", error);
      throw error;
    }
  },

  deletePayment: async (companyId, paymentId) => {
    try {
      // 1. Backenddan o'chirish
      await paymentApi.delete(paymentId);

      // 2. Store-dan o'chirish
      set((state) => ({
        companies: state.companies.map((c) =>
          c.id === companyId
            ? {
                ...c,
                payments: (c.payments || []).filter((p) => p.id !== paymentId),
              }
            : c,
        ),
      }));

      // 3. Balansni yangilash
      await get().loadCompanies();
    } catch (error) {
      console.error("Payment delete error:", error);
    }
  },
  addWagon: async (companyId, wagonData) => {
    try {
      const totalKuba = safeNumber(wagonData.totalKuba);
      const totalPriceUSD = safeNumber(wagonData.totalPriceUSD);

      // 1. Backend kutayotgan formatda payload tayyorlash
      const payload = {
        ...wagonData,
        companyId, // Qaysi kompaniyaga ulanishini bildiradi
        totalKuba,
        totalPriceUSD,
        // Narxni backendda ham hisoblasa bo'ladi, lekin frontendda yuborish aniqlikni oshiradi
        pricePerKubaUSD: totalKuba > 0 ? totalPriceUSD / totalKuba : 0,
        pricePerKubaUZS:
          totalKuba > 0 ? safeNumber(wagonData.totalPriceUZS) / totalKuba : 0,
        soldKuba: 0,
        // Agar vagon bilan birga initial expenses kelsa:
        expenses: wagonData.expenses || [],
      };

      // 2. To'g'ridan-to'g'ri Vagon API-ga POST so'rovi yuborish
      const response = await wagonApi.create(payload);
      const savedWagon = response.wagon;

      set((state) => ({
        companies: state.companies.map((c) =>
          c.id === companyId
            ? {
                ...c,
                wagons: [...(c.wagons || []), savedWagon],
              }
            : c,
        ),
      }));

      await get().loadCompanies();

      return savedWagon;
    } catch (error) {
      console.error("Vagon qo'shishda xato:", error);
      throw error;
    }
  },

  deleteWagon: async (companyId, wagonId) => {
    try {
      // 1. Backend'ga DELETE so'rovini yuborish
      await wagonApi.delete(wagonId);

      // 2. Muvaffaqiyatli bo'lsa, Store'dagi mahalliy holatni yangilash
      set((state) => ({
        companies: state.companies.map((c) =>
          c.id === companyId
            ? {
                ...c,
                wagons: (c.wagons || []).filter((w) => w.id !== wagonId),
              }
            : c,
        ),
      }));

      // 3. Kompaniya statistikasini (balansni) yangilash uchun ma'lumotlarni qayta yuklash
      await get().loadCompanies();
    } catch (error: any) {
      console.error("O'chirishda xatolik:", error.message);
      alert("Vagonni o'chirib bo'lmadi: " + error.message);
    }
  },

  addWagonPayment: async (companyId, wagonId, paymentData) => {
    const company = get().companies.find((c) => c.id === companyId);
    if (!company) return;

    const updatedWagons = company.wagons.map((w) => {
      if (w.id === wagonId) {
        return {
          ...w,
          payments: [
            ...(w.payments || []),
            {
              ...paymentData,
              id: crypto.randomUUID(),
              createdAt: new Date().toISOString(),
            },
          ],
        };
      }
      return w;
    });

    await get().updateCompany(companyId, { wagons: updatedWagons });
  },

  addWagonExpense: async (companyId, wagonId, expenseData) => {
    const company = get().companies.find((c) => c.id === companyId);
    if (!company) return;

    const updatedWagons = company.wagons.map((w) => {
      if (w.id === wagonId) {
        return {
          ...w,
          expenses: [
            ...(w.expenses || []),
            {
              ...expenseData,
              id: crypto.randomUUID(),
              createdAt: new Date().toISOString(),
            },
          ],
        };
      }
      return w;
    });

    await get().updateCompany(companyId, { wagons: updatedWagons });
  },

  setActiveCompany: (id) => set({ activeCompanyId: id }),
  getCompanyById: (id) => get().companies.find((c) => c.id === id),

  getCompanyStats: (id) => {
    const company = get().companies.find((c) => c.id === id);
    if (!company) {
      return {
        totalBoughtKuba: 0,
        totalPaidSumUSD: 0,
        totalPaidSumUZS: 0,
        totalWagonSumUSD: 0,
        totalWagonSumUZS: 0,
        remainingKuba: 0,
        remainingSumUSD: 0,
        remainingSumUZS: 0,
        agreedAmountUSD: 0,
        agreedAmountUZS: 0,
        status: "inProgress" as const,
      };
    }

    const agreedAmountUSD = safeNumber(
      company.perKubaPriceUSD * company.totalKuba,
    );
    const agreedAmountUZS = safeNumber(company.agreedAmountUZS);

    const totalBoughtKuba = company.wagons.reduce(
      (sum, w) => sum + safeNumber(w.totalKuba),
      0,
    );
    const totalPaidSumUSD = company.payments.reduce(
      (sum, p) => sum + safeNumber(p?.amountUSD),
      0,
    );
    const totalPaidSumUZS = company.payments.reduce(
      (sum, p) => sum + safeNumber(p?.amountUZS),
      0,
    );
    const totalWagonSumUSD = company.wagons.reduce(
      (sum, w) => sum + safeNumber(w.totalPriceUSD),
      0,
    );
    const totalWagonSumUZS = company.wagons.reduce(
      (sum, w) => sum + safeNumber(w.totalPriceUZS),
      0,
    );

    const remainingKuba = safeNumber(company.totalKuba) - totalBoughtKuba;
    // Qolgan summa = kelishilgan summa - vagonlar qiymati - to'lovlar
    const remainingSumUSD =
      totalWagonSumUSD - totalPaidSumUSD;
    const remainingSumUZS =
      agreedAmountUZS - totalWagonSumUZS - totalPaidSumUZS;

    let status: "complete" | "weOwe" | "theyOwe" | "inProgress" = "inProgress";

    if (remainingKuba <= 0 && Math.abs(remainingSumUSD) < 0.01) {
      status = "complete";
    } else if (remainingSumUSD > 0.01) {
      status = "theyOwe"; // Kompaniya bizga qarz (vagon berishi kerak)
    } else if (remainingSumUSD < -0.01) {
      status = "weOwe"; // Biz kompaniyaga qarzdormiz
    }

    return {
      totalBoughtKuba,
      totalPaidSumUSD,
      totalPaidSumUZS,
      totalWagonSumUSD,
      totalWagonSumUZS,
      remainingKuba,
      remainingSumUSD,
      remainingSumUZS,
      agreedAmountUSD,
      agreedAmountUZS,
      status,
    };
  },
  // Wagon yangilash
  updateWagon: async (companyId, wagonId, updateData) => {
    try {
      const result = await wagonApi.update(wagonId, updateData);

      set((state) => ({
        companies: state.companies.map((c) =>
          c.id === companyId
            ? {
                ...c,
                wagons: c.wagons.map((w) =>
                  w.id === wagonId ? result.wagon : w,
                ),
              }
            : c,
        ),
      }));
      await get().loadCompanies(); // Balanslarni qayta hisoblash uchun
    } catch (error) {
      console.error(error);
    }
  },
  // useCompanyStore ichiga qo'shing:

  sellWagonKuba: async (companyId, wagonId, additionalKuba, type) => {
    try {
      const amount = type === "sale" ? additionalKuba : -additionalKuba;

      const response = await wagonApi.sell(wagonId, { amount });

      const newSoldKuba =
        response?.wagon?.soldKuba ??
        response?.soldKuba ??
        response?.data?.soldKuba;

      if (newSoldKuba === undefined) {
        throw new Error("Backend soldKuba qaytarmadi");
      }

      set((state) => ({
        companies: state.companies.map((c) =>
          c.id === companyId
            ? {
                ...c,
                wagons: c.wagons.map((w) =>
                  w.id === wagonId ? { ...w, soldKuba: newSoldKuba } : w,
                ),
              }
            : c,
        ),
      }));

      await get().loadCompanies();
    } catch (error) {
      console.error("Sotuvni yangilashda xatolik:", error);
      throw error;
    }
  },
  // LumberItem qo'shish
  addLumberItem: async (companyId, wagonId, itemData) => {
    try {
      const payload = { ...itemData, wagonId };
      const result = await lumberApi.create(payload);

      set((state) => ({
        companies: state.companies.map((c) =>
          c.id === companyId
            ? {
                ...c,
                wagons: c.wagons.map((w) =>
                  w.id === wagonId
                    ? {
                        ...w,
                        lumberItems: [...(w.lumberItems || []), result.item],
                      }
                    : w,
                ),
              }
            : c,
        ),
      }));
    } catch (error) {
      console.error(error);
    }
  },
  deleteLumberItem: async (companyId, wagonId, itemId) => {
    try {
      // 1. Backenddan o'chirish
      await lumberApi.delete(itemId);

      // 2. Store-dagi lokal holatni yangilash
      set((state) => ({
        companies: state.companies.map((c) =>
          c.id === companyId
            ? {
                ...c,
                wagons: c.wagons.map((w) =>
                  w.id === wagonId
                    ? {
                        ...w,
                        lumberItems: (w.lumberItems || []).filter(
                          (item) => item.id !== itemId,
                        ),
                      }
                    : w,
                ),
              }
            : c,
        ),
      }));

      // Ma'lumotlarni sinxronlash (ixtiyoriy)
      // await get().loadCompanies();
    } catch (error) {
      console.error("Lumber o'chirishda xato:", error);
      alert("O'chirishda xatolik yuz berdi");
    }
  },
}));
