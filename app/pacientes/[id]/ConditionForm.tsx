"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type ConditionFormProps = {
  patientId: string;
};

export default function ConditionForm({
  patientId,
}: ConditionFormProps) {
  const router = useRouter();

  const [diagnosis, setDiagnosis] = useState("");
  const [onsetDate, setOnsetDate] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setMessage("");
    setError("");

    if (!diagnosis.trim()) {
      setError("Ingrese el nombre del diagnóstico.");
      return;
    }

    const condition = {
      resourceType: "Condition",
      clinicalStatus: {
        coding: [
          {
            system:
              "http://terminology.hl7.org/CodeSystem/condition-clinical",
            code: "active",
            display: "Active",
          },
        ],
        text: "Activo",
      },
      verificationStatus: {
        coding: [
          {
            system:
              "http://terminology.hl7.org/CodeSystem/condition-ver-status",
            code: "confirmed",
            display: "Confirmed",
          },
        ],
        text: "Confirmado",
      },
      category: [
        {
          coding: [
            {
              system:
                "http://terminology.hl7.org/CodeSystem/condition-category",
              code: "problem-list-item",
              display: "Problem List Item",
            },
          ],
          text: "Diagnóstico",
        },
      ],
      code: {
        text: diagnosis.trim(),
      },
      subject: {
        reference: `Patient/${patientId}`,
      },
      ...(onsetDate
        ? {
            onsetDateTime: new Date(
              `${onsetDate}T00:00:00`,
            ).toISOString(),
          }
        : {}),
      recordedDate: new Date().toISOString(),
    };

    try {
      setIsSaving(true);

      const response = await fetch("/api/fhir/Condition", {
        method: "POST",
        headers: {
          Accept: "application/fhir+json",
          "Content-Type": "application/fhir+json",
        },
        body: JSON.stringify(condition),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.issue?.[0]?.diagnostics ??
            data?.error ??
            `El servidor respondió con HTTP ${response.status}`,
        );
      }

      setDiagnosis("");
      setOnsetDate("");
      setMessage(
        `Diagnóstico registrado correctamente. Condition/${data.id}`,
      );

      router.refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "No fue posible registrar el diagnóstico.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section style={sectionStyle}>
      <div style={{ marginBottom: "22px" }}>
        <h2 style={{ margin: "0 0 6px" }}>
          Registrar diagnóstico
        </h2>

        <p style={{ margin: 0, color: "#9ca3af" }}>
          El diagnóstico se guardará como un recurso Condition.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div style={gridStyle}>
          <label style={labelStyle}>
            Diagnóstico
            <input
              value={diagnosis}
              onChange={(event) =>
                setDiagnosis(event.target.value)
              }
              placeholder="Ejemplo: Hipertensión arterial"
              style={inputStyle}
            />
          </label>

          <label style={labelStyle}>
            Fecha de inicio
            <input
              type="date"
              value={onsetDate}
              onChange={(event) =>
                setOnsetDate(event.target.value)
              }
              style={inputStyle}
            />
          </label>
        </div>

        {error && <p style={errorStyle}>{error}</p>}
        {message && <p style={successStyle}>{message}</p>}

        <button
          type="submit"
          disabled={isSaving}
          style={buttonStyle(isSaving)}
        >
          {isSaving
            ? "Guardando diagnóstico..."
            : "Registrar diagnóstico"}
        </button>
      </form>
    </section>
  );
}

const sectionStyle = {
  marginTop: "28px",
  border: "1px solid #374151",
  borderRadius: "14px",
  padding: "24px",
  background: "#111827",
};

const gridStyle = {
  display: "grid",
  gridTemplateColumns:
    "repeat(auto-fit, minmax(240px, 1fr))",
  gap: "18px",
};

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

function buttonStyle(isSaving: boolean) {
  return {
    marginTop: "22px",
    border: "none",
    borderRadius: "9px",
    padding: "12px 20px",
    fontWeight: 700,
    fontSize: "15px",
    cursor: isSaving ? "not-allowed" : "pointer",
    opacity: isSaving ? 0.6 : 1,
  };
}