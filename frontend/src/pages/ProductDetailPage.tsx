import React, { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ShoppingCart, Star, ArrowLeft, Minus, Plus, Check } from "lucide-react";
import { useCart } from "../context/CartContext";

// Demo product data (same as ProductsPage)
const demoProducts: Record<string, any> = {
  "1": { id: "1", name: "Wireless Bluetooth Headphones", description: "Premium noise-cancelling wireless headphones with 30-hour battery life, comfortable over-ear design, and crystal-clear audio quality. Features active noise cancellation, Bluetooth 5.0, and foldable design for easy portability.", category: "Electronics", price: 79.99, imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800", stock: 150, rating: 4.5, reviewCount: 234 },
  "2": { id: "2", name: "Mechanical Gaming Keyboard", description: "RGB backlit mechanical keyboard with Cherry MX switches, programmable macros, and aircraft-grade aluminum frame. N-key rollover and anti-ghosting for competitive gaming.", category: "Electronics", price: 129.99, imageUrl: "https://images.unsplash.com/photo-1541140532154-b024d1b23883?w=800", stock: 85, rating: 4.7, reviewCount: 189 },
  "3": { id: "3", name: "Organic Cotton T-Shirt", description: "Sustainably sourced 100% organic cotton t-shirt. Machine washable and pre-shrunk. Available in multiple colors and sizes.", category: "Clothing", price: 29.99, imageUrl: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800", stock: 500, rating: 4.3, reviewCount: 567 },
  "4": { id: "4", name: "Stainless Steel Water Bottle", description: "Double-wall vacuum insulated 32oz water bottle. Keeps drinks cold for 24 hours or hot for 12 hours. BPA-free and leak-proof.", category: "Home & Kitchen", price: 24.99, imageUrl: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=800", stock: 300, rating: 4.6, reviewCount: 892 },
  "5": { id: "5", name: "Running Shoes Pro", description: "Lightweight performance running shoes with responsive cushioning, breathable mesh upper, and durable rubber outsole. Ideal for daily training and races.", category: "Sports", price: 119.99, imageUrl: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800", stock: 200, rating: 4.8, reviewCount: 445 },
  "6": { id: "6", name: "Smart Watch Series X", description: "Advanced fitness tracking smartwatch with heart rate monitor, GPS, sleep tracking, and 7-day battery life. Water resistant to 50m.", category: "Electronics", price: 249.99, imageUrl: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800", stock: 120, rating: 4.4, reviewCount: 678 },
  "7": { id: "7", name: "Leather Messenger Bag", description: "Handcrafted genuine leather messenger bag with padded laptop compartment, multiple pockets, and adjustable strap.", category: "Accessories", price: 89.99, imageUrl: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800", stock: 75, rating: 4.6, reviewCount: 321 },
  "8": { id: "8", name: "Yoga Mat Premium", description: "Extra thick 6mm eco-friendly yoga mat with alignment lines, non-slip surface, and carrying strap included.", category: "Sports", price: 39.99, imageUrl: "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=800", stock: 250, rating: 4.5, reviewCount: 156 },
  "9": { id: "9", name: "Espresso Machine Deluxe", description: "Professional-grade espresso machine with 15-bar pressure, built-in grinder, milk frother, and programmable settings.", category: "Home & Kitchen", price: 399.99, imageUrl: "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=800", stock: 45, rating: 4.7, reviewCount: 234 },
};

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const product = id ? demoProducts[id] : null;

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-gray-900">Product not found</h2>
        <Link to="/products" className="mt-4 inline-block text-indigo-600 hover:underline">
          Back to Products
        </Link>
      </div>
    );
  }

  const handleAddToCart = () => {
    addItem({
      productId: product.id,
      productName: product.name,
      price: product.price,
      quantity,
      imageUrl: product.imageUrl,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/products"
        className="inline-flex items-center text-indigo-600 hover:text-indigo-700 mb-6"
      >
        <ArrowLeft className="h-4 w-4 mr-1" />
        Back to Products
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {/* Image */}
        <div className="aspect-square rounded-2xl overflow-hidden bg-gray-100">
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Details */}
        <div>
          <span className="text-sm font-medium text-indigo-600 uppercase tracking-wide">
            {product.category}
          </span>
          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            {product.name}
          </h1>

          <div className="flex items-center mt-3 space-x-2">
            <div className="flex">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`h-5 w-5 ${
                    i < Math.floor(product.rating)
                      ? "text-yellow-400 fill-current"
                      : "text-gray-300"
                  }`}
                />
              ))}
            </div>
            <span className="text-sm text-gray-600">
              {product.rating} ({product.reviewCount} reviews)
            </span>
          </div>

          <p className="mt-6 text-lg text-gray-600 leading-relaxed">
            {product.description}
          </p>

          <div className="mt-8">
            <span className="text-4xl font-bold text-gray-900">
              ${product.price.toFixed(2)}
            </span>
          </div>

          <div className="mt-6">
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                product.stock > 10
                  ? "bg-green-100 text-green-800"
                  : product.stock > 0
                  ? "bg-orange-100 text-orange-800"
                  : "bg-red-100 text-red-800"
              }`}
            >
              {product.stock > 10
                ? "In Stock"
                : product.stock > 0
                ? `Only ${product.stock} left`
                : "Out of Stock"}
            </span>
          </div>

          {/* Quantity Selector */}
          <div className="mt-6 flex items-center space-x-4">
            <span className="text-sm font-medium text-gray-700">Quantity:</span>
            <div className="flex items-center border border-gray-300 rounded-lg">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="p-2 hover:bg-gray-100 rounded-l-lg"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="px-4 py-2 font-medium">{quantity}</span>
              <button
                onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                className="p-2 hover:bg-gray-100 rounded-r-lg"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Add to Cart */}
          <button
            onClick={handleAddToCart}
            disabled={product.stock === 0}
            className={`mt-8 w-full flex items-center justify-center space-x-2 py-3 px-6 rounded-lg text-lg font-semibold transition-all ${
              added
                ? "bg-green-600 text-white"
                : "bg-indigo-600 text-white hover:bg-indigo-700"
            } disabled:bg-gray-300 disabled:cursor-not-allowed`}
          >
            {added ? (
              <>
                <Check className="h-5 w-5" />
                <span>Added to Cart!</span>
              </>
            ) : (
              <>
                <ShoppingCart className="h-5 w-5" />
                <span>Add to Cart — ${(product.price * quantity).toFixed(2)}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
