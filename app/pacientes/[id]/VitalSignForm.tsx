"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type VitalSignFormProps = {
  patientId: string;
};

type VitalSignType =
  | "temperature"
  | "heartRate"
  | "respiratoryRate"
  | "oxygenSaturation"
  | "weight"
  | "height";

type VitalSignConfig = {
  label: string;
  loincCode: string;
  loincDisplay: string;
  unit: string;
  unitCode: string;
  minimum: number;
  maximum: number;
  step: number;
  placeholder: string;
};

const vitalSignConfig: Record<VitalSignType, VitalSignConfig> = {
  temperature: {
    label: "Temperatura corporal",
    loincCode: "8310-5",
    loincDisplay: "Body temperature",
    unit: "°C",
    unitCode: "Cel",
    minimum: 30,
    maximum: 45,
    step: 0.1,
    placeholder: "Ejemplo: 36.8",
  },

  heartRate: {
    label: "Frecuencia cardíaca",
    loincCode: "8867-4",
    loincDisplay: "Heart rate",
    unit: "latidos/min",
    unitCode: "/min",
    minimum: 20,
    maximum: 250,
    step: 1,
    placeholder: "Ejemplo: 72",
  },

  respiratoryRate: {
    label: "Frecuencia respiratoria",
    loincCode: "9279-1",
    loincDisplay: "Respiratory rate",
    unit: "respiraciones/min",
    unitCode: "/min",
    minimum: 5,
    maximum: 80,
    step: 1,
    placeholder: "Ejemplo: 18",
  },

  oxygenSaturation: {
    label: "Saturación de oxígeno",
    loincCode: "2708-6",
    loincDisplay:
      "Oxygen saturation in Arterial blood by Pulse oximetry",
    unit: "%",
    unitCode: "%",
    minimum: 50,
    maximum: 100,
    step: 1,
    placeholder: "Ejemplo: 98",
  },

  weight: {
    label: "Peso corporal",
    loincCode: "29463-7",
    loincDisplay: "Body weight",
    unit: "kg",
    unitCode: "kg",
    minimum: 1,
    maximum: 400,
    step: 0.1,
    placeholder: "Ejemplo: 72.5",
  },

  height: {
    label: "Talla corporal",
    loincCode: "8302-2",
    loincDisplay: "Body height",
    unit: "cm",
    unitCode: "cm",
    minimum: 30,
    maximum: 250,
    step: 0.1,
    placeholder: "Ejemplo: 175",
  },
};

export default function VitalSignForm({
  patientId,
}: VitalSignFormProps) {
  const router = useRouter();

  const [vitalType, setVitalType] =
    useState<VitalSignType>("temperature");

  const [value, setValue] = useState("");

  const [effectiveDateTime, setEffectiveDateTime] = useState(
    getCurrentLocalDateTime(),
  );

  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const selectedVitalSign = vitalSignConfig[vitalType];

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setMessage("");
    setError("");

    const numericValue = Number(value);

    if (!value || Number.isNaN(numericValue)) {
      setError("Ingrese un valor válido.");
      return;
    }

    if (
      numericValue < selectedVitalSign.minimum ||
      numericValue > selectedVitalSign.maximum
    ) {
      setError(
        `El valor debe estar entre ${selectedVitalSign.minimum} y ${selectedVitalSign.maximum} ${selectedVitalSign.unit}.`,
      );
      return;
    }

    if (!effectiveDateTime) {
      setError("Seleccione la fecha y hora de la medición.");
      return;
    }

    const observation = {
      resourceType: "Observation",
      status: "final",

      category: [
        {
          coding: [
            {
              system:
                "http://terminology.hl7.org/CodeSystem/observation-category",
              code: "vital-signs",
              display: "Vital Signs",
            },
          ],
          text: "Signos vitales",
        },
      ],

      code: {
        coding: [
          {
            system: "http://loinc.org",
            code: selectedVitalSign.loincCode,
            display: selectedVitalSign.loincDisplay,
          },
        ],
        text: selectedVitalSign.label,
      },

      subject: {
        reference: `Patient/${patientId}`,
      },

      effectiveDateTime: new Date(
        effectiveDateTime,
      ).toISOString(),

      valueQuantity: {
        value: numericValue,
        unit: selectedVitalSign.unit,
        system: "http://unitsofmeasure.org",
        code: selectedVitalSign.unitCode,
      },
    };

    try {
      setIsSaving(true);

      const response = await fetch("/api/fhir/Observation", {
        method: "POST",
        headers: {
          Accept: "application/fhir+json",
          "Content-Type": "application/fhir+json",
        },
        body: JSON.stringify(observation),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.issue?.[0]?.diagnostics ??
            data?.error ??
            `El servidor respondió con HTTP ${response.status}`,
        );
      }

      setValue("");
      setEffectiveDateTime(getCurrentLocalDateTime());

      setMessage(
        `${selectedVitalSign.label} registrada correctamente. Observation/${data.id}`,
      );

      router.refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "No fue posible registrar el signo vital.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  function handleVitalTypeChange(
    newVitalType: VitalSignType,
  ) {
    setVitalType(newVitalType);
    setValue("");
    setMessage("");
    setError("");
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
          Registrar signo vital
        </h2>

        <p style={{ margin: 0, color: "#9ca3af" }}>
          La medición se guardará como un recurso Observation.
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
            Tipo de medición

            <select
              value={vitalType}
              onChange={(event) =>
                handleVitalTypeChange(
                  event.target.value as VitalSignType,
                )
              }
              style={inputStyle}
            >
              <option value="temperature">
                Temperatura corporal
              </option>

              <option value="heartRate">
                Frecuencia cardíaca
              </option>

              <option value="respiratoryRate">
                Frecuencia respiratoria
              </option>

              <option value="oxygenSaturation">
                Saturación de oxígeno
              </option>

              <option value="weight">Peso corporal</option>

              <option value="height">Talla corporal</option>
            </select>
          </label>

          <label style={labelStyle}>
            Valor en {selectedVitalSign.unit}

            <input
              type="number"
              min={selectedVitalSign.minimum}
              max={selectedVitalSign.maximum}
              step={selectedVitalSign.step}
              value={value}
              onChange={(event) =>
                setValue(event.target.value)
              }
              placeholder={selectedVitalSign.placeholder}
              style={inputStyle}
            />
          </label>

          <label style={labelStyle}>
            Fecha y hora

            <input
              type="datetime-local"
              value={effectiveDateTime}
              onChange={(event) =>
                setEffectiveDateTime(event.target.value)
              }
              style={inputStyle}
            />
          </label>
        </div>

        <div
          style={{
            marginTop: "18px",
            padding: "14px",
            borderRadius: "8px",
            background: "#030712",
            color: "#d1d5db",
          }}
        >
          <strong>{selectedVitalSign.label}</strong>

          <div
            style={{
              marginTop: "6px",
              color: "#9ca3af",
              fontSize: "14px",
            }}
          >
            LOINC: {selectedVitalSign.loincCode} · Unidad:{" "}
            {selectedVitalSign.unit}
          </div>
        </div>

        {error && <p style={errorStyle}>{error}</p>}

        {message && <p style={successStyle}>{message}</p>}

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
          {isSaving
            ? "Guardando medición..."
            : "Registrar signo vital"}
        </button>
      </form>
    </section>
  );
}

function getCurrentLocalDateTime() {
  const now = new Date();
  const timezoneOffset = now.getTimezoneOffset() * 60_000;

  return new Date(now.getTime() - timezoneOffset)
    .toISOString()
    .slice(0, 16);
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