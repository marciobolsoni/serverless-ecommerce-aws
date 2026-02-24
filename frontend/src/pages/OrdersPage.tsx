import React, { useState, useEffect } from "react";
import { Package, Clock, CheckCircle, XCircle, Truck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { orderApi } from "../services/api";

const statusConfig: Record<string, { color: string; icon: React.ReactNode; label: string }> = {
  PENDING: { color: "bg-yellow-100 text-yellow-800", icon: <Clock className="h-4 w-4" />, label: "Pending" },
  VALIDATED: { color: "bg-blue-100 text-blue-800", icon: <Package className="h-4 w-4" />, label: "Validated" },
  PAYMENT_CONFIRMED: { color: "bg-indigo-100 text-indigo-800", icon: <CheckCircle className="h-4 w-4" />, label: "Payment Confirmed" },
  INVENTORY_UPDATED: { color: "bg-purple-100 text-purple-800", icon: <Truck className="h-4 w-4" />, label: "Preparing" },
  COMPLETED: { color: "bg-green-100 text-green-800", icon: <CheckCircle className="h-4 w-4" />, label: "Completed" },
  FAILED: { color: "bg-red-100 text-red-800", icon: <XCircle className="h-4 w-4" />, label: "Failed" },
};

// Demo orders
const demoOrders = [
  {
    orderId: "ord-demo-001",
    userId: "demo-user",
    items: [
      { productName: "Wireless Bluetooth Headphones", quantity: 1, price: 79.99 },
      { productName: "Organic Cotton T-Shirt", quantity: 2, price: 29.99 },
    ],
    totalPrice: 139.97,
    status: "COMPLETED",
    orderDate: new Date(Date.now() - 86400000 * 2).toISOString(),
    completedAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    orderId: "ord-demo-002",
    userId: "demo-user",
    items: [
      { productName: "Smart Watch Series X", quantity: 1, price: 249.99 },
    ],
    totalPrice: 249.99,
    status: "INVENTORY_UPDATED",
    orderDate: new Date(Date.now() - 3600000).toISOString(),
  },
];

export default function OrdersPage() {
  const { user, isAuthenticated } = useAuth();
  const [orders, setOrders] = useState(demoOrders);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user) {
      fetchOrders();
    }
  }, [isAuthenticated, user]);

  const fetchOrders = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const response = await orderApi.getByUser(user.sub);
      if (response.data?.orders?.length > 0) {
        setOrders(response.data.orders);
      }
    } catch (error) {
      console.log("Using demo orders (API not connected)");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">My Orders</h1>

      {isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl p-6 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-1/3 mb-4" />
              <div className="h-3 bg-gray-200 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : orders.length > 0 ? (
        <div className="space-y-4">
          {orders.map((order) => {
            const status = statusConfig[order.status] || statusConfig.PENDING;
            return (
              <div
                key={order.orderId}
                className="bg-white rounded-xl shadow-sm border border-gray-100 p-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      Order #{order.orderId}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {new Date(order.orderDate).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full text-sm font-medium mt-2 sm:mt-0 ${status.color}`}
                  >
                    {status.icon}
                    <span>{status.label}</span>
                  </span>
                </div>

                <div className="border-t pt-4">
                  {order.items.map((item: any, idx: number) => (
                    <div key={idx} className="flex justify-between text-sm py-1">
                      <span className="text-gray-600">
                        {item.productName} x{item.quantity}
                      </span>
                      <span className="font-medium">
                        ${(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                  <div className="border-t mt-2 pt-2 flex justify-between font-semibold">
                    <span>Total</span>
                    <span>${order.totalPrice.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12">
          <Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900">No orders yet</h2>
          <p className="mt-2 text-gray-600">
            Your order history will appear here after your first purchase.
          </p>
        </div>
      )}
    </div>
  );
}
