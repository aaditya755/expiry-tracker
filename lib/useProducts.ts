"use client";

import { useCallback, useEffect, useState } from "react";
import { Product } from "@/types";
import { api, errorMessage } from "./api";

/** `products` is null until the first load finishes. */
export function useProducts() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState("");

  const reload = useCallback(
    () =>
      api.listProducts().then(
        (data) => {
          setProducts(data.products);
          setError("");
        },
        (err) => setError(errorMessage(err))
      ),
    []
  );

  useEffect(() => {
    reload();
  }, [reload]);

  return { products, setProducts, error, reload };
}
