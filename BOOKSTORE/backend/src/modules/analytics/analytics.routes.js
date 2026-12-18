import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { requireSupabaseAdmin } from '../../config/supabase.js';
import { AppError } from '../../utils/AppError.js';

const router = Router();
router.use(authenticate, requireAdmin);

router.get(
  '/dashboard',
  asyncHandler(async (_req, res) => {
    const supabase = requireSupabaseAdmin();

    const [
      { data: orders, error: ordersErr },
      { count: totalCustomers },
      { count: totalBooks },
      { data: inventoryRows },
      { data: topBooks },
      { data: loggedInUsers },
    ] = await Promise.all([
      supabase
        .from('orders')
        .select('id, order_number, total_amount, status, payment_status, created_at, customer:profiles(full_name, email)')
        .order('created_at', { ascending: false }),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'customer'),
      supabase.from('books').select('id', { count: 'exact', head: true }),
      supabase
        .from('inventory')
        .select('book_id, stock_quantity, low_stock_threshold, book:books(id, title, author, cover_url)'),
      supabase
        .from('books')
        .select('id, title, author, cover_url, price, sales_count')
        .order('sales_count', { ascending: false })
        .limit(5),
      supabase
        .from('profiles')
        .select('id, full_name, phone, email, role, is_logged_in, last_login_at')
        .eq('is_logged_in', true)
        .order('last_login_at', { ascending: false })
        .limit(10),
    ]);

    if (ordersErr) throw new AppError(ordersErr.message, 500, 'ANALYTICS_FETCH_FAILED');

    const allOrders = orders || [];
    const paidOrders = allOrders.filter((o) => o.payment_status === 'paid');
    const totalRevenue = paidOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
    const pendingOrders = allOrders.filter((o) => o.status === 'pending').length;

    const lowStockAlerts = (inventoryRows || []).filter(
      (row) => row.stock_quantity <= row.low_stock_threshold
    );

    // Group monthly sales for the last 6 months
    const monthlyMap = new Map();
    for (const order of paidOrders) {
      const monthKey = new Date(order.created_at).toISOString().slice(0, 7); // YYYY-MM
      const current = monthlyMap.get(monthKey) || { month: monthKey, revenue: 0, orders: 0 };
      current.revenue += Number(order.total_amount || 0);
      current.orders += 1;
      monthlyMap.set(monthKey, current);
    }

    const monthlySales = Array.from(monthlyMap.values()).sort((a, b) =>
      a.month.localeCompare(b.month)
    );

    return sendSuccess(res, {
      summary: {
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        totalOrders: allOrders.length,
        totalCustomers: totalCustomers || 0,
        loggedInUsersCount: (loggedInUsers || []).length,
        totalBooks: totalBooks || 0,
        pendingOrders,
        lowStockCount: lowStockAlerts.length,
      },
      monthlySales,
      bestSellingBooks: topBooks || [],
      recentOrders: allOrders.slice(0, 8),
      lowStockAlerts,
      loggedInUsers: (loggedInUsers || []).map((u) => ({
        ...u,
        email: u.email?.endsWith('@phone.bookstore.local') ? null : u.email,
      })),
    });
  })
);

export default router;
