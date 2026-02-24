import React, { useState, useEffect } from "react";
import { Search, Filter } from "lucide-react";
import ProductCard from "../components/ProductCard";
import { productApi } from "../services/api";

// Demo products for when API is not connected
const demoProducts = [
  { id: "1", name: "Wireless Bluetooth Headphones", description: "Premium noise-cancelling wireless headphones with 30-hour battery life.", category: "Electronics", price: 79.99, imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400", stock: 150, rating: 4.5, reviewCount: 234 },
  { id: "2", name: "Mechanical Gaming Keyboard", description: "RGB backlit mechanical keyboard with Cherry MX switches.", category: "Electronics", price: 129.99, imageUrl: "https://images.unsplash.com/photo-1541140532154-b024d1b23883?w=400", stock: 85, rating: 4.7, reviewCount: 189 },
  { id: "3", name: "Organic Cotton T-Shirt", description: "Sustainably sourced 100% organic cotton t-shirt.", category: "Clothing", price: 29.99, imageUrl: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400", stock: 500, rating: 4.3, reviewCount: 567 },
  { id: "4", name: "Stainless Steel Water Bottle", description: "Double-wall vacuum insulated 32oz water bottle.", category: "Home & Kitchen", price: 24.99, imageUrl: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=400", stock: 300, rating: 4.6, reviewCount: 892 },
  { id: "5", name: "Running Shoes Pro", description: "Lightweight performance running shoes with responsive cushioning.", category: "Sports", price: 119.99, imageUrl: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400", stock: 200, rating: 4.8, reviewCount: 445 },
  { id: "6", name: "Smart Watch Series X", description: "Advanced fitness tracking smartwatch with heart rate monitor.", category: "Electronics", price: 249.99, imageUrl: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400", stock: 120, rating: 4.4, reviewCount: 678 },
  { id: "7", name: "Leather Messenger Bag", description: "Handcrafted genuine leather messenger bag.", category: "Accessories", price: 89.99, imageUrl: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400", stock: 75, rating: 4.6, reviewCount: 321 },
  { id: "8", name: "Yoga Mat Premium", description: "Extra thick 6mm eco-friendly yoga mat.", category: "Sports", price: 39.99, imageUrl: "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=400", stock: 250, rating: 4.5, reviewCount: 156 },
  { id: "9", name: "Espresso Machine Deluxe", description: "Professional-grade espresso machine with 15-bar pressure.", category: "Home & Kitchen", price: 399.99, imageUrl: "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=400", stock: 45, rating: 4.7, reviewCount: 234 },
];

export default function ProductsPage() {
  const [products, setProducts] = useState(demoProducts);
  const [filteredProducts, setFilteredProducts] = useState(demoProducts);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [isLoading, setIsLoading] = useState(false);

  const categories = ["All", ...new Set(products.map((p) => p.category))];

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    let filtered = products;

    if (searchTerm) {
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (selectedCategory !== "All") {
      filtered = filtered.filter((p) => p.category === selectedCategory);
    }

    setFilteredProducts(filtered);
  }, [searchTerm, selectedCategory, products]);

  const fetchProducts = async () => {
    setIsLoading(true);
    try {
      const response = await productApi.getAll();
      if (response.data?.products?.length > 0) {
        setProducts(response.data.products);
      }
    } catch (error) {
      console.log("Using demo products (API not connected)");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Products</h1>
        <p className="mt-2 text-gray-600">
          Browse our collection of {products.length} products
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-8">
        {/* Search */}
        <div className="relative flex-grow">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>

        {/* Category Filter */}
        <div className="flex items-center space-x-2">
          <Filter className="h-5 w-5 text-gray-400" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Products Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl shadow-sm p-4 animate-pulse">
              <div className="aspect-square bg-gray-200 rounded-lg mb-4" />
              <div className="h-4 bg-gray-200 rounded mb-2" />
              <div className="h-3 bg-gray-200 rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">No products found</p>
        </div>
      )}
    </div>
  );
}
