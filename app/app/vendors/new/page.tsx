"use client";
import { VendorForm } from "../VendorForm";
export default function NewVendor() {
  return (
    <main className="mx-auto max-w-3xl p-4">
      <h1 className="text-2xl font-semibold">New vendor</h1>
      <VendorForm />
    </main>
  );
}
