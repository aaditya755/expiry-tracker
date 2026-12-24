"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import PageStatus from "@/components/PageStatus";
import ProductForm from "@/components/ProductForm";
import { api } from "@/lib/api";

function AddProduct() {
  const router = useRouter();
  const params = useSearchParams();
  const [defaultLocation, setDefaultLocation] = useState<string | null>(null);

  useEffect(() => {
    api.getSettings().then(
      ({ settings }) => setDefaultLocation(settings.defaultLocation),
      // Adding still works without the default, so carry on.
      () => setDefaultLocation("")
    );
  }, []);

  if (defaultLocation === null) {
    return <PageStatus error="" onRetry={() => {}} active="home" />;
  }

  const get = (key: string) => params.get(key) ?? "";
  const barcode = get("barcode");
  const subtitle = !barcode
    ? "Enter product details below"
    : get("name")
    ? "Check the details and add the expiry date"
    : `No details found for ${barcode}. Please fill them in.`;

  return (
    <ProductForm
      title="Add Product"
      subtitle={subtitle}
      active="home"
      initial={{
        name: get("name"),
        brand: get("brand"),
        category: get("category"),
        barcode,
        location: defaultLocation,
      }}
      onSave={async (product) => {
        await api.createProduct(product);
        router.push("/");
      }}
    />
  );
}

export default function AddProductPage() {
  return (
    <Suspense>
      <AddProduct />
    </Suspense>
  );
}
