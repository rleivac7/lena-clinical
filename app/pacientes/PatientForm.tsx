"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type FormData = {
  givenName: string;
  familyName: string;
  gender: string;
  birthDate: string;
};

const initialForm: FormData = {
  givenName: "",
  familyName: "",
  gender: "",
  birthDate: "",
};

export default function PatientForm() {
  const router = useRouter();

  const [form, setForm] = useState<FormData>(initialForm);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function updateField(field: keyof FormData, value: string) {
    setForm((currentForm) => ({
      ...currentForm,
      [field]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setError("");

    if (
      !form.givenName.trim() ||
      !form.familyName.trim() ||
      !form.gender ||
      !form.birthDate
    ) {
      setError("Complete todos los campos.");
      return;
    }

    const patient = {
      resourceType: "Patient",
      name: [
        {
          use: "official",
          family: form.familyName.trim(),
          given: [form.givenName.trim()],
        },
      ],
      gender: form.gender,
      birthDate: form.birthDate,
    };

    try {
      setIsSaving(true);

      const response = await fetch("/api/fhir/Patient", {
        method: "POST",
        headers: {
          Accept: "application/fhir+json",
          "Content-Type": "application/fhir+json",
        },
        body: JSON.stringify(patient),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.issue?.[0]?.diagnostics ??
            `El servidor respondió con HTTP ${response.status}`,
        );
      }

      setForm(initialForm);
      setMessage(`Paciente creado correctamente. ID FHIR: ${data.id}`);

      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No fue posible registrar el paciente.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section
      style={{
        border: "1px solid #d1d5db",
        borderRadius: "14px",
        padding: "24px",
        background: "#111827",
      }}
    >
      <div style={{ marginBottom: "22px" }}>
        <h2 style={{ marginBottom: "6px" }}>Registrar paciente</h2>

        <p style={{ margin: 0, color: "#9ca3af" }}>
          Ingrese los datos demográficos del paciente.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "18px",
          }}
        >
          <label style={labelStyle}>
            Nombre
            <input
              type="text"
              value={form.givenName}
              onChange={(event) =>
                updateField("givenName", event.target.value)
              }
              placeholder="Ejemplo: María"
              style={inputStyle}
            />
          </label>

          <label style={labelStyle}>
            Apellidos
            <input
              type="text"
              value={form.familyName}
              onChange={(event) =>
                updateField("familyName", event.target.value)
              }
              placeholder="Ejemplo: Rodríguez Vargas"
              style={inputStyle}
            />
          </label>

          <label style={labelStyle}>
            Sexo administrativo
            <select
              value={form.gender}
              onChange={(event) => updateField("gender", event.target.value)}
              style={inputStyle}
            >
              <option value="">Seleccione una opción</option>
              <option value="male">Masculino</option>
              <option value="female">Femenino</option>
              <option value="other">Otro</option>
              <option value="unknown">Desconocido</option>
            </select>
          </label>

          <label style={labelStyle}>
            Fecha de nacimiento
            <input
              type="date"
              value={form.birthDate}
              onChange={(event) =>
                updateField("birthDate", event.target.value)
              }
              max={new Date().toISOString().split("T")[0]}
              style={inputStyle}
            />
          </label>
        </div>

        {error && (
          <p
            style={{
              marginTop: "18px",
              padding: "12px",
              borderRadius: "8px",
              background: "#451a1a",
              color: "#fecaca",
            }}
          >
            {error}
          </p>
        )}

        {message && (
          <p
            style={{
              marginTop: "18px",
              padding: "12px",
              borderRadius: "8px",
              background: "#052e16",
              color: "#bbf7d0",
            }}
          >
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={isSaving}
          style={{
            marginTop: "22px",
            border: "none",
            borderRadius: "8px",
            padding: "12px 20px",
            fontSize: "16px",
            fontWeight: 700,
            cursor: isSaving ? "not-allowed" : "pointer",
            opacity: isSaving ? 0.6 : 1,
          }}
        >
          {isSaving ? "Guardando..." : "Registrar paciente"}
        </button>
      </form>
    </section>
  );
}

const labelStyle = {
  display: "grid",
  gap: "8px",
  fontWeight: 600,
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box" as const,
  border: "1px solid #4b5563",
  borderRadius: "8px",
  padding: "12px",
  background: "#030712",
  color: "#f9fafb",
  fontSize: "15px",
};