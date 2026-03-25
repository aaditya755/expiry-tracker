import { Product } from "@/types";
import { formatExpiryDate, getExpiryStatus } from "@/lib/utils";
import { deleteProduct } from "@/lib/storage";
import ExpiryBadge from "./ExpiryBadge";

interface Props {
  product: Product;
  onDelete: (id: string) => void;
}

export default function ProductCard({ product, onDelete }: Props) {
  const status = getExpiryStatus(product.expiryDate);

  const borderColor =
    status === "expired"
      ? "border-red-200"
      : status === "warning"
      ? "border-amber-200"
      : "border-green-100";

  function handleDelete() {
    deleteProduct(product.id);
    onDelete(product.id);
  }

  return (
    <div className={`bg-white rounded-2xl p-4 shadow-sm border ${borderColor}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="font-bold text-[#1C2B3A] text-base leading-tight truncate">
            {product.name}
          </p>
          {product.brand && (
            <p className="text-slate-400 text-xs mt-0.5">{product.brand}</p>
          )}
        </div>
        <ExpiryBadge expiryDate={product.expiryDate} />
      </div>

      <div className="flex items-center gap-2 mt-3 flex-wrap">
        <span className="bg-slate-100 text-slate-500 text-xs px-2 py-1 rounded-full">
          {product.category}
        </span>
        {product.location && (
          <span className="bg-slate-100 text-slate-500 text-xs px-2 py-1 rounded-full">
            📍 {product.location}
          </span>
        )}
        <span className="bg-slate-100 text-slate-500 text-xs px-2 py-1 rounded-full">
          Qty: {product.quantity} {product.unit || ""}
        </span>
      </div>

      <div className="flex items-center justify-between mt-3">
        <p className="text-slate-400 text-xs">
          Expires: {formatExpiryDate(product.expiryDate)}
        </p>
        <button
          onClick={handleDelete}
          className="text-red-400 text-xs font-semibold bg-red-50 px-3 py-1.5 rounded-full active:scale-95 transition-transform"
        >
          Delete
        </button>
      </div>
    </div>
  );
}