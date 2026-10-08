export const formatINR = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN', {
  maximumFractionDigits: 0
})}`;