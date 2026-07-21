"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type HumanName = {
  use?: string;
  family?: string;
  given?: string[];
};

type Patient = {
  resourceType: "Patient";
  id: string;
  meta?: {
    versionId?: string;
    lastUpdated?: string;
  };
  name?: HumanName[];
  gender?: string;
  birthDate?: string;
  [key: string]: unknown;
};

type PatientEditFormProps = {
  patient: Patient;
};

type FormValues = {
  givenName: string;
  familyName: string;
  gender: string;
  birthDate: string;
};

export default function PatientEditForm({
  patient,
}: PatientEditFormProps) {
  const router = useRouter();
  const officialName = patient.name?.[0];

  const [form, setForm] = useState<FormValues>({
    givenName: officialName?.given?.join(" ") ?? "",
    familyName: officialName?.family ?? "",
    gender: patient.gender ?? "",
    birthDate: patient.birthDate ?? "",
  });

  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function updateField(
    field: keyof FormValues,
    value: string,
  ) {
    setForm((currentForm) => ({
      ...currentForm,
      [field]: value,
    }));
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setMessage("");
    setError("");

    if (
      !form.givenName.trim() ||
      !form.familyName.trim() ||
      !form.gender ||
      !form.birthDate
    ) {
      setError("Complete todos los campos obligatorios.");
      return;
    }

    const updatedPatient: Patient = {
      ...patient,
      resourceType: "Patient",
      id: patient.id,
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

      const response = await fetch(
        `/api/fhir/Patient/${patient.id}`,
        {
          method: "PUT",
          headers: {
            Accept: "application/fhir+json",
            "Content-Type": "application/fhir+json",
          },
          body: JSON.stringify(updatedPatient),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.issue?.[0]?.diagnostics ??
            data?.error ??
            `El servidor respondió con HTTP ${response.status}`,
        );
      }

      setMessage(
        `Paciente actualizado correctamente. Versión FHIR: ${
          data.meta?.versionId ?? "actualizada"
        }`,
      );

      router.refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "No fue posible actualizar el paciente.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section
      style={{
        marginTop: "28px",
        border: "1px solid #374151",
        borderRadius: "14px",
        padding: "24px",
        background: "#111827",
      }}
    >
      <div style={{ marginBottom: "22px" }}>
        <h2 style={{ margin: "0 0 6px" }}>
          Editar datos demográficos
        </h2>

        <p style={{ margin: 0, color: "#9ca3af" }}>
          Los cambios se guardarán mediante PUT en HAPI FHIR.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "18px",
          }}
        >
          <label style={labelStyle}>
            Nombre
            <input
              value={form.givenName}
              onChange={(event) =>
                updateField("givenName", event.target.value)
              }
              style={inputStyle}
            />
          </label>

          <label style={labelStyle}>
            Apellidos
            <input
              value={form.familyName}
              onChange={(event) =>
                updateField("familyName", event.target.value)
              }
              style={inputStyle}
            />
          </label>

          <label style={labelStyle}>
            Sexo administrativo
            <select
              value={form.gender}
              onChange={(event) =>
                updateField("gender", event.target.value)
              }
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
          <p style={errorStyle}>
            {error}
          </p>
        )}

        {message && (
          <p style={successStyle}>
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={isSaving}
          style={{
            marginTop: "22px",
            border: "none",
            borderRadius: "9px",
            padding: "12px 20px",
            fontWeight: 700,
            fontSize: "15px",
            cursor: isSaving ? "not-allowed" : "pointer",
            opacity: isSaving ? 0.6 : 1,
          }}
        >
          {isSaving ? "Guardando cambios..." : "Guardar cambios"}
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

const errorStyle = {
  marginTop: "18px",
  padding: "12px",
  borderRadius: "8px",
  background: "#451a1a",
  color: "#fecaca",
};

const successStyle = {
  marginTop: "18px",
  padding: "12px",
  borderRadius: "8px",
  background: "#052e16",
  color: "#bbf7d0",
};