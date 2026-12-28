import sqlite3 from 'sqlite3';
import path from 'path';
import fs from 'fs';

const DB_PATH = path.join(__dirname, '../sales_poc.db');

// Helper to get random item from array
const pickRandom = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

// Helper to get random number in range
const randomRange = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

// Helper to get random date in 12 months range
const randomDate = (start: Date, end: Date) => {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
};

export function seedDatabase() {
  if (fs.existsSync(DB_PATH)) {
    fs.unlinkSync(DB_PATH);
  }

  const db = new sqlite3.Database(DB_PATH);

  db.serialize(() => {
    // 1. Create Tables
    db.run(`CREATE TABLE IF NOT EXISTS customers (
      customer_id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_code TEXT UNIQUE,
      customer_name TEXT,
      contact_person TEXT,
      phone TEXT,
      email TEXT,
      gst_no TEXT,
      address TEXT,
      city TEXT,
      state TEXT,
      country TEXT,
      credit_limit REAL,
      opening_balance REAL,
      status TEXT,
      created_at TEXT,
      updated_at TEXT
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS products (
      product_id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_code TEXT UNIQUE,
      product_name TEXT,
      category TEXT,
      uom TEXT,
      selling_price REAL,
      tax_rate REAL,
      current_stock INTEGER,
      reorder_level INTEGER,
      status TEXT
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS salespersons (
      salesperson_id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      phone TEXT,
      email TEXT,
      target REAL,
      commission REAL,
      status TEXT
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS sales_orders (
      order_id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_no TEXT UNIQUE,
      customer_id INTEGER,
      order_date TEXT,
      delivery_date TEXT,
      salesperson_id INTEGER,
      status TEXT,
      subtotal REAL,
      discount REAL,
      tax REAL,
      grand_total REAL,
      remarks TEXT,
      created_by TEXT,
      created_at TEXT,
      FOREIGN KEY(customer_id) REFERENCES customers(customer_id),
      FOREIGN KEY(salesperson_id) REFERENCES salespersons(salesperson_id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS sales_order_items (
      item_id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER,
      product_id INTEGER,
      quantity INTEGER,
      rate REAL,
      discount REAL,
      tax REAL,
      amount REAL,
      FOREIGN KEY(order_id) REFERENCES sales_orders(order_id),
      FOREIGN KEY(product_id) REFERENCES products(product_id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS sales_invoices (
      invoice_id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_no TEXT UNIQUE,
      order_id INTEGER,
      customer_id INTEGER,
      invoice_date TEXT,
      due_date TEXT,
      subtotal REAL,
      tax REAL,
      grand_total REAL,
      paid_amount REAL,
      balance REAL,
      status TEXT,
      FOREIGN KEY(order_id) REFERENCES sales_orders(order_id),
      FOREIGN KEY(customer_id) REFERENCES customers(customer_id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS sales_invoice_items (
      item_id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_id INTEGER,
      product_id INTEGER,
      quantity INTEGER,
      rate REAL,
      tax REAL,
      amount REAL,
      FOREIGN KEY(invoice_id) REFERENCES sales_invoices(invoice_id),
      FOREIGN KEY(product_id) REFERENCES products(product_id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS bank_receipts (
      receipt_id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_no TEXT UNIQUE,
      invoice_id INTEGER,
      customer_id INTEGER,
      receipt_date TEXT,
      payment_mode TEXT,
      bank_name TEXT,
      reference_no TEXT,
      amount REAL,
      status TEXT,
      FOREIGN KEY(invoice_id) REFERENCES sales_invoices(invoice_id),
      FOREIGN KEY(customer_id) REFERENCES customers(customer_id)
    )`);

    // 2. Seed Salespersons (25 records)
    const salespersons = [];
    const salespersonStmt = db.prepare(`INSERT INTO salespersons (name, phone, email, target, commission, status) VALUES (?, ?, ?, ?, ?, ?)`);
    for (let i = 1; i <= 25; i++) {
      const name = `Salesperson ${String.fromCharCode(65 + (i % 26))}${i}`;
      const target = randomRange(500000, 1500000);
      const commission = randomRange(2, 8) / 100;
      salespersonStmt.run(name, `98765432${i.toString().padStart(2, '0')}`, `${name.toLowerCase().replace(/ /g, '')}@galaxy.com`, target, commission, 'Active');
      salespersons.push(i);
    }
    salespersonStmt.finalize();

    // 3. Seed Customers (200 records)
    const customers = [];
    const cities = ["Mumbai", "Delhi", "Bengaluru", "Chennai", "Kolkata", "Pune", "Hyderabad", "Ahmedabad"];
    const states = ["Maharashtra", "Delhi", "Karnataka", "Tamil Nadu", "West Bengal", "Maharashtra", "Telangana", "Gujarat"];
    const customerStmt = db.prepare(`INSERT INTO customers (customer_code, customer_name, contact_person, phone, email, gst_no, address, city, state, country, credit_limit, opening_balance, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    for (let i = 1; i <= 200; i++) {
      const code = `CUST-${String(i).padStart(3, '0')}`;
      const name = `Customer ${code}`;
      const cityIdx = randomRange(0, cities.length - 1);
      const limit = randomRange(100000, 1000000);
      customerStmt.run(
        code,
        name,
        `Contact Person ${i}`,
        `99887766${String(i).padStart(2, '0')}`,
        `info@customer${i}.com`,
        `27AAAAA${String(i).padStart(4, '0')}A1Z1`,
        `Address Details ${i}`,
        cities[cityIdx],
        states[cityIdx],
        "India",
        limit,
        0,
        "Active",
        "2025-07-01",
        "2025-07-01"
      );
      customers.push(i);
    }
    customerStmt.finalize();

    // 4. Seed Products (500 records)
    const products = [];
    const categories = ["Electronics", "Automotive Parts", "Steel Sheets", "Packaging Materials", "Chemicals", "Textiles"];
    const productStmt = db.prepare(`INSERT INTO products (product_code, product_name, category, uom, selling_price, tax_rate, current_stock, reorder_level, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    for (let i = 1; i <= 500; i++) {
      const code = `PROD-${String(i).padStart(4, '0')}`;
      const cat = pickRandom(categories);
      const price = randomRange(50, 5000);
      productStmt.run(
        code,
        `Product Item ${i}`,
        cat,
        "PCS",
        price,
        0.18, // 18% GST standard
        randomRange(50, 1000),
        randomRange(10, 100),
        "Active"
      );
      products.push({ id: i, price });
    }
    productStmt.finalize();

    // 5. Seed Sales Orders (1000 records) & Items (5000 records)
    const orders = [];
    const orderStmt = db.prepare(`INSERT INTO sales_orders (order_no, customer_id, order_date, delivery_date, salesperson_id, status, subtotal, discount, tax, grand_total, remarks, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    const orderItemStmt = db.prepare(`INSERT INTO sales_order_items (order_id, product_id, quantity, rate, discount, tax, amount) VALUES (?, ?, ?, ?, ?, ?, ?)`);

    const startDate = new Date("2025-07-01");
    const endDate = new Date("2026-07-01");

    for (let o = 1; o <= 1000; o++) {
      const orderNo = `SO-${String(o).padStart(4, '0')}`;
      const custId = pickRandom(customers);
      const spId = pickRandom(salespersons);
      const oDateObj = randomDate(startDate, endDate);
      const oDate = oDateObj.toISOString().split('T')[0];
      const dDateObj = new Date(oDateObj.getTime() + 5 * 24 * 60 * 60 * 1000); // 5 days delivery
      const dDate = dDateObj.toISOString().split('T')[0];

      // Add 3-7 items per order to reach ~5000 total items
      const itemsCount = randomRange(3, 7);
      let subtotal = 0;
      const orderItems = [];

      for (let i = 0; i < itemsCount; i++) {
        const prod = pickRandom(products);
        const qty = randomRange(1, 10);
        const amt = qty * prod.price;
        subtotal += amt;
        orderItems.push({ prodId: prod.id, qty, price: prod.price, amt });
      }

      const discount = Math.round(subtotal * (randomRange(0, 5) / 100));
      const tax = Math.round((subtotal - discount) * 0.18);
      const grandTotal = subtotal - discount + tax;

      // Status probabilities
      const statuses = ["Completed", "Completed", "Completed", "Pending", "Pending", "Cancelled"];
      const status = pickRandom(statuses);

      orderStmt.run(orderNo, custId, oDate, dDate, spId, status, subtotal, discount, tax, grandTotal, `Remarks ${o}`, "admin", oDate);
      
      // Save order context for insert items step
      orders.push({ orderId: o, orderDate: oDate, customerId: custId, subtotal, tax, grandTotal, status, items: orderItems });
    }
    orderStmt.finalize();

    // Now insert items mapping to real inserted order_id
    for (let o = 0; o < orders.length; o++) {
      const ord = orders[o];
      for (let i = 0; i < ord.items.length; i++) {
        const itm = ord.items[i];
        orderItemStmt.run(ord.orderId, itm.prodId, itm.qty, itm.price, 0, Math.round(itm.amt * 0.18), itm.amt);
      }
    }
    orderItemStmt.finalize();

    // 6. Seed Invoices (1000 records) & Invoice Items (5000 records)
    const invoiceStmt = db.prepare(`INSERT INTO sales_invoices (invoice_no, order_id, customer_id, invoice_date, due_date, subtotal, tax, grand_total, paid_amount, balance, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    const invoiceItemStmt = db.prepare(`INSERT INTO sales_invoice_items (invoice_id, product_id, quantity, rate, tax, amount) VALUES (?, ?, ?, ?, ?, ?)`);

    const invoices: any[] = [];
    for (let o = 0; o < orders.length; o++) {
      const ord = orders[o];
      if (ord.status === "Cancelled") continue;

      const invoiceId: number = invoices.length + 1;
      const invoiceNo = `INV-${String(invoiceId).padStart(4, '0')}`;
      const invDateObj = new Date(new Date(ord.orderDate).getTime() + 1 * 24 * 60 * 60 * 1000); // 1 day invoice offset
      const invDate = invDateObj.toISOString().split('T')[0];
      const dueDateObj = new Date(invDateObj.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days due
      const dueDate = dueDateObj.toISOString().split('T')[0];

      // Payment details
      let paidAmt = 0;
      let status = "Unpaid";
      if (ord.status === "Completed") {
        paidAmt = ord.grandTotal;
        status = "Paid";
      } else {
        paidAmt = pickRandom([0, 0, Math.round(ord.grandTotal * 0.5)]);
        status = paidAmt === 0 ? "Unpaid" : "Partial";
      }

      invoiceStmt.run(invoiceNo, ord.orderId, ord.customerId, invDate, dueDate, ord.subtotal, ord.tax, ord.grandTotal, paidAmt, ord.grandTotal - paidAmt, status);

      invoices.push({ id: invoiceId, invoiceNo, orderId: ord.orderId, customerId: ord.customerId, invDate, grandTotal: ord.grandTotal, paidAmt, balance: ord.grandTotal - paidAmt, status, items: ord.items });
    }
    invoiceStmt.finalize();

    // Now insert invoice items
    for (let inv = 0; inv < invoices.length; inv++) {
      const invoice = invoices[inv];
      for (let i = 0; i < invoice.items.length; i++) {
        const itm = invoice.items[i];
        invoiceItemStmt.run(invoice.id, itm.prodId, itm.qty, itm.price, Math.round(itm.amt * 0.18), itm.amt);
      }
    }
    invoiceItemStmt.finalize();

    // 7. Seed Bank Receipts (700 records)
    const receiptStmt = db.prepare(`INSERT INTO bank_receipts (receipt_no, invoice_id, customer_id, receipt_date, payment_mode, bank_name, reference_no, amount, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    const paymentModes = ["Bank Transfer", "NEFT", "RTGS", "UPI", "Cheque"];
    const bankNames = ["State Bank of India", "HDFC Bank", "ICICI Bank", "Axis Bank", "Kotak Bank"];

    let receiptCount = 0;
    for (let inv = 0; inv < invoices.length; inv++) {
      const invoice = invoices[inv];
      if (invoice.paidAmt > 0) {
        receiptCount++;
        const recNo = `REC-${String(receiptCount).padStart(4, '0')}`;
        const recDateObj = new Date(new Date(invoice.invDate).getTime() + randomRange(2, 28) * 24 * 60 * 60 * 1000);
        const recDate = recDateObj.toISOString().split('T')[0];

        receiptStmt.run(
          recNo,
          invoice.id,
          invoice.customerId,
          recDate,
          pickRandom(paymentModes),
          pickRandom(bankNames),
          `TXN${randomRange(100000, 999999)}`,
          invoice.paidAmt,
          "Cleared"
        );

        if (receiptCount >= 700) break;
      }
    }
    receiptStmt.finalize();
  });

  db.close((err) => {
    if (err) {
      console.error("[Database Seed] Error closing database:", err);
    } else {
      console.log("[Database Seed] SQLite database successfully seeded with live 12-month transaction records.");
    }
  });
}

// Run if called directly
if (require.main === module) {
  seedDatabase();
}
