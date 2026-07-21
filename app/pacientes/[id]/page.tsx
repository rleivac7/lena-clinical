import Link from "next/link";
import { notFound } from "next/navigation";
import PatientEditForm from "./PatientEditForm";
import VitalSignForm from "./VitalSignForm";
import ConditionForm from "./ConditionForm";

type HumanName = {
  use?: string;
  family?: string;
  given?: string[];
};

type Coding = {
  system?: string;
  code?: string;
  display?: string;
};

type CodeableConcept = {
  text?: string;
  coding?: Coding[];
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

type Observation = {
  resourceType: "Observation";
  id?: string;
  status?: string;
  code?: CodeableConcept;
  effectiveDateTime?: string;
  valueQuantity?: {
    value?: number;
    unit?: string;
    code?: string;
  };
};

type Condition = {
  resourceType: "Condition";
  id?: string;
  clinicalStatus?: CodeableConcept;
  verificationStatus?: CodeableConcept;
  code?: CodeableConcept;
  onsetDateTime?: string;
  recordedDate?: string;
};

type MedicationRequest = {
  resourceType: "MedicationRequest";
  id?: string;
  status?: string;
  intent?: string;
  medicationCodeableConcept?: CodeableConcept;
  authoredOn?: string;
  dosageInstruction?: Array<{
    text?: string;
  }>;
};

type FhirBundle<T> = {
  resourceType: "Bundle";
  total?: number;
  entry?: Array<{
    resource?: T;
  }>;
};

type PatientPageProps = {
  params: Promise<{
    id: string;
  }>;
};

const FHIR_BASE_URL =
  process.env.FHIR_BASE_URL ?? "http://localhost:8080/fhir";

async function getPatient(id: string): Promise<Patient> {
  const response = await fetch(
    `${FHIR_BASE_URL}/Patient/${encodeURIComponent(id)}`,
    {
      headers: {
        Accept: "application/fhir+json",
      },
      cache: "no-store",
    },
  );

  if (response.status === 404) {
    notFound();
  }

  if (!response.ok) {
    throw new Error(
      `No fue posible consultar el paciente. HTTP ${response.status}`,
    );
  }

  return response.json();
}

async function getVitalSigns(
  patientId: string,
): Promise<Observation[]> {
  const url = new URL(`${FHIR_BASE_URL}/Observation`);

  url.searchParams.set("patient", patientId);
  url.searchParams.set("category", "vital-signs");
  url.searchParams.set("_sort", "-date");

  const response = await fetch(url.toString(), {
    headers: {
      Accept: "application/fhir+json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      `No fue posible consultar los signos vitales. HTTP ${response.status}`,
    );
  }

  const bundle: FhirBundle<Observation> = await response.json();

  return (
    bundle.entry
      ?.map((entry) => entry.resource)
      .filter(
        (resource): resource is Observation =>
          resource?.resourceType === "Observation",
      ) ?? []
  );
}

async function getConditions(
  patientId: string,
): Promise<Condition[]> {
  const url = new URL(`${FHIR_BASE_URL}/Condition`);

  url.searchParams.set("patient", patientId);

  const response = await fetch(url.toString(), {
    headers: {
      Accept: "application/fhir+json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      `No fue posible consultar los diagnósticos. HTTP ${response.status}`,
    );
  }

  const bundle: FhirBundle<Condition> = await response.json();

  const conditions =
    bundle.entry
      ?.map((entry) => entry.resource)
      .filter(
        (resource): resource is Condition =>
          resource?.resourceType === "Condition",
      ) ?? [];

  return conditions.filter(isActiveCondition);
}

async function getMedicationRequests(
  patientId: string,
): Promise<MedicationRequest[]> {
  const url = new URL(`${FHIR_BASE_URL}/MedicationRequest`);

  url.searchParams.set("patient", patientId);

  const response = await fetch(url.toString(), {
    headers: {
      Accept: "application/fhir+json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      `No fue posible consultar los medicamentos. HTTP ${response.status}`,
    );
  }

  const bundle: FhirBundle<MedicationRequest> =
    await response.json();

  const medications =
    bundle.entry
      ?.map((entry) => entry.resource)
      .filter(
        (resource): resource is MedicationRequest =>
          resource?.resourceType === "MedicationRequest",
      ) ?? [];

  return medications.filter(
    (medication) => medication.status === "active",
  );
}

function isActiveCondition(condition: Condition) {
  const codes =
    condition.clinicalStatus?.coding?.map((coding) => coding.code) ??
    [];

  return codes.includes("active");
}

function getConceptDisplay(
  concept?: CodeableConcept,
  fallback = "No especificado",
) {
  return (
    concept?.text ??
    concept?.coding?.[0]?.display ??
    concept?.coding?.[0]?.code ??
    fallback
  );
}

function translateGender(gender?: string) {
  const translations: Record<string, string> = {
    male: "Masculino",
    female: "Femenino",
    other: "Otro",
    unknown: "Desconocido",
  };

  return gender
    ? translations[gender] ?? gender
    : "No registrado";
}

function calculateAge(birthDate?: string) {
  if (!birthDate) {
    return null;
  }

  const birth = new Date(`${birthDate}T00:00:00`);
  const today = new Date();

  let age = today.getFullYear() - birth.getFullYear();

  const birthdayHasPassed =
    today.getMonth() > birth.getMonth() ||
    (today.getMonth() === birth.getMonth() &&
      today.getDate() >= birth.getDate());

  if (!birthdayHasPassed) {
    age -= 1;
  }

  return age;
}

export default async function PatientPage({
  params,
}: PatientPageProps) {
  const { id } = await params;

  const [
    patient,
    vitalSigns,
    activeConditions,
    activeMedications,
  ] = await Promise.all([
    getPatient(id),
    getVitalSigns(id),
    getConditions(id),
    getMedicationRequests(id),
  ]);

  const name = patient.name?.[0];

  const fullName = [
    ...(name?.given ?? []),
    name?.family ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  const age = calculateAge(patient.birthDate);

  return (
    <main
      style={{
        width: "min(1180px, calc(100% - 40px))",
        margin: "40px auto",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <Link
        href="/pacientes"
        style={{
          color: "#60a5fa",
          textDecoration: "none",
          fontWeight: 700,
        }}
      >
        ← Volver a pacientes
      </Link>

      <header
        style={{
          marginTop: "24px",
          border: "1px solid #374151",
          borderRadius: "16px",
          padding: "28px",
          background: "#111827",
        }}
      >
        <p
          style={{
            margin: "0 0 8px",
            color: "#60a5fa",
            fontWeight: 700,
          }}
        >
          Expediente clínico
        </p>

        <h1 style={{ margin: "0 0 10px" }}>
          {fullName || "Paciente sin nombre"}
        </h1>

        <p style={{ margin: 0, color: "#9ca3af" }}>
          Patient/{patient.id}
          {age !== null ? ` · ${age} años` : ""}
          {` · ${translateGender(patient.gender)}`}
        </p>
      </header>

      <section
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(190px, 1fr))",
          gap: "14px",
          marginTop: "22px",
        }}
      >
        <InfoCard label="ID FHIR" value={patient.id} />

        <InfoCard
          label="Sexo administrativo"
          value={translateGender(patient.gender)}
        />

        <InfoCard
          label="Fecha de nacimiento"
          value={patient.birthDate ?? "No registrada"}
        />

        <InfoCard
          label="Versión del recurso"
          value={patient.meta?.versionId ?? "No disponible"}
        />
      </section>

      <PatientEditForm patient={patient} />

      <VitalSignForm patientId={patient.id} />

      <ConditionForm patientId={patient.id} />



      <ClinicalSection
        title="Historial de signos vitales"
        subtitle={`Mediciones encontradas: ${vitalSigns.length}`}
      >
        {vitalSigns.length === 0 ? (
          <EmptyState message="Este paciente todavía no tiene signos vitales registrados." />
        ) : (
          <div style={{ display: "grid", gap: "12px" }}>
            {vitalSigns.map((observation) => (
              <article
                key={observation.id}
                style={clinicalCardStyle}
              >
                <div>
                  <strong>
                    {getConceptDisplay(
                      observation.code,
                      "Signo vital",
                    )}
                  </strong>

                  <div style={resourceIdStyle}>
                    Observation/{observation.id}
                  </div>
                </div>

                <div>
                  <small style={mutedTextStyle}>Resultado</small>

                  <div
                    style={{
                      marginTop: "5px",
                      fontSize: "20px",
                      fontWeight: 700,
                    }}
                  >
                    {observation.valueQuantity?.value ??
                      "Sin valor"}{" "}
                    {observation.valueQuantity?.unit ?? ""}
                  </div>
                </div>

                <div>
                  <small style={mutedTextStyle}>
                    Fecha de medición
                  </small>

                  <div style={{ marginTop: "5px" }}>
                    {formatDateTime(
                      observation.effectiveDateTime,
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </ClinicalSection>

      <ClinicalSection
        title="Diagnósticos activos"
        subtitle={`Diagnósticos encontrados: ${activeConditions.length}`}
      >
        {activeConditions.length === 0 ? (
          <EmptyState message="Este paciente no tiene diagnósticos activos registrados." />
        ) : (
          <div style={{ display: "grid", gap: "12px" }}>
            {activeConditions.map((condition) => (
              <article
                key={condition.id}
                style={clinicalCardStyle}
              >
                <div>
                  <strong>
                    {getConceptDisplay(
                      condition.code,
                      "Diagnóstico sin descripción",
                    )}
                  </strong>

                  <div style={resourceIdStyle}>
                    Condition/{condition.id}
                  </div>
                </div>

                <div>
                  <small style={mutedTextStyle}>
                    Estado clínico
                  </small>

                  <div style={{ marginTop: "5px" }}>
                    Activo
                  </div>
                </div>

                <div>
                  <small style={mutedTextStyle}>
                    Fecha registrada
                  </small>

                  <div style={{ marginTop: "5px" }}>
                    {formatDateTime(
                      condition.recordedDate ??
                        condition.onsetDateTime,
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </ClinicalSection>

      <ClinicalSection
        title="Medicamentos activos"
        subtitle={`Medicamentos encontrados: ${activeMedications.length}`}
      >
        {activeMedications.length === 0 ? (
          <EmptyState message="Este paciente no tiene medicamentos activos registrados." />
        ) : (
          <div style={{ display: "grid", gap: "12px" }}>
            {activeMedications.map((medication) => (
              <article
                key={medication.id}
                style={clinicalCardStyle}
              >
                <div>
                  <strong>
                    {getConceptDisplay(
                      medication.medicationCodeableConcept,
                      "Medicamento sin descripción",
                    )}
                  </strong>

                  <div style={resourceIdStyle}>
                    MedicationRequest/{medication.id}
                  </div>
                </div>

                <div>
                  <small style={mutedTextStyle}>
                    Instrucciones
                  </small>

                  <div style={{ marginTop: "5px" }}>
                    {medication.dosageInstruction?.[0]?.text ??
                      "No registradas"}
                  </div>
                </div>

                <div>
                  <small style={mutedTextStyle}>
                    Fecha de prescripción
                  </small>

                  <div style={{ marginTop: "5px" }}>
                    {formatDateTime(medication.authoredOn)}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </ClinicalSection>
    </main>
  );
}

function formatDateTime(value?: string) {
  if (!value) {
    return "Fecha no registrada";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("es-CR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function InfoCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <article
      style={{
        border: "1px solid #374151",
        borderRadius: "12px",
        padding: "18px",
        background: "#111827",
      }}
    >
      <small style={mutedTextStyle}>{label}</small>

      <div
        style={{
          marginTop: "7px",
          fontSize: "17px",
          fontWeight: 700,
        }}
      >
        {value}
      </div>
    </article>
  );
}

function ClinicalSection({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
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
      <div style={{ marginBottom: "20px" }}>
        <h2 style={{ margin: "0 0 6px" }}>{title}</h2>

        <p style={{ margin: 0, color: "#9ca3af" }}>
          {subtitle}
        </p>
      </div>

      {children}
    </section>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <p
      style={{
        border: "1px dashed #374151",
        borderRadius: "12px",
        padding: "28px",
        color: "#9ca3af",
        textAlign: "center",
      }}
    >
      {message}
    </p>
  );
}

const clinicalCardStyle = {
  display: "grid",
  gridTemplateColumns:
    "repeat(auto-fit, minmax(210px, 1fr))",
  gap: "18px",
  alignItems: "center",
  border: "1px solid #374151",
  borderRadius: "12px",
  padding: "18px",
  background: "#030712",
};

const mutedTextStyle = {
  color: "#9ca3af",
};

const resourceIdStyle = {
  marginTop: "5px",
  color: "#9ca3af",
  fontSize: "14px",
};