import { Router } from 'express';
import { queryAll, queryGet, queryRun } from './db';

export const salesRouter = Router();

// ==========================================
// 1. CUSTOMER APIS
// ==========================================
salesRouter.get('/customers', async (req, res) => {
  try {
    const rows = await queryAll(`SELECT * FROM customers ORDER BY customer_id DESC LIMIT 100`);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

salesRouter.get('/customers/:id', async (req, res) => {
  try {
    const row = await queryGet(`SELECT * FROM customers WHERE customer_id = ?`, [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Customer not found' });
    res.json(row);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

salesRouter.post('/customers', async (req, res) => {
  const { customer_code, customer_name, contact_person, phone, email, gst_no, address, city, state, country, credit_limit, opening_balance, status } = req.body;
  try {
    const result = await queryRun(
      `INSERT INTO customers (customer_code, customer_name, contact_person, phone, email, gst_no, address, city, state, country, credit_limit, opening_balance, status, created_at, updated_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, date('now'), date('now'))`,
      [customer_code, customer_name, contact_person, phone, email, gst_no, address, city, state, country, credit_limit || 500000, opening_balance || 0, status || 'Active']
    );
    res.status(201).json({ id: result.lastID, message: 'Customer created successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

salesRouter.put('/customers/:id', async (req, res) => {
  const { customer_name, contact_person, phone, email, gst_no, address, city, state, credit_limit, status } = req.body;
  try {
    const result = await queryRun(
      `UPDATE customers SET customer_name = ?, contact_person = ?, phone = ?, email = ?, gst_no = ?, address = ?, city = ?, state = ?, credit_limit = ?, status = ?, updated_at = date('now') WHERE customer_id = ?`,
      [customer_name, contact_person, phone, email, gst_no, address, city, state, credit_limit, status, req.params.id]
    );
    if (result.changes === 0) return res.status(404).json({ error: 'Customer not found' });
    res.json({ message: 'Customer updated successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

salesRouter.delete('/customers/:id', async (req, res) => {
  try {
    const result = await queryRun(`DELETE FROM customers WHERE customer_id = ?`, [req.params.id]);
    if (result.changes === 0) return res.status(404).json({ error: 'Customer not found' });
    res.json({ message: 'Customer deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 2. PRODUCT APIS
// ==========================================
salesRouter.get('/products', async (req, res) => {
  try {
    const rows = await queryAll(`SELECT * FROM products ORDER BY product_id DESC LIMIT 100`);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

salesRouter.get('/products/:id', async (req, res) => {
  try {
    const row = await queryGet(`SELECT * FROM products WHERE product_id = ?`, [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Product not found' });
    res.json(row);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 3. SALES ORDER APIS
// ==========================================
salesRouter.get(['/sales/orders', '/orders'], async (req, res) => {
  try {
    const rows = await queryAll(`
      SELECT o.*, c.customer_name, c.customer_code 
      FROM sales_orders o 
      LEFT JOIN customers c ON o.customer_id = c.customer_id 
      ORDER BY o.order_id DESC LIMIT 100
    `);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

salesRouter.get(['/sales/orders/:id', '/orders/:id'], async (req, res) => {
  try {
    const order = await queryGet(`
      SELECT o.*, c.customer_name, c.customer_code 
      FROM sales_orders o 
      LEFT JOIN customers c ON o.customer_id = c.customer_id 
      WHERE o.order_id = ?
    `, [req.params.id]);

    if (!order) return res.status(404).json({ error: 'Sales order not found' });

    const items = await queryAll(`
      SELECT oi.*, p.product_name, p.product_code 
      FROM sales_order_items oi 
      LEFT JOIN products p ON oi.product_id = p.product_id 
      WHERE oi.order_id = ?
    `, [req.params.id]);

    res.json({ ...order, items });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

salesRouter.post('/sales/orders', async (req, res) => {
  const { customer_id, order_date, delivery_date, salesperson_id, status, subtotal, discount, tax, grand_total, remarks, items } = req.body;
  try {
    // Generate order number
    const countRow = await queryGet(`SELECT COUNT(*) as count FROM sales_orders`);
    const nextNum = (countRow?.count || 0) + 1;
    const orderNo = `SO-${String(nextNum).padStart(4, '0')}`;

    const orderResult = await queryRun(
      `INSERT INTO sales_orders (order_no, customer_id, order_date, delivery_date, salesperson_id, status, subtotal, discount, tax, grand_total, remarks, created_by, created_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, date('now'))`,
      [orderNo, customer_id, order_date, delivery_date, salesperson_id, status || 'Pending', subtotal, discount || 0, tax, grand_total, remarks, 'admin']
    );

    const orderId = orderResult.lastID;

    if (items && Array.isArray(items)) {
      for (const item of items) {
        await queryRun(
          `INSERT INTO sales_order_items (order_id, product_id, quantity, rate, discount, tax, amount) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [orderId, item.product_id, item.quantity, item.rate, item.discount || 0, item.tax, item.amount]
        );
      }
    }

    res.status(201).json({ id: orderId, order_no: orderNo, message: 'Sales order created successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

salesRouter.put('/sales/orders/:id', async (req, res) => {
  const { status, remarks } = req.body;
  try {
    const result = await queryRun(
      `UPDATE sales_orders SET status = ?, remarks = ? WHERE order_id = ?`,
      [status, remarks, req.params.id]
    );
    if (result.changes === 0) return res.status(404).json({ error: 'Order not found' });
    res.json({ message: 'Sales order updated successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

salesRouter.delete('/sales/orders/:id', async (req, res) => {
  try {
    await queryRun(`DELETE FROM sales_order_items WHERE order_id = ?`, [req.params.id]);
    const result = await queryRun(`DELETE FROM sales_orders WHERE order_id = ?`, [req.params.id]);
    if (result.changes === 0) return res.status(404).json({ error: 'Order not found' });
    res.json({ message: 'Sales order deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 4. SALES INVOICE APIS
// ==========================================
salesRouter.get(['/sales/invoices', '/invoices'], async (req, res) => {
  try {
    const rows = await queryAll(`
      SELECT i.*, c.customer_name, c.customer_code 
      FROM sales_invoices i 
      LEFT JOIN customers c ON i.customer_id = c.customer_id 
      ORDER BY i.invoice_id DESC LIMIT 100
    `);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

salesRouter.get(['/sales/invoices/:id', '/invoices/:id'], async (req, res) => {
  try {
    const invoice = await queryGet(`
      SELECT i.*, c.customer_name, c.customer_code 
      FROM sales_invoices i 
      LEFT JOIN customers c ON i.customer_id = c.customer_id 
      WHERE i.invoice_id = ?
    `, [req.params.id]);

    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

    const items = await queryAll(`
      SELECT ii.*, p.product_name, p.product_code 
      FROM sales_invoice_items ii 
      LEFT JOIN products p ON ii.product_id = p.product_id 
      WHERE ii.invoice_id = ?
    `, [req.params.id]);

    res.json({ ...invoice, items });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

salesRouter.post('/sales/invoices', async (req, res) => {
  const { order_id, customer_id, invoice_date, due_date, subtotal, tax, grand_total, items } = req.body;
  try {
    const countRow = await queryGet(`SELECT COUNT(*) as count FROM sales_invoices`);
    const nextNum = (countRow?.count || 0) + 1;
    const invoiceNo = `INV-${String(nextNum).padStart(4, '0')}`;

    const invoiceResult = await queryRun(
      `INSERT INTO sales_invoices (invoice_no, order_id, customer_id, invoice_date, due_date, subtotal, tax, grand_total, paid_amount, balance, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 'Unpaid')`,
      [invoiceNo, order_id, customer_id, invoice_date, due_date, subtotal, tax, grand_total, grand_total]
    );

    const invoiceId = invoiceResult.lastID;

    if (items && Array.isArray(items)) {
      for (const item of items) {
        await queryRun(
          `INSERT INTO sales_invoice_items (invoice_id, product_id, quantity, rate, tax, amount) VALUES (?, ?, ?, ?, ?, ?)`,
          [invoiceId, item.product_id, item.quantity, item.rate, item.tax, item.amount]
        );
      }
    }

    res.status(201).json({ id: invoiceId, invoice_no: invoiceNo, message: 'Invoice created successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 5. BANK RECEIPT APIS
// ==========================================
salesRouter.get(['/bank-receipts', '/receipts'], async (req, res) => {
  try {
    const rows = await queryAll(`
      SELECT r.*, c.customer_name, i.invoice_no 
      FROM bank_receipts r 
      LEFT JOIN customers c ON r.customer_id = c.customer_id 
      LEFT JOIN sales_invoices i ON r.invoice_id = i.invoice_id
      ORDER BY r.receipt_id DESC LIMIT 100
    `);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

salesRouter.post('/bank-receipts', async (req, res) => {
  const { invoice_id, customer_id, receipt_date, payment_mode, bank_name, reference_no, amount } = req.body;
  try {
    const countRow = await queryGet(`SELECT COUNT(*) as count FROM bank_receipts`);
    const nextNum = (countRow?.count || 0) + 1;
    const receiptNo = `REC-${String(nextNum).padStart(4, '0')}`;

    const receiptResult = await queryRun(
      `INSERT INTO bank_receipts (receipt_no, invoice_id, customer_id, receipt_date, payment_mode, bank_name, reference_no, amount, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Cleared')`,
      [receiptNo, invoice_id, customer_id, receipt_date, payment_mode, bank_name, reference_no, amount]
    );

    // Update Invoice Paid Amount
    await queryRun(
      `UPDATE sales_invoices SET paid_amount = paid_amount + ?, balance = grand_total - (paid_amount + ?), status = CASE WHEN grand_total <= (paid_amount + ?) THEN 'Paid' ELSE 'Partial' END WHERE invoice_id = ?`,
      [amount, amount, amount, invoice_id]
    );

    res.status(201).json({ id: receiptResult.lastID, receipt_no: receiptNo, message: 'Bank receipt logged successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 6. DASHBOARD APIS (51.7)
// ==========================================
salesRouter.get('/dashboard/sales', async (req, res) => {
  try {
    const todaySales = await queryGet(`SELECT SUM(grand_total) as total FROM sales_invoices WHERE invoice_date = date('now')`);
    const monthlySales = await queryGet(`SELECT SUM(grand_total) as total FROM sales_invoices WHERE strftime('%Y-%m', invoice_date) = strftime('%Y-%m', 'now')`);
    const annualSales = await queryGet(`SELECT SUM(grand_total) as total FROM sales_invoices WHERE strftime('%Y', invoice_date) = strftime('%Y', 'now')`);
    
    const pendingOrders = await queryGet(`SELECT COUNT(*) as count FROM sales_orders WHERE status = 'Pending'`);
    const outstanding = await queryGet(`SELECT SUM(balance) as total FROM sales_invoices WHERE status != 'Paid'`);
    const collections = await queryGet(`SELECT SUM(amount) as total FROM bank_receipts`);

    const topCustomer = await queryGet(`
      SELECT c.customer_name, SUM(i.grand_total) as total 
      FROM sales_invoices i 
      JOIN customers c ON i.customer_id = c.customer_id 
      GROUP BY c.customer_id 
      ORDER BY total DESC LIMIT 1
    `);

    const topProduct = await queryGet(`
      SELECT p.product_name, SUM(ii.amount) as total 
      FROM sales_invoice_items ii 
      JOIN products p ON ii.product_id = p.product_id 
      GROUP BY p.product_id 
      ORDER BY total DESC LIMIT 1
    `);

    res.json({
      todaySales: todaySales?.total || 0,
      monthlySales: monthlySales?.total || 0,
      annualSales: annualSales?.total || 0,
      pendingOrders: pendingOrders?.count || 0,
      outstandingReceivables: outstanding?.total || 0,
      collections: collections?.total || 0,
      topCustomer: topCustomer?.customer_name || 'N/A',
      topProduct: topProduct?.product_name || 'N/A'
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

salesRouter.get('/dashboard/today', async (req, res) => {
  try {
    const row = await queryGet(`SELECT SUM(grand_total) as total, COUNT(*) as count FROM sales_invoices WHERE invoice_date = date('now')`);
    res.json({ total: row?.total || 0, count: row?.count || 0 });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

salesRouter.get('/dashboard/month', async (req, res) => {
  try {
    const row = await queryGet(`SELECT SUM(grand_total) as total, COUNT(*) as count FROM sales_invoices WHERE strftime('%Y-%m', invoice_date) = strftime('%Y-%m', 'now')`);
    res.json({ total: row?.total || 0, count: row?.count || 0 });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

salesRouter.get('/dashboard/year', async (req, res) => {
  try {
    const row = await queryGet(`SELECT SUM(grand_total) as total, COUNT(*) as count FROM sales_invoices WHERE strftime('%Y', invoice_date) = strftime('%Y', 'now')`);
    res.json({ total: row?.total || 0, count: row?.count || 0 });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 7. FORECAST APIS (51.8)
// ==========================================
salesRouter.get('/forecast/sales', async (req, res) => {
  try {
    // Get sales trend by month
    const history = await queryAll(`
      SELECT strftime('%Y-%m', invoice_date) as month, SUM(grand_total) as total 
      FROM sales_invoices 
      GROUP BY month 
      ORDER BY month ASC
    `);

    // Simple Linear Regression prediction
    let nextMonthPred = 0;
    if (history.length > 0) {
      const x = history.map((_, i) => i);
      const y = history.map(row => row.total);
      
      const n = x.length;
      let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
      for (let i = 0; i < n; i++) {
        sumX += x[i];
        sumY += y[i];
        sumXY += x[i] * y[i];
        sumXX += x[i] * x[i];
      }
      
      const slope = n > 1 ? (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX) : 0;
      const intercept = n > 1 ? (sumY - slope * sumX) / n : y[0];

      nextMonthPred = Math.round(slope * n + intercept);
    }

    res.json({
      history,
      forecastNextMonth: nextMonthPred
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

salesRouter.get('/forecast/customer', async (req, res) => {
  try {
    const rows = await queryAll(`
      SELECT c.customer_name, COUNT(i.invoice_id) as totalOrders, SUM(i.grand_total) as totalSpend
      FROM sales_invoices i 
      JOIN customers c ON i.customer_id = c.customer_id
      GROUP BY c.customer_id
      ORDER BY totalSpend DESC LIMIT 10
    `);
    // Estimate demand as average order count * average spend
    const predictions = rows.map(r => ({
      customer_name: r.customer_name,
      predictedDemand: Math.round(r.totalSpend / r.totalOrders * 1.05) // 5% projected growth
    }));
    res.json(predictions);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

salesRouter.get('/forecast/revenue', async (req, res) => {
  try {
    const quarterly = await queryAll(`
      SELECT 
        CASE 
          WHEN strftime('%m', invoice_date) IN ('01', '02', '03') THEN 'Q1'
          WHEN strftime('%m', invoice_date) IN ('04', '05', '06') THEN 'Q2'
          WHEN strftime('%m', invoice_date) IN ('07', '08', '09') THEN 'Q3'
          ELSE 'Q4'
        END as quarter,
        SUM(grand_total) as total
      FROM sales_invoices
      GROUP BY quarter
      ORDER BY quarter
    `);
    res.json(quarterly);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
