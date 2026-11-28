/* eslint react-hooks/set-state-in-effect: off, @next/next/no-html-link-for-pages: off, @next/next/no-location-assign-relative-destination: off, react-hooks/exhaustive-deps: off, @typescript-eslint/no-unused-vars: off */
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

const API = "http://localhost:5000/api";

const CATEGORIES = [
  { id: "2738e867-c064-419c-a286-57664356b516", name: "Electronics" },
  { id: "34611c3c-949c-4e31-8aea-dc565c5c6d82", name: "Fashion" },
  { id: "20212ef7-4a9a-4878-b19d-95707d86e60c", name: "Home & Living" },
  { id: "61a40932-2f73-47a2-9d83-a4dd53d68fda", name: "Beauty" },
];

type Seller = {
  id: string;
  store_name: string;
  store_description?: string;
  status: string;
};

type Product = {
  id: string;
  name: string;
  description?: string;
  category_id?: string;
  category_name?: string;
  price: number | string;
  compare_at_price?: number | string | null;
  sku?: string;
  status?: string;
  quantity: number;
  reserved_quantity?: number;
};

const emptyProduct = {
  category_id: CATEGORIES[0].id,
  name: "",
  description: "",
  price: "",
  compare_at_price: "",
  sku: "",
  quantity: "0",
};

function money(value: number | string | null | undefined) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

export default function SellerDashboard() {
  const [token, setToken] = useState("");
  const [seller, setSeller] = useState<Seller | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [applicationForm, setApplicationForm] = useState({
    store_name: "",
    store_description: "",
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const savedToken = localStorage.getItem("marketsphere_token");
    if (savedToken) {
      setToken(savedToken);
      loadDashboard(savedToken);
    } else {
      setLoading(false);
    }
  }, []);

  async function request(
    endpoint: string,
    method = "GET",
    body?: unknown
  ) {
    const response = await fetch(`${API}${endpoint}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || data.error || "Something went wrong");
    }

    return data;
  }

  async function loadDashboard(authToken = token) {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/sellers/me`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load seller information");
      }

      setSeller(data.seller || null);

      if (data.seller?.status === "approved") {
        const productResponse = await fetch(`${API}/sellers/products`, {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        });

        const productData = await productResponse.json();

        if (!productResponse.ok) {
          throw new Error(productData.message || "Unable to load products");
        }

        setProducts(productData.products || []);
      } else {
        setProducts([]);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load dashboard"
      );
    } finally {
      setLoading(false);
    }
  }

  const filteredProducts = useMemo(() => {
    return products.filter((product) =>
      `${product.name} ${product.sku || ""} ${product.category_name || ""}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [products, search]);

  const totalInventory = products.reduce(
    (sum, product) => sum + Number(product.quantity || 0),
    0
  );

  const lowStock = products.filter(
    (product) => Number(product.quantity || 0) <= 5
  ).length;

  const activeProducts = products.filter(
    (product) => product.status !== "inactive" && product.status !== "draft"
  ).length;

  function openAddModal() {
    setEditingProduct(null);
    setProductForm(emptyProduct);
    setShowModal(true);
  }

  function openEditModal(product: Product) {
    setEditingProduct(product);
    setProductForm({
      category_id: product.category_id || CATEGORIES[0].id,
      name: product.name || "",
      description: product.description || "",
      price: String(product.price ?? ""),
      compare_at_price: String(product.compare_at_price ?? ""),
      sku: product.sku || "",
      quantity: String(product.quantity ?? 0),
    });
    setShowModal(true);
  }

  async function submitProduct(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const body = {
        category_id: productForm.category_id,
        name: productForm.name.trim(),
        description: productForm.description.trim(),
        price: Number(productForm.price),
        compare_at_price: productForm.compare_at_price
          ? Number(productForm.compare_at_price)
          : null,
        sku: productForm.sku.trim() || null,
        quantity: Number(productForm.quantity),
      };

      if (editingProduct) {
        await request(
          `/sellers/products/${editingProduct.id}`,
          "PATCH",
          {
            category_id: body.category_id,
            name: body.name,
            description: body.description,
            price: body.price,
            compare_at_price: body.compare_at_price,
            sku: body.sku,
          }
        );

        if (Number(body.quantity) !== Number(editingProduct.quantity)) {
          await request(
            `/sellers/products/${editingProduct.id}/inventory`,
            "PATCH",
            { quantity: body.quantity }
          );
        }

        setSuccess("Product updated successfully!");
      } else {
        await request("/sellers/products", "POST", body);
        setSuccess("Product added successfully!");
      }

      setShowModal(false);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Product operation failed");
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteProduct(product: Product) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await request(`/sellers/products/${product.id}`, "DELETE");
      setSuccess("Product deleted successfully!");
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete product");
    }
  }

  async function applyAsSeller(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      await request("/sellers/apply", "POST", {
        store_name: applicationForm.store_name.trim(),
        store_description: applicationForm.store_description.trim(),
      });

      setSuccess("Seller application submitted successfully!");
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Application failed");
    } finally {
      setSubmitting(false);
    }
  }

  function logout() {
    localStorage.removeItem("marketsphere_token");
    localStorage.removeItem("marketsphere_user");
    window.location.href = "/";
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-violet-200 border-t-violet-600" />
          <p className="font-medium text-slate-600">Loading Seller Dashboard...</p>
        </div>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl bg-white p-8 shadow-xl text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-100 text-3xl">
            🛍️
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Seller Dashboard
          </h1>
          <p className="mt-3 text-slate-500">
            Please log in to access your seller account.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex rounded-xl bg-violet-600 px-6 py-3 font-semibold text-white hover:bg-violet-700"
          >
            Go to Store
          </Link>
        </div>
      </div>
    );
  }

  if (!seller || seller.status !== "approved") {
    return (
      <div className="min-h-screen bg-slate-50">
        <header className="border-b bg-white px-6 py-5">
          <div className="mx-auto flex max-w-6xl items-center justify-between">
            <Link href="/" className="text-xl font-extrabold text-slate-900">
              Market<span className="text-violet-600">Sphere</span>
            </Link>
            <Link href="/" className="text-sm font-medium text-slate-600 hover:text-violet-600">
              ← Back to Store
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-3xl px-5 py-12">
          <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-100 text-3xl">
              🏪
            </div>

            <h1 className="text-3xl font-bold text-slate-900">
              Become a MarketSphere Seller
            </h1>
            <p className="mt-3 text-slate-600">
              Start your own store and reach customers through MarketSphere.
            </p>

            {error && (
              <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}

            {success && (
              <div className="mt-5 rounded-xl bg-green-50 p-4 text-sm text-green-700">
                {success}
              </div>
            )}

            {seller?.status === "pending" ? (
              <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-6">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">⏳</span>
                  <div>
                    <h2 className="font-bold text-amber-900">
                      Application Under Review
                    </h2>
                    <p className="mt-1 text-sm text-amber-800">
                      Your seller application is awaiting administrator approval.
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-sm text-amber-800">
                  Store name: <strong>{seller.store_name}</strong>
                </p>
              </div>
            ) : seller?.status === "rejected" ? (
              <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6">
                <h2 className="font-bold text-red-900">
                  Application Rejected
                </h2>
                <p className="mt-2 text-sm text-red-700">
                  Your application was not approved. Please contact the
                  administrator for further information.
                </p>
              </div>
            ) : (
              <form onSubmit={applyAsSeller} className="mt-8 space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Store Name *
                  </label>
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={applicationForm.store_name}
                    onChange={(e) =>
                      setApplicationForm({
                        ...applicationForm,
                        store_name: e.target.value,
                      })
                    }
                    placeholder="e.g. Khushbu's Fashion Store"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Store Description
                  </label>
                  <textarea
                    rows={4}
                    maxLength={1000}
                    value={applicationForm.store_description}
                    onChange={(e) =>
                      setApplicationForm({
                        ...applicationForm,
                        store_description: e.target.value,
                      })
                    }
                    placeholder="Tell customers about your store..."
                    className="w-full resize-none rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                  />
                </div>

                <button
                  disabled={submitting}
                  className="w-full rounded-xl bg-violet-600 px-5 py-3.5 font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60"
                >
                  {submitting ? "Submitting..." : "Submit Seller Application"}
                </button>
              </form>
            )}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="text-xl font-extrabold text-slate-900">
            Market<span className="text-violet-600">Sphere</span>
            <span className="ml-2 text-xs font-medium text-slate-400">
              SELLER
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="hidden rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 sm:block"
            >
              View Store
            </Link>
            <button
              onClick={logout}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-red-50 hover:text-red-600"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        {/* Sidebar */}
        <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white p-5 md:block">
          <div className="mb-8 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-700 p-5 text-white">
            <p className="text-xs font-medium text-violet-200">YOUR STORE</p>
            <h2 className="mt-2 font-bold">{seller.store_name}</h2>
            <span className="mt-3 inline-flex rounded-full bg-white/20 px-3 py-1 text-xs">
              Approved Seller
            </span>
          </div>

          <nav className="space-y-2">
            {[
              { id: "overview", label: "Overview", icon: "📊" },
              { id: "products", label: "Products", icon: "📦" },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold transition ${
                  activeTab === item.id
                    ? "bg-violet-50 text-violet-700"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span>{item.icon}</span>
                {item.label}
              </button>
            ))}
          </nav>

          <div className="mt-10 rounded-2xl bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Seller tip
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Keep your product descriptions clear and inventory updated to
              improve customer experience.
            </p>
          </div>
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-violet-600">
                Seller Workspace
              </p>
              <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
                {activeTab === "overview" ? "Dashboard Overview" : "My Products"}
              </h1>
              <p className="mt-2 text-slate-500">
                Welcome back! Manage your store from here.
              </p>
            </div>

            <button
              onClick={openAddModal}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-violet-700"
            >
              <span className="text-lg">＋</span>
              Add Product
            </button>
          </div>

          {/* Notifications */}
          {error && (
            <div className="mb-5 flex items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <span>{error}</span>
              <button onClick={() => setError("")}>✕</button>
            </div>
          )}

          {success && (
            <div className="mb-5 flex items-start justify-between gap-4 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
              <span>✓ {success}</span>
              <button onClick={() => setSuccess("")}>✕</button>
            </div>
          )}

          {/* Overview */}
          {activeTab === "overview" && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: "Total Products",
                    value: products.length,
                    icon: "📦",
                    color: "bg-violet-100 text-violet-700",
                  },
                  {
                    label: "Active Products",
                    value: activeProducts,
                    icon: "✅",
                    color: "bg-green-100 text-green-700",
                  },
                  {
                    label: "Low Stock",
                    value: lowStock,
                    icon: "⚠️",
                    color: "bg-amber-100 text-amber-700",
                  },
                  {
                    label: "Inventory Units",
                    value: totalInventory,
                    icon: "📈",
                    color: "bg-blue-100 text-blue-700",
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-slate-500">{stat.label}</p>
                        <p className="mt-2 text-3xl font-extrabold text-slate-900">
                          {stat.value}
                        </p>
                      </div>
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-xl text-xl ${stat.color}`}
                      >
                        {stat.icon}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Recent Products
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Your latest listed products
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab("products")}
                    className="text-sm font-semibold text-violet-600 hover:text-violet-800"
                  >
                    View all →
                  </button>
                </div>

                {products.length === 0 ? (
                  <div className="py-12 text-center">
                    <div className="text-5xl">📦</div>
                    <h3 className="mt-4 font-bold text-slate-800">
                      No products yet
                    </h3>
                    <p className="mt-2 text-sm text-slate-500">
                      Add your first product to start selling.
                    </p>
                    <button
                      onClick={openAddModal}
                      className="mt-5 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700"
                    >
                      Add Your First Product
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {products.slice(0, 5).map((product) => (
                      <div
                        key={product.id}
                        className="flex flex-col gap-3 rounded-xl border border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-xl">
                            📦
                          </div>
                          <div>
                            <h3 className="font-semibold text-slate-900">
                              {product.name}
                            </h3>
                            <p className="text-sm text-slate-500">
                              {product.category_name || "Uncategorized"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-5 sm:justify-end">
                          <div>
                            <p className="font-bold text-slate-900">
                              {money(product.price)}
                            </p>
                            <p className="text-xs text-slate-500">
                              {product.quantity} in stock
                            </p>
                          </div>
                          <button
                            onClick={() => openEditModal(product)}
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-slate-50"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* Products */}
          {activeTab === "products" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Product Inventory
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Manage listings, pricing and inventory
                  </p>
                </div>

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search products..."
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 outline-none focus:border-violet-500 sm:max-w-xs"
                />
              </div>

              {filteredProducts.length === 0 ? (
                <div className="py-16 text-center">
                  <div className="text-5xl">🔍</div>
                  <h3 className="mt-4 font-bold text-slate-800">
                    {search ? "No matching products" : "No products listed"}
                  </h3>
                  <p className="mt-2 text-sm text-slate-500">
                    {search
                      ? "Try a different search term."
                      : "Your product inventory is currently empty."}
                  </p>
                  {!search && (
                    <button
                      onClick={openAddModal}
                      className="mt-5 rounded-xl bg-violet-600 px-5 py-2.5 font-semibold text-white hover:bg-violet-700"
                    >
                      Add Product
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left">
                    <thead>
                      <tr className="border-b border-slate-100 text-xs uppercase tracking-wider text-slate-400">
                        <th className="px-3 py-4">Product</th>
                        <th className="px-3 py-4">Category</th>
                        <th className="px-3 py-4">Price</th>
                        <th className="px-3 py-4">Inventory</th>
                        <th className="px-3 py-4">Status</th>
                        <th className="px-3 py-4 text-right">Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredProducts.map((product) => (
                        <tr
                          key={product.id}
                          className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                        >
                          <td className="px-3 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-50">
                                📦
                              </div>
                              <div>
                                <p className="font-semibold text-slate-900">
                                  {product.name}
                                </p>
                                <p className="text-xs text-slate-400">
                                  {product.sku || "No SKU"}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-3 py-4 text-sm text-slate-600">
                            {product.category_name || "—"}
                          </td>

                          <td className="px-3 py-4">
                            <p className="font-semibold text-slate-900">
                              {money(product.price)}
                            </p>
                            {product.compare_at_price &&
                              Number(product.compare_at_price) >
                                Number(product.price) && (
                                <p className="text-xs text-slate-400 line-through">
                                  {money(product.compare_at_price)}
                                </p>
                              )}
                          </td>

                          <td className="px-3 py-4">
                            <span
                              className={`font-semibold ${
                                Number(product.quantity) <= 5
                                  ? "text-amber-600"
                                  : "text-slate-700"
                              }`}
                            >
                              {product.quantity}
                            </span>
                            <p className="text-xs text-slate-400">units</p>
                          </td>

                          <td className="px-3 py-4">
                            <span className="inline-flex rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                              {product.status || "Active"}
                            </span>
                          </td>

                          <td className="px-3 py-4">
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => openEditModal(product)}
                                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-white"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => deleteProduct(product)}
                                className="rounded-lg border border-red-100 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Product Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-2xl rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Enter product details below
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={submitProduct} className="space-y-5 p-6">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Product Name *
                </label>
                <input
                  required
                  minLength={2}
                  maxLength={200}
                  value={productForm.name}
                  onChange={(e) =>
                    setProductForm({ ...productForm, name: e.target.value })
                  }
                  placeholder="Enter product name"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Category *
                </label>
                <select
                  required
                  value={productForm.category_id}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      category_id: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-violet-500"
                >
                  {CATEGORIES.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Description
                </label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      description: e.target.value,
                    })
                  }
                  placeholder="Describe your product..."
                  className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-500"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Selling Price (₹) *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={productForm.price}
                    onChange={(e) =>
                      setProductForm({ ...productForm, price: e.target.value })
                    }
                    placeholder="0.00"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Compare Price (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={productForm.compare_at_price}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        compare_at_price: e.target.value,
                      })
                    }
                    placeholder="Optional"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    SKU
                  </label>
                  <input
                    maxLength={100}
                    value={productForm.sku}
                    onChange={(e) =>
                      setProductForm({ ...productForm, sku: e.target.value })
                    }
                    placeholder="Product SKU"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Stock Quantity *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="1"
                    value={productForm.quantity}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        quantity: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-500"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  disabled={submitting}
                  type="submit"
                  className="rounded-xl bg-violet-600 px-6 py-3 font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                >
                  {submitting
                    ? "Saving..."
                    : editingProduct
                    ? "Save Changes"
                    : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
