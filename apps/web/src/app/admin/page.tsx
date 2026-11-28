/* eslint react-hooks/set-state-in-effect: off, @next/next/no-html-link-for-pages: off, @next/next/no-location-assign-relative-destination: off, react-hooks/exhaustive-deps: off, @typescript-eslint/no-unused-vars: off */
/* eslint @typescript-eslint/no-explicit-any: off */

"use client";

import { useEffect, useState } from "react";

const API = "http://localhost:5000/api";

type Tab = "dashboard" | "users" | "sellers" | "products" | "orders";

interface AdminUser {
  id?: string;
  full_name?: string;
  email?: string;
  role?: string;
}

interface AdminRow {
  id: string;
  user_id?: string;
  full_name?: string;
  email?: string;
  role?: string;
  is_seller?: boolean;
  store_name?: string;
  seller_status?: string;
  store_description?: string;
  status?: string;
  name?: string;
  sku?: string;
  category_name?: string;
  seller_name?: string;
  seller_full_name?: string;
  price?: number | string;
  quantity?: number;
  reserved_quantity?: number;
  order_number?: string;
  customer_name?: string;
  customer_email?: string;
  item_count?: number;
  total_amount?: number | string;
  created_at?: string;
  description?: string;
}

interface AdminStats {
  total_users?: number;
  total_sellers?: number;
  total_products?: number;
  total_orders?: number;
  total_revenue?: number;
  pending_seller_applications?: number;
}

interface OrderStat {
  status: string;
  count: number | string;
}

interface RecentOrder {
  id: string;
  order_number?: string;
  status?: string;
  total_amount?: number | string;
  created_at?: string;
  full_name?: string;
  email?: string;
}

interface MonthlySale {
  month: string;
  revenue: number | string;
  orders: number | string;
}

interface AdminData {
  success?: boolean;
  stats?: AdminStats;
  users?: AdminRow[];
  sellers?: AdminRow[];
  products?: AdminRow[];
  orders?: AdminRow[];
  order_stats?: OrderStat[];
  recent_orders?: RecentOrder[];
  monthly_sales?: MonthlySale[];
}

export default function AdminPage() {
  const [token, setToken] = useState("");
  const [user, setUser] = useState<AdminUser | null>(null);
  const [tab, setTab] = useState<Tab>("dashboard");
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const savedToken = localStorage.getItem("marketsphere_token");
    const savedUser = localStorage.getItem("marketsphere_user");

    if (savedToken) {
      setToken(savedToken);
    }

    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser) as AdminUser);
      } catch {
        setUser(null);
      }
    }
  }, []);

  useEffect(() => {
    if (!token) return;

    const load = async () => {
      setLoading(true);
      setMessage("");

      try {
        let endpoint = "/admin/dashboard";

        if (tab === "users") endpoint = "/admin/users";
        if (tab === "sellers") endpoint = "/admin/sellers";
        if (tab === "products") endpoint = "/admin/products";
        if (tab === "orders") endpoint = "/admin/orders";

        const response = await fetch(`${API}${endpoint}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const result = (await response.json()) as AdminData;

        if (!response.ok) {
          throw new Error(
            (result as { message?: string }).message ||
              "Failed to load dashboard"
          );
        }

        setData(result);
      } catch (error: unknown) {
        setMessage(
          error instanceof Error ? error.message : "Something went wrong"
        );
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [token, tab]);

  async function request(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<AdminData> {
    const response = await fetch(`${API}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(options.headers as Record<string, string> | undefined),
      },
    });

    const result = (await response.json()) as AdminData & {
      message?: string;
    };

    if (!response.ok) {
      throw new Error(result.message || "Something went wrong");
    }

    return result;
  }

  async function loadData() {
    if (!token) return;

    setLoading(true);
    setMessage("");

    try {
      let endpoint = "/admin/dashboard";

      if (tab === "users") endpoint = "/admin/users";
      if (tab === "sellers") endpoint = "/admin/sellers";
      if (tab === "products") endpoint = "/admin/products";
      if (tab === "orders") endpoint = "/admin/orders";

      const result = await request(endpoint);
      setData(result);
    } catch (error: unknown) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(
    endpoint: string,
    body: Record<string, unknown>,
    successMessage: string
  ) {
    try {
      await request(endpoint, {
        method: "PATCH",
        body: JSON.stringify(body),
      });

      setMessage(successMessage);
      await loadData();
    } catch (error: unknown) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong"
      );
    }
  }

  function logout() {
    localStorage.removeItem("marketsphere_token");
    localStorage.removeItem("marketsphere_user");
    window.location.href = "/";
  }

  const navigation: { id: Tab; label: string; icon: string }[] = [
    { id: "dashboard", label: "Overview", icon: "▦" },
    { id: "users", label: "Users", icon: "♙" },
    { id: "sellers", label: "Sellers", icon: "♧" },
    { id: "products", label: "Products", icon: "▣" },
    { id: "orders", label: "Orders", icon: "▤" },
  ];

  if (!token) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl p-8 text-center max-w-md w-full">
          <h1 className="text-2xl font-bold text-slate-900">
            Admin Dashboard
          </h1>
          <p className="mt-3 text-slate-500">
            Please login first to access the admin dashboard.
          </p>
          <a
            href="/"
            className="inline-block mt-6 bg-indigo-600 text-white px-6 py-3 rounded-xl"
          >
            Go to Login
          </a>
        </div>
      </div>
    );
  }

  if (user && user.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6">
        <div className="bg-white rounded-2xl p-8 text-center">
          <h1 className="text-2xl font-bold text-red-600">Access Denied</h1>
          <p className="text-slate-500 mt-2">
            You don&apos;t have permission to access this page.
          </p>
          <a href="/" className="text-indigo-600 mt-4 inline-block">
            Return to Store
          </a>
        </div>
      </div>
    );
  }

  const stats = data?.stats ?? {};

  let rows: AdminRow[] = [];

  if (tab === "users") rows = data?.users ?? [];
  if (tab === "sellers") rows = data?.sellers ?? [];
  if (tab === "products") rows = data?.products ?? [];
  if (tab === "orders") rows = data?.orders ?? [];

  const filteredRows = rows.filter((row) => {
    const matchesSearch =
      !search.trim() ||
      JSON.stringify(row).toLowerCase().includes(search.toLowerCase());

    const matchesFilter = !filter || row.status === filter;

    return matchesSearch && matchesFilter;
  });

  const statCards = [
    {
      title: "Total Users",
      value: stats.total_users ?? 0,
      icon: "♙",
      color: "bg-blue-100 text-blue-700",
    },
    {
      title: "Total Sellers",
      value: stats.total_sellers ?? 0,
      icon: "♧",
      color: "bg-purple-100 text-purple-700",
    },
    {
      title: "Total Products",
      value: stats.total_products ?? 0,
      icon: "▣",
      color: "bg-amber-100 text-amber-700",
    },
    {
      title: "Total Orders",
      value: stats.total_orders ?? 0,
      icon: "▤",
      color: "bg-green-100 text-green-700",
    },
    {
      title: "Revenue",
      value: `₹${Number(stats.total_revenue ?? 0).toLocaleString("en-IN")}`,
      icon: "₹",
      color: "bg-emerald-100 text-emerald-700",
    },
    {
      title: "Pending Sellers",
      value: stats.pending_seller_applications ?? 0,
      icon: "◷",
      color: "bg-red-100 text-red-700",
    },
  ];

  function badge(status?: string) {
    const colors: Record<string, string> = {
      approved: "bg-green-100 text-green-700",
      active: "bg-green-100 text-green-700",
      delivered: "bg-green-100 text-green-700",
      rejected: "bg-red-100 text-red-700",
      cancelled: "bg-red-100 text-red-700",
      pending: "bg-amber-100 text-amber-700",
      processing: "bg-blue-100 text-blue-700",
      shipped: "bg-purple-100 text-purple-700",
      draft: "bg-slate-100 text-slate-700",
      archived: "bg-gray-100 text-gray-700",
      refunded: "bg-orange-100 text-orange-700",
      inactive: "bg-gray-100 text-gray-700",
    };

    return (
      <span
        className={`px-3 py-1 rounded-full text-xs font-semibold ${
          colors[status ?? ""] || "bg-slate-100 text-slate-600"
        }`}
      >
        {status || "N/A"}
      </span>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <aside className="fixed left-0 top-0 h-screen w-64 bg-slate-950 text-white hidden md:flex flex-col">
        <div className="px-6 py-7 border-b border-slate-800">
          <h1 className="text-2xl font-bold">
            Market<span className="text-indigo-400">Sphere</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">Admin Control Panel</p>
        </div>

        <nav className="p-4 space-y-2">
          {navigation.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setTab(item.id);
                setSearch("");
                setFilter("");
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition ${
                tab === item.id
                  ? "bg-indigo-600 text-white"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              <span className="text-xl">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="mt-auto p-4 border-t border-slate-800">
          <a
            href="/"
            className="block px-4 py-3 text-slate-300 hover:bg-slate-800 rounded-xl"
          >
            ← View Store
          </a>

          <button
            onClick={logout}
            className="w-full text-left px-4 py-3 text-red-400 hover:bg-slate-800 rounded-xl mt-2"
          >
            ↪ Logout
          </button>
        </div>
      </aside>

      <main className="md:ml-64 p-4 sm:p-6 lg:p-8">
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <p className="text-sm text-slate-500">MarketSphere / Admin</p>
            <h1 className="text-3xl font-bold text-slate-900 mt-1">
              {navigation.find((item) => item.id === tab)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={loadData}
              className="px-4 py-2 border border-slate-300 rounded-xl bg-white hover:bg-slate-50"
            >
              ↻ Refresh
            </button>

            <div className="bg-white rounded-xl border px-4 py-2">
              <p className="text-sm font-semibold text-slate-900">
                {user?.full_name || "Administrator"}
              </p>
              <p className="text-xs text-indigo-600">Administrator</p>
            </div>
          </div>
        </header>

        <div className="md:hidden flex gap-2 overflow-x-auto pb-4 mb-4">
          {navigation.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setTab(item.id);
                setSearch("");
                setFilter("");
              }}
              className={`whitespace-nowrap px-4 py-2 rounded-xl ${
                tab === item.id
                  ? "bg-indigo-600 text-white"
                  : "bg-white text-slate-700"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {message && (
          <div className="mb-5 bg-blue-50 text-blue-800 border border-blue-200 rounded-xl p-4 flex justify-between">
            <span>{message}</span>
            <button onClick={() => setMessage("")}>✕</button>
          </div>
        )}

        {tab === "dashboard" && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {statCards.map((card) => (
                <div
                  key={card.title}
                  className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-500">{card.title}</p>
                      <h2 className="text-3xl font-bold text-slate-900 mt-2">
                        {card.value}
                      </h2>
                    </div>
                    <div
                      className={`h-14 w-14 rounded-2xl flex items-center justify-center text-2xl ${card.color}`}
                    >
                      {card.icon}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mt-8">
              <section className="bg-white rounded-2xl p-6 shadow-sm border">
                <h2 className="font-bold text-lg text-slate-900 mb-5">
                  Order Status Overview
                </h2>

                <div className="space-y-4">
                  {(data?.order_stats ?? []).map((item) => (
                    <div
                      key={item.status}
                      className="flex justify-between items-center"
                    >
                      <div className="flex items-center gap-3">
                        {badge(item.status)}
                      </div>
                      <span className="font-bold text-slate-900">
                        {item.count}
                      </span>
                    </div>
                  ))}

                  {!data?.order_stats?.length && (
                    <p className="text-slate-500">No orders available.</p>
                  )}
                </div>
              </section>

              <section className="bg-white rounded-2xl p-6 shadow-sm border">
                <h2 className="font-bold text-lg text-slate-900 mb-5">
                  Recent Orders
                </h2>

                <div className="space-y-4">
                  {(data?.recent_orders ?? []).map((order) => (
                    <div
                      key={order.id}
                      className="flex justify-between gap-4 border-b pb-4 last:border-0"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {order.order_number}
                        </p>
                        <p className="text-sm text-slate-500">
                          {order.full_name}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="font-semibold">
                          ₹{Number(order.total_amount ?? 0).toLocaleString("en-IN")}
                        </p>
                        {badge(order.status)}
                      </div>
                    </div>
                  ))}

                  {!data?.recent_orders?.length && (
                    <p className="text-slate-500">No recent orders.</p>
                  )}
                </div>
              </section>
            </div>

            <section className="bg-white rounded-2xl p-6 shadow-sm border mt-6">
              <h2 className="font-bold text-lg mb-5 text-slate-900">
                Monthly Sales
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-sm text-slate-500 border-b">
                      <th className="pb-3">Month</th>
                      <th className="pb-3">Orders</th>
                      <th className="pb-3">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data?.monthly_sales ?? []).map((item) => (
                      <tr key={item.month} className="border-b last:border-0">
                        <td className="py-3 font-medium">{item.month}</td>
                        <td className="py-3">{item.orders}</td>
                        <td className="py-3 font-semibold">
                          ₹{Number(item.revenue ?? 0).toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {tab !== "dashboard" && (
          <div className="bg-white border rounded-2xl p-4 mb-6 flex flex-col sm:flex-row gap-3">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${tab}...`}
              className="flex-1 border rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500"
            />

            {(tab === "sellers" || tab === "products" || tab === "orders") && (
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="border rounded-xl px-4 py-3 bg-white"
              >
                <option value="">All statuses</option>

                {tab === "sellers" && (
                  <>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </>
                )}

                {tab === "products" && (
                  <>
                    <option value="active">Active</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                    <option value="inactive">Inactive</option>
                  </>
                )}

                {tab === "orders" && (
                  <>
                    <option value="pending">Pending</option>
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="refunded">Refunded</option>
                  </>
                )}
              </select>
            )}
          </div>
        )}

        {tab === "users" && (
          <section className="bg-white border rounded-2xl overflow-hidden">
            <div className="p-5 border-b">
              <h2 className="font-bold text-lg">Users Management</h2>
              <p className="text-sm text-slate-500 mt-1">
                Manage user accounts and permissions.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="p-4">User</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Role</th>
                    <th className="p-4">Seller</th>
                    <th className="p-4">Joined</th>
                    <th className="p-4">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((row) => (
                    <tr key={row.id} className="border-t">
                      <td className="p-4 font-medium">{row.full_name}</td>
                      <td className="p-4">{row.email}</td>
                      <td className="p-4">
                        <select
                          value={row.role ?? "customer"}
                          onChange={(e) =>
                            updateStatus(
                              `/admin/users/${row.id}/role`,
                              { role: e.target.value },
                              "User role updated"
                            )
                          }
                          className="border rounded-lg p-2"
                          disabled={row.id === user?.id}
                        >
                          <option value="customer">Customer</option>
                          <option value="seller">Seller</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="p-4">
                        {row.is_seller ? badge(row.seller_status) : "No"}
                      </td>
                      <td className="p-4">
                        {row.created_at
                          ? new Date(row.created_at).toLocaleDateString()
                          : "-"}
                      </td>
                      <td className="p-4">
                        {row.id === user?.id ? (
                          <span className="text-xs text-slate-400">
                            Current account
                          </span>
                        ) : (
                          <span className="text-xs text-slate-500">
                            Role editable
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === "sellers" && (
          <section className="bg-white border rounded-2xl overflow-hidden">
            <div className="p-5 border-b">
              <h2 className="font-bold text-lg">Seller Applications</h2>
              <p className="text-sm text-slate-500 mt-1">
                Review and approve marketplace sellers.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="p-4">Store</th>
                    <th className="p-4">Owner</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Description</th>
                    <th className="p-4">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((seller) => (
                    <tr key={seller.id} className="border-t">
                      <td className="p-4 font-semibold">{seller.store_name}</td>
                      <td className="p-4">{seller.full_name}</td>
                      <td className="p-4">{seller.email}</td>
                      <td className="p-4">{badge(seller.status)}</td>
                      <td className="p-4 max-w-xs">
                        {seller.store_description || "-"}
                      </td>
                      <td className="p-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() =>
                              updateStatus(
                                `/admin/sellers/${seller.id}/status`,
                                { status: "approved" },
                                "Seller approved successfully"
                              )
                            }
                            className="bg-green-600 text-white px-3 py-2 rounded-lg hover:bg-green-700"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() =>
                              updateStatus(
                                `/admin/sellers/${seller.id}/status`,
                                { status: "rejected" },
                                "Seller rejected"
                              )
                            }
                            className="bg-red-600 text-white px-3 py-2 rounded-lg hover:bg-red-700"
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === "products" && (
          <section className="bg-white border rounded-2xl overflow-hidden">
            <div className="p-5 border-b">
              <h2 className="font-bold text-lg">Products Management</h2>
              <p className="text-sm text-slate-500 mt-1">
                Monitor and moderate marketplace products.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="p-4">Product</th>
                    <th className="p-4">SKU</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Seller</th>
                    <th className="p-4">Price</th>
                    <th className="p-4">Inventory</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Update</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((product) => (
                    <tr key={product.id} className="border-t">
                      <td className="p-4 font-medium">{product.name}</td>
                      <td className="p-4">{product.sku || "-"}</td>
                      <td className="p-4">{product.category_name || "-"}</td>
                      <td className="p-4">
                        {product.seller_name || product.seller_full_name || "-"}
                      </td>
                      <td className="p-4 font-semibold">
                        ₹{Number(product.price ?? 0).toLocaleString("en-IN")}
                      </td>
                      <td className="p-4">{product.quantity ?? 0}</td>
                      <td className="p-4">{badge(product.status)}</td>
                      <td className="p-4">
                        <select
                          value={product.status ?? "active"}
                          onChange={(e) =>
                            updateStatus(
                              `/admin/products/${product.id}/status`,
                              { status: e.target.value },
                              "Product status updated"
                            )
                          }
                          className="border rounded-lg p-2"
                        >
                          <option value="active">Active</option>
                          <option value="draft">Draft</option>
                          <option value="archived">Archived</option>
                          <option value="inactive">Inactive</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === "orders" && (
          <section className="bg-white border rounded-2xl overflow-hidden">
            <div className="p-5 border-b">
              <h2 className="font-bold text-lg">Orders Management</h2>
              <p className="text-sm text-slate-500 mt-1">
                View orders and manage order fulfillment.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="p-4">Order</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Items</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Update</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((order) => (
                    <tr key={order.id} className="border-t">
                      <td className="p-4 font-semibold">{order.order_number}</td>
                      <td className="p-4">{order.customer_name}</td>
                      <td className="p-4">{order.customer_email}</td>
                      <td className="p-4">{order.item_count}</td>
                      <td className="p-4 font-semibold">
                        ₹{Number(order.total_amount ?? 0).toLocaleString("en-IN")}
                      </td>
                      <td className="p-4">{badge(order.status)}</td>
                      <td className="p-4">
                        <select
                          value={order.status ?? "pending"}
                          onChange={(e) =>
                            updateStatus(
                              `/admin/orders/${order.id}/status`,
                              { status: e.target.value },
                              "Order status updated"
                            )
                          }
                          className="border rounded-lg p-2"
                        >
                          <option value="pending">Pending</option>
                          <option value="processing">Processing</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                          <option value="refunded">Refunded</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {loading && (
          <div className="py-12 text-center text-slate-500">
            Loading data...
          </div>
        )}

        {!loading && tab !== "dashboard" && filteredRows.length === 0 && (
          <div className="bg-white rounded-2xl border mt-4 p-12 text-center">
            <div className="text-4xl mb-3">📭</div>
            <h3 className="font-semibold text-lg">No records found</h3>
            <p className="text-slate-500 mt-2">
              No data matches your search or selected filter.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}