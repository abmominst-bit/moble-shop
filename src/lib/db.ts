import { getSupabaseClient } from './supabase';
import {
  Category,
  Product,
  Supplier,
  Customer,
  Purchase,
  PurchaseItem,
  Sale,
  SaleItem,
  Expense,
  Income,
  Transaction,
  ShopInfo
} from '../types';

// Categories CRUD
export async function fetchCategories(): Promise<Category[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('name', { ascending: true });
  if (error) {
    console.error('Error fetching categories:', error);
    return [];
  }
  return data || [];
}

export async function addCategory(name: string): Promise<Category | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('categories')
    .insert([{ name }])
    .select();
  if (error) {
    console.error('Error adding category:', error);
    throw error;
  }
  return data ? data[0] : null;
}

export async function updateCategory(id: string, name: string): Promise<Category | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('categories')
    .update({ name })
    .eq('id', id)
    .select();
  if (error) {
    console.error('Error updating category:', error);
    throw error;
  }
  return data ? data[0] : null;
}

export async function deleteCategory(id: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', id);
  if (error) {
    console.error('Error deleting category:', error);
    throw error;
  }
  return true;
}

// Products CRUD
export async function fetchProducts(): Promise<Product[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('products')
    .select('*, category:categories(*)')
    .order('name', { ascending: true });
  if (error) {
    console.error('Error fetching products:', error);
    return [];
  }
  return data || [];
}

export async function addProduct(product: Omit<Product, 'id' | 'status'>): Promise<Product | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  // Calculate status
  const threshold = product.low_stock_threshold !== undefined && product.low_stock_threshold !== null ? product.low_stock_threshold : 10;
  let status: 'In Stock' | 'Low Stock' | 'Out of Stock' = 'In Stock';
  if (product.stock <= 0) {
    status = 'Out of Stock';
  } else if (product.stock <= threshold) {
    status = 'Low Stock';
  }

  const insertPayload = { ...product, status };

  try {
    const { data, error } = await supabase
      .from('products')
      .insert([insertPayload])
      .select('*, category:categories(*)');
    if (error) {
      if (error.message && error.message.includes('low_stock_threshold')) {
        const fallbackPayload = { ...insertPayload };
        delete (fallbackPayload as any).low_stock_threshold;
        const { data: retryData, error: retryError } = await supabase
          .from('products')
          .insert([fallbackPayload])
          .select('*, category:categories(*)');
        if (retryError) {
          console.error('Error adding product (retry):', retryError);
          throw retryError;
        }
        return retryData ? retryData[0] : null;
      }
      console.error('Error adding product:', error);
      throw error;
    }
    return data ? data[0] : null;
  } catch (err) {
    console.error('addProduct caught exception:', err);
    throw err;
  }
}

export async function updateProduct(id: string, product: Partial<Product>): Promise<Product | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  // Recalculate status if stock or threshold is being updated
  const updateData = { ...product };
  if (typeof product.stock === 'number' || typeof product.low_stock_threshold === 'number') {
    const stockVal = typeof product.stock === 'number' ? product.stock : 0;
    const threshVal = typeof product.low_stock_threshold === 'number' ? product.low_stock_threshold : 10;
    if (stockVal <= 0) {
      updateData.status = 'Out of Stock';
    } else if (stockVal <= threshVal) {
      updateData.status = 'Low Stock';
    } else {
      updateData.status = 'In Stock';
    }
  }

  // Remove joined relations before updating
  delete updateData.category;
  delete updateData.id;

  try {
    const { data, error } = await supabase
      .from('products')
      .update(updateData)
      .eq('id', id)
      .select('*, category:categories(*)');
    if (error) {
      if (error.message && error.message.includes('low_stock_threshold')) {
        const fallbackUpdate = { ...updateData };
        delete fallbackUpdate.low_stock_threshold;
        const { data: retryData, error: retryError } = await supabase
          .from('products')
          .update(fallbackUpdate)
          .eq('id', id)
          .select('*, category:categories(*)');
        if (retryError) {
          console.error('Error updating product (retry):', retryError);
          throw retryError;
        }
        return retryData ? retryData[0] : null;
      }
      console.error('Error updating product:', error);
      throw error;
    }
    return data ? data[0] : null;
  } catch (err) {
    console.error('updateProduct caught exception:', err);
    throw err;
  }
}

export async function deleteProduct(id: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', id);
  if (error) {
    console.error('Error deleting product:', error);
    throw error;
  }
  return true;
}

// Suppliers CRUD
export async function fetchSuppliers(): Promise<Supplier[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('suppliers')
    .select('*')
    .order('name', { ascending: true });
  if (error) {
    console.error('Error fetching suppliers:', error);
    return [];
  }
  return data || [];
}

export async function addSupplier(supplier: Omit<Supplier, 'id'>): Promise<Supplier | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('suppliers')
    .insert([supplier])
    .select();
  if (error) {
    console.error('Error adding supplier:', error);
    throw error;
  }
  return data ? data[0] : null;
}

export async function updateSupplier(id: string, supplier: Partial<Supplier>): Promise<Supplier | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('suppliers')
    .update(supplier)
    .eq('id', id)
    .select();
  if (error) {
    console.error('Error updating supplier:', error);
    throw error;
  }
  return data ? data[0] : null;
}

export async function deleteSupplier(id: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  const { error } = await supabase
    .from('suppliers')
    .delete()
    .eq('id', id);
  if (error) {
    console.error('Error deleting supplier:', error);
    throw error;
  }
  return true;
}

// Customers CRUD
export async function fetchCustomers(): Promise<Customer[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .order('name', { ascending: true });
  if (error) {
    console.error('Error fetching customers:', error);
    return [];
  }
  return data || [];
}

export async function addCustomer(customer: Omit<Customer, 'id'>): Promise<Customer | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('customers')
    .insert([customer])
    .select();
  if (error) {
    console.error('Error adding customer:', error);
    throw error;
  }
  return data ? data[0] : null;
}

export async function updateCustomer(id: string, customer: Partial<Customer>): Promise<Customer | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('customers')
    .update(customer)
    .eq('id', id)
    .select();
  if (error) {
    console.error('Error updating customer:', error);
    throw error;
  }
  return data ? data[0] : null;
}

export async function deleteCustomer(id: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  const { error } = await supabase
    .from('customers')
    .delete()
    .eq('id', id);
  if (error) {
    console.error('Error deleting customer:', error);
    throw error;
  }
  return true;
}

// Purchases & Purchase Items CRUD
export async function fetchPurchases(): Promise<Purchase[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  
  const { data: purchasesData, error: purchasesError } = await supabase
    .from('purchases')
    .select('*, supplier:suppliers(*)')
    .order('purchase_date', { ascending: false });

  if (purchasesError) {
    console.error('Error fetching purchases:', purchasesError);
    return [];
  }

  const purchases: Purchase[] = [];
  for (const p of purchasesData || []) {
    const { data: itemsData, error: itemsError } = await supabase
      .from('purchase_items')
      .select('*, product:products(*)')
      .eq('purchase_id', p.id);

    // parse fallback notes / image
    let image_url = p.image_url;
    let notes = p.notes;
    if (!image_url && notes && notes.startsWith('[Image Attachment: ')) {
      const match = notes.match(/^\[Image Attachment: ([^\]]+)\]\n([\s\S]*)$/);
      if (match) {
        image_url = match[1];
        notes = match[2];
      }
    }

    if (!itemsError) {
      purchases.push({
        ...p,
        image_url,
        notes,
        items: itemsData || []
      });
    } else {
      purchases.push({ ...p, image_url, notes, items: [] });
    }
  }

  return purchases;
}

export async function addPurchase(
  purchase: Omit<Purchase, 'id' | 'items'>,
  items: Omit<PurchaseItem, 'id' | 'purchase_id'>[]
): Promise<Purchase | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  // Insert purchase transaction
  let purchaseData: any[] | null = null;
  let purchaseError: any = null;

  try {
    const { data, error } = await supabase
      .from('purchases')
      .insert([purchase])
      .select();
    purchaseData = data;
    purchaseError = error;
  } catch (err) {
    purchaseError = err;
  }

  // Self-healing / Fallback: If column "image_url" doesn't exist, try saving with image_url appended to notes
  if (purchaseError && (purchaseError.message?.includes('column "image_url" of relation') || purchaseError.code === '42703')) {
    console.warn('Supabase purchases table lacks image_url column. Appending image to notes as fallback.');
    const { image_url, notes, ...restOfPurchase } = purchase;
    const fallbackNotes = image_url ? `[Image Attachment: ${image_url}]\n${notes || ''}` : notes;
    const fallbackPayload = {
      ...restOfPurchase,
      notes: fallbackNotes
    };
    const { data, error } = await supabase
      .from('purchases')
      .insert([fallbackPayload])
      .select();
    purchaseData = data;
    purchaseError = error;
  }

  if (purchaseError) {
    console.error('Error adding purchase:', purchaseError);
    throw purchaseError;
  }

  const insertedPurchase = purchaseData ? (purchaseData[0] as Purchase) : null;
  if (!insertedPurchase) return null;

  // Insert items and update products stock
  for (const item of items) {
    const { error: itemError } = await supabase
      .from('purchase_items')
      .insert([{
        purchase_id: insertedPurchase.id,
        product_id: item.product_id,
        qty: item.qty,
        purchase_price: item.purchase_price,
        sale_price: item.sale_price,
        total: item.total
      }]);

    if (itemError) {
      console.error('Error adding purchase item:', itemError);
    }

    // Fetch current product stock
    const { data: productData } = await supabase
      .from('products')
      .select('*')
      .eq('id', item.product_id)
      .single();

    if (productData) {
      const newStock = productData.stock + item.qty;
      const threshold = productData.low_stock_threshold !== undefined && productData.low_stock_threshold !== null ? productData.low_stock_threshold : 10;
      let status: 'In Stock' | 'Low Stock' | 'Out of Stock' = 'In Stock';
      if (newStock <= 0) status = 'Out of Stock';
      else if (newStock <= threshold) status = 'Low Stock';

      await supabase
        .from('products')
        .update({
          stock: newStock,
          purchase_price: item.purchase_price,
          sale_price: item.sale_price,
          status
        })
        .eq('id', item.product_id);
    }
  }

  return insertedPurchase;
}

export async function deletePurchase(id: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;

  // Get items to adjust stock back downwards
  const { data: items } = await supabase
    .from('purchase_items')
    .select('*')
    .eq('purchase_id', id);

  if (items) {
    for (const item of items) {
      const { data: productData } = await supabase
        .from('products')
        .select('*')
        .eq('id', item.product_id)
        .single();

      if (productData) {
        const newStock = Math.max(0, productData.stock - item.qty);
        const threshold = productData.low_stock_threshold !== undefined && productData.low_stock_threshold !== null ? productData.low_stock_threshold : 10;
        let status: 'In Stock' | 'Low Stock' | 'Out of Stock' = 'In Stock';
        if (newStock <= 0) status = 'Out of Stock';
        else if (newStock <= threshold) status = 'Low Stock';

        await supabase
          .from('products')
          .update({ stock: newStock, status })
          .eq('id', item.product_id);
      }
    }
  }

  const { error } = await supabase
    .from('purchases')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting purchase:', error);
    throw error;
  }
  return true;
}

export async function updatePurchase(id: string, purchase: Partial<Purchase>): Promise<Purchase | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('purchases')
    .update(purchase)
    .eq('id', id)
    .select();
  if (error) {
    console.error('Error updating purchase:', error);
    throw error;
  }
  return data ? data[0] : null;
}

// Sales & Sale Items CRUD
export async function fetchSales(): Promise<Sale[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  
  const { data: salesData, error: salesError } = await supabase
    .from('sales')
    .select('*, customer:customers(*)')
    .order('sale_date', { ascending: false });

  if (salesError) {
    console.error('Error fetching sales:', salesError);
    return [];
  }

  const sales: Sale[] = [];
  for (const s of salesData || []) {
    const { data: itemsData, error: itemsError } = await supabase
      .from('sale_items')
      .select('*, product:products(*)')
      .eq('sale_id', s.id);

    if (!itemsError) {
      sales.push({
        ...s,
        items: itemsData || []
      });
    } else {
      sales.push({ ...s, items: [] });
    }
  }

  return sales;
}

export async function addSale(
  sale: Omit<Sale, 'id' | 'items'>,
  items: Omit<SaleItem, 'id' | 'sale_id'>[]
): Promise<Sale | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  // Insert sales transaction
  const { data: saleData, error: saleError } = await supabase
    .from('sales')
    .insert([sale])
    .select();

  if (saleError) {
    console.error('Error adding sale:', saleError);
    throw saleError;
  }

  const insertedSale = saleData[0] as Sale;

  // Insert items and decrement product stock
  for (const item of items) {
    const { error: itemError } = await supabase
      .from('sale_items')
      .insert([{
        sale_id: insertedSale.id,
        product_id: item.product_id,
        qty: item.qty,
        sale_price: item.sale_price,
        total: item.total
      }]);

    if (itemError) {
      console.error('Error adding sale item:', itemError);
    }

    // Fetch current product stock
    const { data: productData } = await supabase
      .from('products')
      .select('*')
      .eq('id', item.product_id)
      .single();

    if (productData) {
      const newStock = Math.max(0, productData.stock - item.qty);
      const threshold = productData.low_stock_threshold !== undefined && productData.low_stock_threshold !== null ? productData.low_stock_threshold : 10;
      let status: 'In Stock' | 'Low Stock' | 'Out of Stock' = 'In Stock';
      if (newStock <= 0) status = 'Out of Stock';
      else if (newStock <= threshold) status = 'Low Stock';

      await supabase
        .from('products')
        .update({
          stock: newStock,
          status
        })
        .eq('id', item.product_id);
    }
  }

  return insertedSale;
}

export async function deleteSale(id: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;

  // Get items to restore stock levels
  const { data: items } = await supabase
    .from('sale_items')
    .select('*')
    .eq('sale_id', id);

  if (items) {
    for (const item of items) {
      const { data: productData } = await supabase
        .from('products')
        .select('*')
        .eq('id', item.product_id)
        .single();

      if (productData) {
        const newStock = productData.stock + item.qty;
        const threshold = productData.low_stock_threshold !== undefined && productData.low_stock_threshold !== null ? productData.low_stock_threshold : 10;
        let status: 'In Stock' | 'Low Stock' | 'Out of Stock' = 'In Stock';
        if (newStock <= 0) status = 'Out of Stock';
        else if (newStock <= threshold) status = 'Low Stock';

        await supabase
          .from('products')
          .update({ stock: newStock, status })
          .eq('id', item.product_id);
      }
    }
  }

  const { error } = await supabase
    .from('sales')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting sale:', error);
    throw error;
  }
  return true;
}

export async function updateSale(id: string, sale: Partial<Sale>): Promise<Sale | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('sales')
    .update(sale)
    .eq('id', id)
    .select();
  if (error) {
    console.error('Error updating sale:', error);
    throw error;
  }
  return data ? data[0] : null;
}

// Expenses CRUD
export async function fetchExpenses(): Promise<Expense[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('expenses')
    .select('*')
    .order('date', { ascending: false });
  if (error) {
    console.error('Error fetching expenses:', error);
    return [];
  }
  return data || [];
}

export async function addExpense(expense: Omit<Expense, 'id'>): Promise<Expense | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('expenses')
    .insert([expense])
    .select();
  if (error) {
    console.error('Error adding expense:', error);
    throw error;
  }
  return data ? data[0] : null;
}

export async function updateExpense(id: string, expense: Partial<Expense>): Promise<Expense | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('expenses')
    .update(expense)
    .eq('id', id)
    .select();
  if (error) {
    console.error('Error updating expense:', error);
    throw error;
  }
  return data ? data[0] : null;
}

export async function deleteExpense(id: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  const { error } = await supabase
    .from('expenses')
    .delete()
    .eq('id', id);
  if (error) {
    console.error('Error deleting expense:', error);
    throw error;
  }
  return true;
}

// Income CRUD
export async function fetchIncome(): Promise<Income[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('income')
    .select('*')
    .order('date', { ascending: false });
  if (error) {
    console.error('Error fetching income:', error);
    return [];
  }
  return data || [];
}

export async function addIncome(incomeItem: Omit<Income, 'id'>): Promise<Income | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('income')
    .insert([incomeItem])
    .select();
  if (error) {
    console.error('Error adding income:', error);
    throw error;
  }
  return data ? data[0] : null;
}

export async function updateIncome(id: string, incomeItem: Partial<Income>): Promise<Income | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('income')
    .update(incomeItem)
    .eq('id', id)
    .select();
  if (error) {
    console.error('Error updating income:', error);
    throw error;
  }
  return data ? data[0] : null;
}

export async function deleteIncome(id: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  const { error } = await supabase
    .from('income')
    .delete()
    .eq('id', id);
  if (error) {
    console.error('Error deleting income:', error);
    throw error;
  }
  return true;
}

// Global Transaction Logs Generator for History Log View
export async function fetchAllTransactions(): Promise<Transaction[]> {
  const purchases = await fetchPurchases();
  const sales = await fetchSales();
  const expenses = await fetchExpenses();
  const income = await fetchIncome();

  const list: Transaction[] = [];

  purchases.forEach((p) => {
    list.push({
      id: p.id,
      type: 'Purchase',
      reference_no: p.invoice_no,
      party_name: p.supplier?.company || p.supplier?.name || 'Unknown Supplier',
      date: p.purchase_date,
      amount: p.total_amount,
      status: p.status,
      image_url: p.image_url
    });
  });

  sales.forEach((s) => {
    list.push({
      id: s.id,
      type: 'Sale',
      reference_no: s.invoice_no,
      party_name: s.customer?.name || 'Walk-in Customer',
      date: s.sale_date,
      amount: s.total_amount,
      status: s.status
    });
  });

  expenses.forEach((e) => {
    list.push({
      id: e.id,
      type: 'Expense',
      reference_no: 'EXP-' + e.title.substring(0, 4).toUpperCase(),
      party_name: e.category,
      date: e.date,
      amount: e.amount,
      status: 'Paid'
    });
  });

  income.forEach((i) => {
    list.push({
      id: i.id,
      type: 'Income',
      reference_no: 'INC-' + i.title.substring(0, 4).toUpperCase(),
      party_name: i.category,
      date: i.date,
      amount: i.amount,
      status: 'Paid'
    });
  });

  // Sort by date descending
  return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

// Shop Info CRUD
function getLocalShopInfos(): ShopInfo[] {
  try {
    const stored = localStorage.getItem('local_shop_info');
    if (stored) {
      return JSON.parse(stored);
    } else {
      const defaultShop: ShopInfo = {
        id: 'default-sinthiya-shop',
        name: 'SINTHIYA MOBILE SHOP',
        owner_name: 'Mrs. Sinthiya',
        phone: '+8801700-000000',
        email: 'support@sinthiya.com',
        address: 'Eastern Plaza, Hatirjheel, Dhaka',
        website: 'www.sinthiya.com',
        created_at: new Date().toISOString()
      };
      localStorage.setItem('local_shop_info', JSON.stringify([defaultShop]));
      return [defaultShop];
    }
  } catch (err) {
    console.error('Error reading local_shop_info:', err);
  }
  return [];
}

function saveLocalShopInfos(shops: ShopInfo[]) {
  try {
    localStorage.setItem('local_shop_info', JSON.stringify(shops));
  } catch (err) {
    console.error('Error saving local_shop_info:', err);
  }
}

export async function fetchShopInfos(): Promise<ShopInfo[]> {
  const supabase = getSupabaseClient();
  const defaultShop: ShopInfo = {
    id: 'default-sinthiya-shop',
    name: 'SINTHIYA MOBILE SHOP',
    owner_name: 'Mrs. Sinthiya',
    phone: '+8801700-000000',
    email: 'support@sinthiya.com',
    address: 'Eastern Plaza, Hatirjheel, Dhaka',
    website: 'www.sinthiya.com',
    created_at: new Date().toISOString()
  };

  if (!supabase) return getLocalShopInfos();
  try {
    const { data, error } = await supabase
      .from('shop_info')
      .select('*')
      .order('created_at', { ascending: true });
    if (error) {
      console.warn('Supabase fetchShopInfos failed, using localStorage fallback:', error.message || error);
      const local = getLocalShopInfos();
      if (local.length === 0) {
        saveLocalShopInfos([defaultShop]);
        return [defaultShop];
      }
      return local;
    }
    if (!data || data.length === 0) {
      return [defaultShop];
    }
    return data || [];
  } catch (err) {
    console.warn('fetchShopInfos caught error, using localStorage fallback:', err);
    const local = getLocalShopInfos();
    if (local.length === 0) {
      saveLocalShopInfos([defaultShop]);
      return [defaultShop];
    }
    return local;
  }
}

export async function addShopInfo(shop: Omit<ShopInfo, 'id'>): Promise<ShopInfo | null> {
  const supabase = getSupabaseClient();
  const localId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15);
  const localShop: ShopInfo = {
    ...shop,
    id: localId,
    created_at: new Date().toISOString()
  };

  if (!supabase) {
    const shops = getLocalShopInfos();
    shops.push(localShop);
    saveLocalShopInfos(shops);
    return localShop;
  }

  try {
    const { data, error } = await supabase
      .from('shop_info')
      .insert([shop])
      .select();
    if (error) {
      console.warn('Supabase addShopInfo failed, using localStorage fallback:', error.message || error);
      const shops = getLocalShopInfos();
      shops.push(localShop);
      saveLocalShopInfos(shops);
      return localShop;
    }
    return data ? data[0] : null;
  } catch (err) {
    console.warn('addShopInfo caught error, using localStorage fallback:', err);
    const shops = getLocalShopInfos();
    shops.push(localShop);
    saveLocalShopInfos(shops);
    return localShop;
  }
}

export async function updateShopInfo(id: string, shop: Partial<ShopInfo>): Promise<ShopInfo | null> {
  const supabase = getSupabaseClient();
  
  if (!supabase) {
    const shops = getLocalShopInfos();
    const index = shops.findIndex(s => s.id === id);
    if (index !== -1) {
      shops[index] = { ...shops[index], ...shop };
      saveLocalShopInfos(shops);
      return shops[index];
    }
    return null;
  }

  const updateData = { ...shop };
  delete updateData.id;
  delete updateData.created_at;

  try {
    const { data, error } = await supabase
      .from('shop_info')
      .update(updateData)
      .eq('id', id)
      .select();
    if (error) {
      console.warn('Supabase updateShopInfo failed, using localStorage fallback:', error.message || error);
      const shops = getLocalShopInfos();
      const index = shops.findIndex(s => s.id === id);
      if (index !== -1) {
        shops[index] = { ...shops[index], ...shop };
        saveLocalShopInfos(shops);
        return shops[index];
      }
      return null;
    }
    return data ? data[0] : null;
  } catch (err) {
    console.warn('updateShopInfo caught error, using localStorage fallback:', err);
    const shops = getLocalShopInfos();
    const index = shops.findIndex(s => s.id === id);
    if (index !== -1) {
      shops[index] = { ...shops[index], ...shop };
      saveLocalShopInfos(shops);
      return shops[index];
    }
    return null;
  }
}

export async function deleteShopInfo(id: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    const shops = getLocalShopInfos();
    const filtered = shops.filter(s => s.id !== id);
    saveLocalShopInfos(filtered);
    return true;
  }

  try {
    const { error } = await supabase
      .from('shop_info')
      .delete()
      .eq('id', id);
    if (error) {
      console.warn('Supabase deleteShopInfo failed, using localStorage fallback:', error.message || error);
      const shops = getLocalShopInfos();
      const filtered = shops.filter(s => s.id !== id);
      saveLocalShopInfos(filtered);
      return true;
    }
    return true;
  } catch (err) {
    console.warn('deleteShopInfo caught error, using localStorage fallback:', err);
    const shops = getLocalShopInfos();
    const filtered = shops.filter(s => s.id !== id);
    saveLocalShopInfos(filtered);
    return true;
  }
}

