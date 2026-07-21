import Link from "next/link";
import PatientForm from "./PatientForm";
import PatientSearch from "./PatientSearch";



type HumanName = {
  family?: string;
  given?: string[];
};

type Patient = {
  resourceType: "Patient";
  id?: string;
  name?: HumanName[];
  gender?: string;
  birthDate?: string;
};

type BundleEntry = {
  resource?: Patient;
};

type PatientBundle = {
  resourceType: "Bundle";
  total?: number;
  entry?: BundleEntry[];
};

async function getPatients(
  name?: string,
): Promise<PatientBundle> {
  const FHIR_BASE_URL =
    process.env.FHIR_BASE_URL ??
    "http://localhost:8080/fhir";

  const url = new URL(`${FHIR_BASE_URL}/Patient`);

  if (name?.trim()) {
    url.searchParams.set("name", name.trim());
  }

  const response = await fetch(url.toString(), {
    headers: {
      Accept: "application/fhir+json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      `FHIR respondió con HTTP ${response.status}`,
    );
  }

  return response.json();
}

function translateGender(gender?: string) {
  const translations: Record<string, string> = {
    male: "Masculino",
    female: "Femenino",
    other: "Otro",
    unknown: "Desconocido",
  };

  return gender ? translations[gender] ?? gender : "No registrado";
}

type PacientesPageProps = {
  searchParams: Promise<{
    name?: string;
  }>;
};

export default async function PacientesPage({
  searchParams,
}: PacientesPageProps) {
  const { name } = await searchParams;
  const bundle = await getPatients(name);

  const patients =
    bundle.entry
      ?.map((entry) => entry.resource)
      .filter((patient): patient is Patient => patient !== undefined) ?? [];

  return (
    <main
      style={{
        width: "min(1100px, calc(100% - 40px))",
        margin: "40px auto",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <header style={{ marginBottom: "28px" }}>
        <p
          style={{
            margin: "0 0 8px",
            color: "#60a5fa",
            fontWeight: 700,
          }}
        >
          LENA Clinical
        </p>

        <h1 style={{ margin: 0 }}>Gestión de pacientes</h1>

        <p style={{ color: "#9ca3af" }}>
          Registro y consulta de pacientes mediante FHIR R4.
        </p>
      </header>

      <PatientForm />

      <section style={{ marginTop: "36px" }}>
        <div
  style={{
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
    flexWrap: "wrap",
    gap: "18px",
    marginBottom: "20px",
  }}
>
  <div>
    <h2 style={{ margin: "0 0 6px" }}>Pacientes registrados</h2>

    <p style={{ margin: 0, color: "#9ca3af" }}>
      {name
        ? `Resultados para “${name}”: ${bundle.total ?? patients.length}`
        : `Total de pacientes encontrados: ${
            bundle.total ?? patients.length
          }`}
    </p>
  </div>

  <PatientSearch />
</div>

        {patients.length === 0 ? (
          <p
  style={{
    border: "1px dashed #374151",
    borderRadius: "12px",
    padding: "28px",
    color: "#9ca3af",
    textAlign: "center",
  }}
>
  {name
    ? `No se encontraron pacientes que coincidan con “${name}”.`
    : "No hay pacientes registrados."}
</p>
        ) : (
          <div style={{ display: "grid", gap: "14px" }}>
            {patients.map((patient) => {
              const name = patient.name?.[0];
              const givenNames = name?.given?.join(" ") ?? "Sin nombre";
              const familyName = name?.family ?? "";

              return (
                <article
  key={patient.id}
  style={{
    display: "grid",
    gridTemplateColumns:
      "minmax(220px, 2fr) repeat(3, minmax(130px, 1fr)) auto",
    gap: "18px",
    alignItems: "center",
    border: "1px solid #374151",
    borderRadius: "12px",
    padding: "18px",
    background: "#111827",
  }}
>
  <div>
    <strong style={{ fontSize: "18px" }}>
      {givenNames} {familyName}
    </strong>

    <div
      style={{
        marginTop: "5px",
        color: "#9ca3af",
        fontSize: "14px",
      }}
    >
      Recurso Patient
    </div>
  </div>

  <div>
    <small style={{ color: "#9ca3af" }}>ID FHIR</small>
    <div>{patient.id ?? "Sin ID"}</div>
  </div>

  <div>
    <small style={{ color: "#9ca3af" }}>Sexo</small>
    <div>{translateGender(patient.gender)}</div>
  </div>

  <div>
    <small style={{ color: "#9ca3af" }}>
      Fecha de nacimiento
    </small>
    <div>{patient.birthDate ?? "No registrada"}</div>
  </div>

  <div>
    <Link
      href={`/pacientes/${patient.id}`}
      style={{
        display: "inline-block",
        border: "1px solid #3b82f6",
        borderRadius: "8px",
        padding: "9px 14px",
        color: "#93c5fd",
        textDecoration: "none",
        fontWeight: 700,
        whiteSpace: "nowrap",
      }}
    >
      Ver expediente
    </Link>
  </div>
</article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}