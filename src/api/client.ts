// LocalStorage kalitlari (ma'lumotlar bazasi jadvallari o'rniga)
const KEYS = {
  COMPANIES: "taxta_companies",
  WAGONS: "taxta_wagons",
  PAYMENTS: "taxta_payments",
  LUMBER: "taxta_lumber",
  SALES: "taxta_sales",
  EXPENSES: "taxta_expenses",
  USER: "taxta_user",
  TOKEN: "taxta_token"
};

// Yordamchi funksiyalar
const getStorageData = (key: string): any[] => {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
};

const setStorageData = (key: string, data: any) => {
  localStorage.setItem(key, JSON.stringify(data));
};

// Auth API
export const authApi = {
  login: async (username: string, password: string) => {
    if (username === "admin" && password === "admin") { // Shunchaki misol uchun mock login
      const mockUser = { id: 1, name: "Admin", username: "admin" };
      localStorage.setItem(KEYS.TOKEN, "mock_token_123");
      localStorage.setItem(KEYS.USER, JSON.stringify(mockUser));
      return { token: "mock_token_123", user: mockUser };
    }
    throw new Error("Username yoki parol xato");
  },
  register: async (email: string, password: string, name: string) => {
    const mockUser = { id: Date.now(), name, email };
    localStorage.setItem(KEYS.TOKEN, "mock_token_123");
    localStorage.setItem(KEYS.USER, JSON.stringify(mockUser));
    return { token: "mock_token_123", user: mockUser };
  },
  logout: () => {
    localStorage.removeItem(KEYS.TOKEN);
    localStorage.removeItem(KEYS.USER);
  },
  me: async () => {
    const user = localStorage.getItem(KEYS.USER);
    if (!user) throw new Error("Avtorizatsiyadan o'tilmagan");
    return JSON.parse(user);
  },
};

// Companies API
export const companyApi = {
  getAll: async () => {
    return getStorageData(KEYS.COMPANIES);
  },
  getById: async (id: number) => {
    const companies = getStorageData(KEYS.COMPANIES);
    const company = companies.find((c) => c.id === Number(id));
    if (!company) throw new Error("Kompaniya topilmadi");
    return company;
  },
  create: async (data: any) => {
    const companies = getStorageData(KEYS.COMPANIES);
    const newCompany = { ...data, id: Date.now() }; // Unikal ID yaratish
    companies.push(newCompany);
    setStorageData(KEYS.COMPANIES, companies);
    return newCompany;
  },
  update: async (id: number, data: any) => {
    const companies = getStorageData(KEYS.COMPANIES);
    const index = companies.findIndex((c) => c.id === Number(id));
    if (index === -1) throw new Error("Kompaniya topilmadi");
    companies[index] = { ...companies[index], ...data };
    setStorageData(KEYS.COMPANIES, companies);
    return companies[index];
  },
  delete: async (id: number) => {
    let companies = getStorageData(KEYS.COMPANIES);
    companies = companies.filter((c) => c.id !== Number(id));
    setStorageData(KEYS.COMPANIES, companies);
    return { message: "Kompaniya o'chirildi" };
  },
};

// Wagon API
export const wagonApi = {
  create: async (wagonData: any) => {
    const wagons = getStorageData(KEYS.WAGONS);
    const newWagon = { ...wagonData, id: String(Date.now()) };
    wagons.push(newWagon);
    setStorageData(KEYS.WAGONS, wagons);
    return { message: "Vagon muvaffaqiyatli yaratildi", wagon: newWagon };
  },
  sell: async (id: string, data: { amount: number }) => {
    const wagons = getStorageData(KEYS.WAGONS);
    const index = wagons.findIndex((w) => w.id === id);
    if (index === -1) throw new Error("Vagon topilmadi");
    wagons[index] = { ...wagons[index], soldAmount: (wagons[index].soldAmount || 0) + data.amount };
    setStorageData(KEYS.WAGONS, wagons);
    return wagons[index];
  },
  delete: async (id: string) => {
    let wagons = getStorageData(KEYS.WAGONS);
    wagons = wagons.filter((w) => w.id !== id);
    setStorageData(KEYS.WAGONS, wagons);
    return { message: "Vagon o‘chirildi" };
  },
  update: async (id: string, data: any) => {
    const wagons = getStorageData(KEYS.WAGONS);
    const index = wagons.findIndex((w) => w.id === id);
    if (index === -1) throw new Error("Vagon topilmadi");
    wagons[index] = { ...wagons[index], ...data };
    setStorageData(KEYS.WAGONS, wagons);
    return wagons[index];
  },
};

// Payment API
export const paymentApi = {
  create: async (data: any) => {
    const payments = getStorageData(KEYS.PAYMENTS);
    const newPayment = { ...data, id: String(Date.now()) };
    payments.push(newPayment);
    setStorageData(KEYS.PAYMENTS, payments);
    return newPayment;
  },
  delete: async (id: string) => {
    let payments = getStorageData(KEYS.PAYMENTS);
    payments = payments.filter((p) => p.id !== id);
    setStorageData(KEYS.PAYMENTS, payments);
    return { message: "To'lov o'chirildi" };
  },
};

// Lumber API
export const lumberApi = {
  create: async (data: any) => {
    const lumbers = getStorageData(KEYS.LUMBER);
    const newLumber = { ...data, id: String(Date.now()) };
    lumbers.push(newLumber);
    setStorageData(KEYS.LUMBER, lumbers);
    return newLumber;
  },
  delete: async (id: string) => {
    let lumbers = getStorageData(KEYS.LUMBER);
    lumbers = lumbers.filter((l) => l.id !== id);
    setStorageData(KEYS.LUMBER, lumbers);
    return { message: "O‘chirildi" };
  },
};

// Sales API
export const salesApi = {
  getAll: async () => {
    return getStorageData(KEYS.SALES);
  },
  getById: async (id: string) => {
    const sales = getStorageData(KEYS.SALES);
    const sale = sales.find((s) => s.id === id);
    if (!sale) throw new Error("Sotuv topilmadi");
    return sale;
  },
  create: async (data: any) => {
    const sales = getStorageData(KEYS.SALES);
    const newSale = { ...data, id: String(Date.now()) };
    sales.push(newSale);
    setStorageData(KEYS.SALES, sales);
    return newSale;
  },
  update: async (id: string, data: any) => {
    const sales = getStorageData(KEYS.SALES);
    const index = sales.findIndex((s) => s.id === id);
    if (index === -1) throw new Error("Sotuv topilmadi");
    sales[index] = { ...sales[index], ...data };
    setStorageData(KEYS.SALES, sales);
    return sales[index];
  },
  delete: async (id: string) => {
    let sales = getStorageData(KEYS.SALES);
    sales = sales.filter((s) => s.id !== id);
    setStorageData(KEYS.SALES, sales);
    return { message: "Sotuv o'chirildi" };
  },
  getByWagon: async (wagonId: string) => {
    const sales = getStorageData(KEYS.SALES);
    return sales.filter((s) => s.wagonId === wagonId);
  },
};

// Expenses API
export const expensesApi = {
  create: async (data: any) => {
    const expenses = getStorageData(KEYS.EXPENSES);
    const newExpense = { ...data, id: String(Date.now()) };
    expenses.push(newExpense);
    setStorageData(KEYS.EXPENSES, expenses);
    return newExpense;
  },
};