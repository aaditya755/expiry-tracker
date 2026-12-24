"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import PageStatus from "@/components/PageStatus";
import ProductForm from "@/components/ProductForm";
import { api, errorMessage } from "@/lib/api";
import { Product } from "@/types";

export default function EditProductPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(
    () =>
      api.getProduct(id).then(
        (data) => setProduct(data.product),
        (err) => setError(errorMessage(err))
      ),
    [id]
  );

  useEffect(() => {
    load();
  }, [load]);

  if (!product) {
    return <PageStatus error={error} onRetry={load} active="products" />;
  }

  return (
    <ProductForm
      title="Edit Product"
      subtitle="Update the details below"
      active="products"
      initial={product}
      onSave={async (input) => {
        await api.updateProduct(id, input);
        router.push("/products");
      }}
    />
  );
}
