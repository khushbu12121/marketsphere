/* eslint react-hooks/set-state-in-effect: off, @next/next/no-html-link-for-pages: off, @next/next/no-location-assign-relative-destination: off, react-hooks/exhaustive-deps: off, @typescript-eslint/no-unused-vars: off */
"use client";

import { useEffect, useState } from "react";

const API = "http://localhost:5000/api";

type Product = {
  id: string;
  name: string;
  category_name: string;
  price: number | string;
  compare_at_price?: number | string | null;
  description?: string;
  seller_name?: string;
};

type User = {
  id: string;
  full_name: string;
  email: string;
  role: string;
};

type CartItem = {
  id: string;
  product_id: string;
  name: string;
  price: string | number;
  quantity: number;
  subtotal: string | number;
};

type Order = {
  id: string;
  order_number: string;
  status: string;
  total_amount: string | number;
  created_at: string;
};

const categories = [
  "All Products",
  "Electronics",
  "Fashion",
  "Home & Living",
  "Beauty",
  "Sports",
];

function money(value: number | string) {
  return "₹" + Number(value).toLocaleString("en-IN");
}

function getEmoji(category: string, name: string) {
  const n = name.toLowerCase();
  const c = category.toLowerCase();

  if (n.includes("headphone")) return "🎧";
  if (n.includes("watch")) return "⌚";
  if (n.includes("shoe")) return "👟";
  if (n.includes("backpack")) return "🎒";
  if (n.includes("lamp")) return "💡";
  if (n.includes("skincare")) return "🧴";
  if (n.includes("yoga")) return "🧘";
  if (n.includes("phone")) return "📱";

  if (c.includes("electronic")) return "📱";
  if (c.includes("fashion")) return "👕";
  if (c.includes("beauty")) return "🧴";
  if (c.includes("home")) return "🏠";
  if (c.includes("sport")) return "⚽";

  return "🛍️";
}

function getBackground(category: string) {
  const c = category.toLowerCase();

  if (c.includes("electronic")) return "bg-violet-100";
  if (c.includes("fashion")) return "bg-amber-100";
  if (c.includes("beauty")) return "bg-pink-100";
  if (c.includes("home")) return "bg-orange-100";
  if (c.includes("sport")) return "bg-teal-100";

  return "bg-blue-100";
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [activeCategory, setActiveCategory] = useState("All Products");
  const [search, setSearch] = useState("");

  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [cartLoading, setCartLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [authOpen, setAuthOpen] = useState(false);
  const [registerMode, setRegisterMode] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Load stored login
  useEffect(() => {
    const storedToken = localStorage.getItem("marketsphere_token");
    const storedUser = localStorage.getItem("marketsphere_user");

    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    }
  }, []);

  // Fetch products
  useEffect(() => {
    async function fetchProducts() {
      try {
        const response = await fetch(`${API}/products`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Could not load products");
        }

        setProducts(data.products || []);
      } catch (e) {
        setError("Unable to load products. Check that the API is running.");
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, []);

  // Fetch cart when user logs in
  useEffect(() => {
    if (token && user) {
      loadCart();
    }
  }, [token, user]);

  async function loadCart() {
    if (!token || !user) return;

    try {
      const response = await fetch(`${API}/cart/${user.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        setCart(data.cart || []);
      }
    } catch {
      console.error("Cart loading failed");
    }
  }

  async function handleAuth() {
    setAuthLoading(true);
    setMessage("");
    setError("");

    try {
      const endpoint = registerMode ? "register" : "login";

      const body = registerMode
        ? { full_name: fullName, email, password }
        : { email, password };

      const response = await fetch(`${API}/auth/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed");
      }

      if (registerMode) {
        setMessage("Registration successful! Please login.");
        setRegisterMode(false);
        setPassword("");
        return;
      }

      localStorage.setItem("marketsphere_token", data.token);
      localStorage.setItem("marketsphere_user", JSON.stringify(data.user));

      setToken(data.token);
      setUser(data.user);
      setAuthOpen(false);
      setEmail("");
      setPassword("");
      setMessage(`Welcome, ${data.user.full_name}!`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setAuthLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem("marketsphere_token");
    localStorage.removeItem("marketsphere_user");

    setToken("");
    setUser(null);
    setCart([]);
    setOrders([]);
    setCartOpen(false);
    setOrdersOpen(false);
    setMessage("You have been logged out.");
  }

  async function addToCart(productId: string) {
    if (!user || !token) {
      setAuthOpen(true);
      setMessage("Please login to add products to your cart.");
      return;
    }

    setCartLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/cart/${user.id}/items`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId,
          quantity: 1,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not add product");
      }

      await loadCart();
      setMessage("Product added to cart!");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Add to cart failed");
    } finally {
      setCartLoading(false);
    }
  }

  async function updateQuantity(itemId: string, quantity: number) {
    if (quantity < 1) return;

    try {
      const response = await fetch(`${API}/cart/items/${itemId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ quantity }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Update failed");
      }

      await loadCart();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update cart");
    }
  }

  async function removeFromCart(itemId: string) {
    try {
      const response = await fetch(`${API}/cart/items/${itemId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Could not remove item");
      }

      await loadCart();
      setMessage("Item removed from cart.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Remove failed");
    }
  }

  async function checkout() {
    if (!user || !token) return;

    if (cart.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    setCartLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/orders/checkout/${user.id}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Checkout failed");
      }

      setCart([]);
      setCartOpen(false);
      setMessage(`Order placed successfully! Order: ${data.order.order_number}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed");
    } finally {
      setCartLoading(false);
    }
  }

  async function loadOrders() {
    if (!user || !token) return;

    try {
      const response = await fetch(`${API}/orders/${user.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load orders");
      }

      setOrders(data.orders || []);
      setOrdersOpen(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load orders");
    }
  }

  function toggleWishlist(id: string) {
    setWishlist((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  }

  const filteredProducts = products.filter((product) => {
    const categoryMatch =
      activeCategory === "All Products" ||
      product.category_name === activeCategory;

    const searchMatch =
      product.name.toLowerCase().includes(search.toLowerCase()) ||
      (product.category_name || "")
        .toLowerCase()
        .includes(search.toLowerCase());

    return categoryMatch && searchMatch;
  });

  const cartCount = cart.reduce(
    (total, item) => total + Number(item.quantity),
    0
  );

  const cartTotal = cart.reduce(
    (total, item) => total + Number(item.subtotal),
    0
  );

  return (
    <main className="min-h-screen bg-[#f8f9fc] text-gray-900">

      {/* Announcement */}
      <div className="bg-[#172554] px-4 py-2 text-center text-sm text-white">
        ✨ Free shipping on orders above ₹999 | Use code{" "}
        <strong>MARKET10</strong> for 10% off
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">

          <a href="#" className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-xl font-bold text-white">
              M
            </div>

            <div>
              <h1 className="text-xl font-extrabold">
                Market<span className="text-indigo-600">Sphere</span>
              </h1>
              <p className="text-[10px] tracking-[2px] text-gray-500">
                SHOP SMARTER
              </p>
            </div>
          </a>

          <div className="hidden max-w-xl flex-1 md:flex">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="w-full rounded-xl border bg-gray-50 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center gap-2">
            {user ? (
  <div className="hidden sm:flex items-center gap-3">
    <span className="text-sm font-medium">
      Hi, {user.full_name.split(" ")[0]}
    </span>

    <button
      onClick={() => window.location.href = "/seller"}
      className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100"
    >
      🏪 Seller
    </button>

    <button
      onClick={loadOrders}
      className="rounded-lg border px-3 py-2 text-sm hover:bg-gray-50"
    >
      Orders
    </button>

    <button
      onClick={logout}
      className="text-sm text-gray-500 hover:text-red-600"
    >
      Logout
    </button>
  </div>
) : (
              <button
                onClick={() => setAuthOpen(true)}
                className="rounded-lg border px-3 py-2 text-sm font-medium hover:bg-gray-50"
              >
                👤 Login
              </button>
            )}

            <button
              onClick={() => {
                if (!user) {
                  setAuthOpen(true);
                } else {
                  setCartOpen(true);
                }
              }}
              className="relative rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              🛒 Cart
              {cartCount > 0 && (
                <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-orange-500 text-xs font-bold">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="px-5 pb-3 md:hidden">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="w-full rounded-xl border bg-gray-50 px-4 py-3 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        <nav className="mx-auto flex max-w-7xl gap-6 overflow-x-auto px-5 pb-3 text-sm">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`whitespace-nowrap ${
                activeCategory === category
                  ? "font-bold text-indigo-600"
                  : "text-gray-500 hover:text-indigo-600"
              }`}
            >
              {category}
            </button>
          ))}
        </nav>
      </header>

      {/* Messages */}
      {(message || error) && (
        <div className="mx-auto mt-4 max-w-7xl px-5">
          <div
            className={`rounded-xl px-4 py-3 text-sm ${
              error
                ? "bg-red-50 text-red-700"
                : "bg-green-50 text-green-700"
            }`}
          >
            {error || message}
            <button
              onClick={() => {
                setMessage("");
                setError("");
              }}
              className="ml-3 font-bold"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-5 py-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-950 via-indigo-800 to-violet-700 px-8 py-14 text-white md:px-16 md:py-20">
          <div className="relative z-10 max-w-xl">
            <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold">
              ✨ THE BIGGEST SALE OF THE SEASON
            </span>

            <h2 className="mt-6 text-4xl font-extrabold leading-tight md:text-6xl">
              Discover.
              <br />
              Shop. <span className="text-indigo-300">Enjoy.</span>
            </h2>

            <p className="mt-5 max-w-md text-sm leading-7 text-indigo-100 md:text-base">
              Explore products from trusted sellers.
              Find everything you love, all in one place.
            </p>

            <button
              onClick={() =>
                document
                  .getElementById("products")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
              className="mt-8 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-indigo-900 hover:bg-indigo-50"
            >
              Shop Now →
            </button>
          </div>

          <div className="absolute -right-20 -top-24 h-80 w-80 rounded-full border border-white/10" />
          <div className="absolute -right-10 -top-14 h-64 w-64 rounded-full border border-white/10" />

          <div className="absolute bottom-8 right-10 hidden text-[180px] opacity-20 lg:block">
            🛍️
          </div>

          <div className="absolute bottom-12 right-44 hidden rounded-2xl bg-white/10 p-5 backdrop-blur-md lg:block">
            <p className="text-xs text-indigo-100">Special offer</p>
            <p className="text-3xl font-extrabold">Up to 50%</p>
            <p className="text-xs text-indigo-100">OFF on selected products</p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-5 pb-8 md:grid-cols-4">
        {[
          ["🚚", "Free Shipping", "On orders above ₹999"],
          ["🔒", "Secure Shopping", "Protected checkout"],
          ["↩️", "Easy Returns", "Customer-friendly"],
          ["⭐", "Quality Products", "Trusted marketplace"],
        ].map(([icon, title, subtitle]) => (
          <div
            key={title}
            className="rounded-2xl border bg-white p-5"
          >
            <span className="text-2xl">{icon}</span>
            <h3 className="mt-2 font-bold">{title}</h3>
            <p className="mt-1 text-xs text-gray-500">{subtitle}</p>
          </div>
        ))}
      </section>

      {/* Products */}
      <section id="products" className="mx-auto max-w-7xl px-5 py-8">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <p className="text-sm font-semibold text-indigo-600">
              OUR COLLECTION
            </p>
            <h2 className="mt-1 text-3xl font-extrabold">
              Explore Products
            </h2>
          </div>

          <p className="text-sm text-gray-500">
            {filteredProducts.length} products
          </p>
        </div>

        {loading && (
          <div className="py-20 text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
            <p className="mt-4 text-gray-500">Loading products...</p>
          </div>
        )}

        {!loading && error && products.length === 0 && (
          <div className="rounded-2xl bg-white py-16 text-center">
            <p className="text-4xl">⚠️</p>
            <h3 className="mt-4 text-xl font-bold">Unable to load products</h3>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 rounded-lg bg-indigo-600 px-5 py-2 text-white"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && filteredProducts.length > 0 && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {filteredProducts.map((product) => {
              const price = Number(product.price);
              const oldPrice = Number(product.compare_at_price || 0);
              const discount =
                oldPrice > price
                  ? Math.round(((oldPrice - price) / oldPrice) * 100)
                  : 0;

              return (
                <article
                  key={product.id}
                  className="group overflow-hidden rounded-2xl border bg-white transition hover:-translate-y-1 hover:shadow-xl"
                >
                  <div
                    className={`relative flex h-44 items-center justify-center sm:h-56 ${getBackground(product.category_name)}`}
                  >
                    <span className="text-7xl transition group-hover:scale-110">
                      {getEmoji(product.category_name, product.name)}
                    </span>

                    {discount > 0 && (
                      <span className="absolute left-3 top-3 rounded-md bg-indigo-600 px-2 py-1 text-xs font-bold text-white">
                        {discount}% OFF
                      </span>
                    )}

                    <button
                      onClick={() => toggleWishlist(product.id)}
                      className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow"
                    >
                      {wishlist.includes(product.id) ? "❤️" : "♡"}
                    </button>
                  </div>

                  <div className="p-4">
                    <p className="text-xs text-gray-400">
                      {product.category_name}
                    </p>

                    <h3 className="mt-1 line-clamp-2 min-h-10 text-sm font-semibold">
                      {product.name}
                    </h3>

                    {product.seller_name && (
                      <p className="mt-1 text-xs text-gray-400">
                        Sold by {product.seller_name}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="text-lg font-bold">
                        {money(price)}
                      </span>

                      {oldPrice > price && (
                        <span className="text-xs text-gray-400 line-through">
                          {money(oldPrice)}
                        </span>
                      )}
                    </div>

                    <button
                      disabled={cartLoading}
                      onClick={() => addToCart(product.id)}
                      className="mt-4 w-full rounded-xl bg-gray-900 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-600 disabled:opacity-50"
                    >
                      {cartLoading ? "Please wait..." : "+ Add to Cart"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!loading && !error && filteredProducts.length === 0 && (
          <div className="rounded-2xl bg-white py-16 text-center">
            <p className="text-5xl">🔍</p>
            <h3 className="mt-4 text-xl font-bold">No products found</h3>
            <p className="mt-2 text-sm text-gray-500">
              Try another search or category.
            </p>

            <button
              onClick={() => {
                setSearch("");
                setActiveCategory("All Products");
              }}
              className="mt-4 rounded-lg bg-indigo-600 px-5 py-2 text-sm text-white"
            >
              Clear Filters
            </button>
          </div>
        )}
      </section>

      {/* Newsletter */}
      <section className="bg-indigo-950 px-5 py-14 text-white">
        <div className="mx-auto max-w-7xl text-center">
          <p className="text-sm font-semibold text-indigo-300">
            JOIN THE MARKETSPHERE COMMUNITY
          </p>
          <h2 className="mt-3 text-3xl font-extrabold">
            Deals you don&apos;t want to miss.
          </h2>
          <p className="mt-3 text-sm text-indigo-200">
            Discover exclusive offers and the latest trends.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white px-5 py-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 border-t pt-6 sm:flex-row">
          <div>
            <h2 className="font-extrabold">
              Market<span className="text-indigo-600">Sphere</span>
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Your one-stop marketplace for everything.
            </p>
          </div>

          <p className="text-xs text-gray-400">
            © 2026 MarketSphere. All rights reserved.
          </p>
        </div>
      </footer>

      {/* Authentication Modal */}
      {authOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex justify-between">
              <h2 className="text-2xl font-bold">
                {registerMode ? "Create Account" : "Welcome Back"}
              </h2>

              <button
                onClick={() => setAuthOpen(false)}
                className="text-xl text-gray-400"
              >
                ✕
              </button>
            </div>

            <p className="mt-2 text-sm text-gray-500">
              {registerMode
                ? "Create your MarketSphere account"
                : "Login to continue shopping"}
            </p>

            {registerMode && (
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full name"
                className="mt-5 w-full rounded-xl border px-4 py-3"
              />
            )}

            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              placeholder="Email address"
              className="mt-4 w-full rounded-xl border px-4 py-3"
            />

            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              placeholder="Password (minimum 8 characters)"
              className="mt-4 w-full rounded-xl border px-4 py-3"
            />

            <button
              disabled={authLoading}
              onClick={handleAuth}
              className="mt-5 w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {authLoading
                ? "Please wait..."
                : registerMode
                ? "Create Account"
                : "Login"}
            </button>

            <button
              onClick={() => {
                setRegisterMode(!registerMode);
                setError("");
                setMessage("");
              }}
              className="mt-4 w-full text-sm text-indigo-600"
            >
              {registerMode
                ? "Already have an account? Login"
                : "New user? Create an account"}
            </button>
          </div>
        </div>
      )}

      {/* Cart Modal */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
          <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b p-5">
              <h2 className="text-xl font-bold">
                Shopping Cart ({cartCount})
              </h2>

              <button
                onClick={() => setCartOpen(false)}
                className="text-xl"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {cart.length === 0 ? (
                <div className="py-20 text-center">
                  <p className="text-5xl">🛒</p>
                  <h3 className="mt-4 text-xl font-bold">
                    Your cart is empty
                  </h3>
                  <button
                    onClick={() => setCartOpen(false)}
                    className="mt-5 rounded-lg bg-indigo-600 px-5 py-2 text-white"
                  >
                    Continue Shopping
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {cart.map((item) => (
                    <div
                      key={item.id}
                      className="flex gap-4 rounded-xl border p-4"
                    >
                      <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-indigo-100 text-3xl">
                        🛍️
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold">{item.name}</h3>
                        <p className="mt-1 text-sm">
                          {money(item.price)}
                        </p>

                        <div className="mt-3 flex items-center gap-3">
                          <button
                            onClick={() =>
                              updateQuantity(item.id, item.quantity - 1)
                            }
                            disabled={item.quantity <= 1}
                            className="rounded border px-3 py-1 disabled:opacity-30"
                          >
                            −
                          </button>

                          <span>{item.quantity}</span>

                          <button
                            onClick={() =>
                              updateQuantity(item.id, item.quantity + 1)
                            }
                            className="rounded border px-3 py-1"
                          >
                            +
                          </button>

                          <button
                            onClick={() => removeFromCart(item.id)}
                            className="ml-auto text-sm text-red-500"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t p-5">
                <div className="flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span>{money(cartTotal)}</span>
                </div>

                <p className="mt-1 text-xs text-gray-500">
                  Taxes/shipping are not included in this demo.
                </p>

                <button
                  disabled={cartLoading}
                  onClick={checkout}
                  className="mt-4 w-full rounded-xl bg-indigo-600 py-3 font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {cartLoading ? "Processing..." : "Place Order"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Orders Modal */}
      {ordersOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">My Orders</h2>
              <button
                onClick={() => setOrdersOpen(false)}
                className="text-xl"
              >
                ✕
              </button>
            </div>

            {orders.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-4xl">📦</p>
                <p className="mt-3 text-gray-500">No orders yet.</p>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-xl border p-4"
                  >
                    <div className="flex flex-wrap justify-between gap-2">
                      <strong>{order.order_number}</strong>
                      <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                        {order.status}
                      </span>
                    </div>

                    <p className="mt-2 text-lg font-bold">
                      {money(order.total_amount)}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {new Date(order.created_at).toLocaleString("en-IN")}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

    </main>
  );
}
