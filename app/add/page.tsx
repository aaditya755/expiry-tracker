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
  let subtitle = "Enter product details below";
  if (get("name")) {
    subtitle = get("expiryDate")
      ? "Check the details and the expiry date"
      : "Check the details and add the expiry date";
  } else if (get("lookup") === "failed") {
    subtitle = `Could not look up ${barcode} right now. Please fill in the details.`;
  } else if (barcode) {
    subtitle = `${barcode} is not in the product database. Fill it in once and your next scan will remember it.`;
  }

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
        expiryDate: get("expiryDate"),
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
