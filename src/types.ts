export interface Category {
  id: string;
  name: string;
  created_at?: string;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  brand: string;
  category_id: string;
  ram: string; // e.g. "12 GB" or "-"
  rom: string; // e.g. "256 GB" or "-"
  screen_size: string; // e.g. "6.8 inch" or "-"
  color: string; // e.g. "Black" or "-"
  purchase_price: number;
  sale_price: number;
  stock: number;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock';
  image_url?: string;
  created_at?: string;
  category?: Category;
  low_stock_threshold?: number;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  email: string;
  company: string;
  created_at?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  created_at?: string;
}

export interface PurchaseItem {
  id?: string;
  purchase_id?: string;
  product_id: string;
  qty: number;
  purchase_price: number;
  sale_price: number;
  total: number;
  product?: Product;
}

export interface Purchase {
  id: string;
  invoice_no: string;
  supplier_id: string;
  purchase_date: string;
  payment_method: string;
  status: 'Paid' | 'Due' | 'Partial';
  notes: string;
  total_amount: number;
  paid_amount: number;
  due_amount: number;
  image_url?: string;
  created_at?: string;
  supplier?: Supplier;
  items?: PurchaseItem[];
}

export interface SaleItem {
  id?: string;
  sale_id?: string;
  product_id: string;
  qty: number;
  sale_price: number;
  total: number;
  product?: Product;
}

export interface Sale {
  id: string;
  invoice_no: string;
  customer_id: string;
  sale_date: string;
  payment_method: string;
  status: 'Paid' | 'Due' | 'Partial';
  notes: string;
  total_amount: number;
  paid_amount: number;
  due_amount: number;
  created_at?: string;
  customer?: Customer;
  items?: SaleItem[];
}

export interface Expense {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: string;
  description: string;
  created_at?: string;
}

export interface Income {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: string;
  description: string;
  created_at?: string;
}

export interface Transaction {
  id: string;
  type: 'Purchase' | 'Sale' | 'Expense' | 'Income';
  reference_no: string;
  party_name: string;
  date: string;
  amount: number;
  status: string;
  image_url?: string;
}

export interface ShopInfo {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  owner_name?: string;
  website?: string;
  created_at?: string;
}

