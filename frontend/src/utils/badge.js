export const badgeClass = (status) => {
  const map = {
    Pending: "bg-yellow-100 text-yellow-700",
    Confirmed: "bg-blue-100 text-blue-700",
    Processing: "bg-indigo-100 text-indigo-700",
    "Ready for Pickup": "bg-purple-100 text-purple-700",
    "Out for Delivery": "bg-pink-100 text-pink-700",
    Completed: "bg-green-100 text-green-700",
    Cancelled: "bg-red-100 text-red-700",
    Unpaid: "bg-red-100 text-red-700",
    "Partially Paid": "bg-yellow-100 text-yellow-700",
    Paid: "bg-green-100 text-green-700",
    Refunded: "bg-gray-100 text-gray-700",
    Received: "bg-green-100 text-green-700",
    Ordered: "bg-blue-100 text-blue-700",
    Draft: "bg-gray-100 text-gray-700",
    "Partially Received": "bg-yellow-100 text-yellow-700",
  };
  return map[status] || "bg-gray-100 text-gray-700";
};

export const formatCurrency = (amount) => `Br ${Number(amount || 0).toLocaleString()}`;
export const formatDate = (date) => new Date(date).toLocaleDateString();
