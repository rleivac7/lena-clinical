"use client";

import { ChangeEvent, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export default function PatientSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentName = searchParams.get("name") ?? "";
  const [searchTerm, setSearchTerm] = useState(currentName);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      const normalizedSearch = searchTerm.trim();

      if (normalizedSearch) {
        params.set("name", normalizedSearch);
      } else {
        params.delete("name");
      }

      const queryString = params.toString();

      router.replace(
        queryString ? `${pathname}?${queryString}` : pathname,
        { scroll: false },
      );
    }, 500);

    return () => window.clearTimeout(timer);
  }, [searchTerm, pathname, router, searchParams]);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setSearchTerm(event.target.value);
  }

  function clearSearch() {
    setSearchTerm("");
  }

  return (
    <div
      style={{
        display: "flex",
        gap: "10px",
        alignItems: "center",
        width: "min(100%, 520px)",
      }}
    >
      <input
        type="search"
        value={searchTerm}
        onChange={handleChange}
        placeholder="Buscar por nombre o apellido..."
        aria-label="Buscar pacientes"
        style={{
          flex: 1,
          border: "1px solid #374151",
          borderRadius: "10px",
          padding: "12px 14px",
          background: "#030712",
          color: "#f9fafb",
          fontSize: "15px",
        }}
      />

      {searchTerm && (
        <button
          type="button"
          onClick={clearSearch}
          style={{
            border: "1px solid #4b5563",
            borderRadius: "10px",
            padding: "12px 16px",
            background: "#111827",
            color: "#f9fafb",
            cursor: "pointer",
          }}
        >
          Limpiar
        </button>
      )}
    </div>
  );
}