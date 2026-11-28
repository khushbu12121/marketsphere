
"use client";

import { useEffect, useState } from "react";

type Product = {
  id: string;
  name: string;
  category_name: string;
  price: string | number;
  compare_at_price?: string | number | null;
  description?: string;
  sku?: string;
  seller_name?: string;
  status?: string;
};

const categories = [
  "All Products",
  "Electronics",
  "Fashion",
  "Home & Living",
  "Beauty",
  "Sports",
];

function getEmoji(category: string, name: string) {
  const product = name.toLowerCase();
  const cat = category.toLowerCase();

  if (product.includes("headphone")) return "🎧";
  if (product.includes("watch")) return "⌚";
  if (product.includes("shoe") || product.includes("sneaker")) return "👟";
  if (product.includes("backpack")) return "🎒";
  if (product.includes("lamp")) return "💡";
  if (product.includes("skincare")) return "🧴";
  if (product.includes("yoga")) return "🧘";
  if (product.includes("phone")) return "📱";

  if (cat.includes("electronic")) return "📱";
  if (cat.includes("fashion")) return "👕";
  if (cat.includes("beauty")) return "🧴";
  if (cat.includes("home")) return "🏠";
  if (cat.includes("sport")) return "⚽";

  return "🛍️";
}

function getBackground(category: string) {
  const cat = category.toLowerCase();

  if (cat.includes("electronic")) return "bg-violet-100";
  if (cat.includes("fashion")) return "bg-amber-100";
  if (cat.includes("beauty")) return "bg-pink-100";
  if (cat.includes("home")) return "bg-orange-100";
  if (cat.includes("sport")) return "bg-teal-100";

  return "bg-blue-100";
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [activeCategory, setActiveCategory] = useState("All Products");
  const [search, setSearch] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch products from backend API
  useEffect(() => {
    async function fetchProducts() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          "http://localhost:5000/api/products"
        );

        if (!response.ok) {
          throw new Error("Failed to fetch products");
        }

        const data = await response.json();

        setProducts(data.products || []);
      } catch (err) {
        console.error("Product API Error:", err);
        setError(
          "Unable to load products. Please make sure the backend server is running."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, []);

  // Category and search filtering
  const filteredProducts = products.filter((product) => {
    const matchesCategory =
      activeCategory === "All Products" ||
      product.category_name === activeCategory;

    const matchesSearch = product.name
      .toLowerCase()
      .includes(search.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  // Wishlist functionality
  const toggleWishlist = (id: string) => {
    setWishlist((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  // Scroll to products
  const scrollToProducts = () => {
    setActiveCategory("All Products");

    document
      .getElementById("products")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <main className="min-h-screen bg-[#f8f9fc] text-gray-900">

      {/* Announcement Bar */}
      <div className="bg-[#172554] px-4 py-2 text-center text-sm text-white">
        ✨ Free shipping on orders above ₹999 | Use code{" "}
        <span className="font-bold">MARKET10</span> for 10% off
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-gray-100 bg-white">

        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">

          {/* Logo */}
          <a href="#" className="flex items-center gap-2">

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-xl text-white">
              M
            </div>

            <div>
              <h1 className="text-xl font-extrabold tracking-tight">
                Market<span className="text-indigo-600">Sphere</span>
              </h1>

              <p className="text-[10px] tracking-[2px] text-gray-500">
                SHOP SMARTER
              </p>
            </div>
          </a>

          {/* Desktop Search */}
          <div className="hidden max-w-xl flex-1 md:flex">
            <div className="flex w-full items-center rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 transition focus-within:border-indigo-500">

              <span className="mr-3 text-gray-400">⌕</span>

              <input
                type="text"
                placeholder="Search for products, brands and more..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-transparent text-sm outline-none"
              />

              <span className="text-xs text-gray-400">⌘ K</span>
            </div>
          </div>

          {/* Header Actions */}
          <div className="flex items-center gap-3">

            <button className="hidden items-center gap-2 text-sm font-medium sm:flex">
              <span className="text-xl">👤</span>
              Account
            </button>

            <button className="relative flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700">

              <span>🛒</span>
              Cart

              {cartCount > 0 && (
                <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-orange-500 text-xs font-bold">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Search */}
        <div className="px-5 pb-3 md:hidden">
          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        {/* Categories */}
        <nav className="mx-auto flex max-w-7xl gap-7 overflow-x-auto px-5 pb-3 text-sm">

          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`whitespace-nowrap transition ${
                activeCategory === category
                  ? "font-semibold text-indigo-600"
                  : "text-gray-500 hover:text-indigo-600"
              }`}
            >
              {category}
            </button>
          ))}
        </nav>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-5 py-8">

        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-950 via-indigo-800 to-violet-700 px-8 py-14 text-white md:px-16 md:py-20">

          <div className="relative z-10 max-w-xl">

            <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold tracking-wider">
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
              onClick={scrollToProducts}
              className="mt-8 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-indigo-900 transition hover:bg-indigo-50"
            >
              Shop Now →
            </button>
          </div>

          {/* Decorative Circles */}
          <div className="absolute -right-20 -top-24 h-80 w-80 rounded-full border border-white/10" />

          <div className="absolute -right-10 -top-14 h-64 w-64 rounded-full border border-white/10" />

          <div className="absolute bottom-8 right-10 hidden text-[180px] opacity-20 lg:block">
            🛍️
          </div>

          <div className="absolute bottom-12 right-44 hidden rounded-2xl bg-white/10 p-5 backdrop-blur-md lg:block">
            <p className="text-xs text-indigo-100">Special offer</p>
            <p className="text-3xl font-extrabold">Up to 50%</p>
            <p className="text-xs text-indigo-100">
              OFF on selected products
            </p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-5 pb-8 md:grid-cols-4">

        {[
          ["🚚", "Free Shipping", "On orders above ₹999"],
          ["🔒", "Secure Payments", "100% protected checkout"],
          ["↩️", "Easy Returns", "7-day return policy"],
          ["⭐", "Trusted Sellers", "Quality products only"],
        ].map(([icon, title, description]) => (
          <div
            key={title}
            className="rounded-2xl border border-gray-100 bg-white p-4"
          >
            <div className="text-2xl">{icon}</div>

            <h3 className="mt-2 text-sm font-bold">{title}</h3>

            <p className="mt-1 text-xs text-gray-500">
              {description}
            </p>
          </div>
        ))}
      </section>

      {/* Products Section */}
      <section
        id="products"
        className="mx-auto max-w-7xl px-5 pb-16"
      >

        {/* Section Heading */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">

          <div>
            <p className="text-sm font-semibold text-indigo-600">
              CURATED FOR YOU
            </p>

            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
              Trending Products
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Discover products everyone is loving
            </p>
          </div>

          <button
            onClick={() => setActiveCategory("All Products")}
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-800"
          >
            View all →
          </button>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="rounded-2xl bg-white py-20 text-center">
            <div className="text-5xl">⏳</div>

            <h3 className="mt-4 text-xl font-bold">
              Loading products...
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Fetching products from MarketSphere database
            </p>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="rounded-2xl bg-white py-16 text-center">

            <div className="text-5xl">⚠️</div>

            <h3 className="mt-4 text-xl font-bold">
              Something went wrong
            </h3>

            <p className="mt-2 text-sm text-red-500">
              {error}
            </p>

            <button
              onClick={() => window.location.reload()}
              className="mt-5 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white"
            >
              Retry
            </button>
          </div>
        )}

        {/* Products Grid */}
        {!loading && !error && filteredProducts.length > 0 && (

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">

            {filteredProducts.map((product) => {

              const price = Number(product.price);

              const oldPrice = Number(
                product.compare_at_price || 0
              );

              const discount =
                oldPrice > price && oldPrice > 0
                  ? Math.round(
                      ((oldPrice - price) / oldPrice) * 100
                    )
                  : 0;

              const emoji = getEmoji(
                product.category_name,
                product.name
              );

              const background = getBackground(
                product.category_name
              );

              return (
                <article
                  key={product.id}
                  className="group overflow-hidden rounded-2xl border border-gray-100 bg-white transition hover:-translate-y-1 hover:shadow-xl"
                >

                  {/* Product Image Placeholder */}
                  <div
                    className={`relative flex h-48 items-center justify-center ${background} sm:h-56`}
                  >

                    <span className="text-7xl transition duration-300 group-hover:scale-110">
                      {emoji}
                    </span>

                    {discount > 0 && (
                      <span className="absolute left-3 top-3 rounded-md bg-indigo-600 px-2 py-1 text-[10px] font-bold text-white">
                        {discount}% OFF
                      </span>
                    )}

                    <button
                      onClick={() => toggleWishlist(product.id)}
                      className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm transition hover:scale-110"
                      aria-label="Add to wishlist"
                    >
                      {wishlist.includes(product.id) ? "❤️" : "♡"}
                    </button>
                  </div>

                  {/* Product Information */}
                  <div className="p-4">

                    <p className="text-xs text-gray-400">
                      {product.category_name}
                    </p>

                    <h3 className="mt-1 line-clamp-1 text-sm font-semibold">
                      {product.name}
                    </h3>

                    {product.seller_name && (
                      <p className="mt-1 text-xs text-gray-400">
                        Sold by {product.seller_name}
                      </p>
                    )}

                    {/* Price */}
                    <div className="mt-3 flex flex-wrap items-center gap-2">

                      <span className="text-lg font-bold">
                        ₹{price.toLocaleString("en-IN")}
                      </span>

                      {oldPrice > price && (
                        <span className="text-xs text-gray-400 line-through">
                          ₹{oldPrice.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>

                    {/* Add to Cart */}
                    <button
                      onClick={() =>
                        setCartCount((count) => count + 1)
                      }
                      className="mt-4 w-full rounded-xl bg-gray-900 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-600"
                    >
                      + Add to Cart
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredProducts.length === 0 && (
          <div className="rounded-2xl bg-white py-16 text-center">

            <div className="text-5xl">🔍</div>

            <h3 className="mt-4 text-xl font-bold">
              No products found
            </h3>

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
            Subscribe to get exclusive offers and the latest trends.
          </p>

          <div className="mx-auto mt-6 flex max-w-md gap-2">

            <input
              placeholder="Enter your email address"
              className="min-w-0 flex-1 rounded-xl bg-white px-4 py-3 text-sm text-gray-900 outline-none"
            />

            <button className="rounded-xl bg-indigo-500 px-5 py-3 text-sm font-bold transition hover:bg-indigo-400">
              Subscribe
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white px-5 py-8">

        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 border-t border-gray-100 pt-6 sm:flex-row">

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

    </main>
  );
}
