const FHIR_BASE_URL = "http://localhost:8080/fhir";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const patient = requestUrl.searchParams.get("patient");

  const fhirUrl = new URL(`${FHIR_BASE_URL}/Observation`);

  if (patient) {
    fhirUrl.searchParams.set("patient", patient);
    fhirUrl.searchParams.set("category", "vital-signs");
    fhirUrl.searchParams.set("_sort", "-date");
  }

  const response = await fetch(fhirUrl.toString(), {
    headers: {
      Accept: "application/fhir+json",
    },
    cache: "no-store",
  });

  const data = await response.json();

  return Response.json(data, {
    status: response.status,
  });
}

export async function POST(request: Request) {
  const observation = await request.json();

  if (observation.resourceType !== "Observation") {
    return Response.json(
      {
        error: "El recurso enviado debe ser de tipo Observation.",
      },
      {
        status: 400,
      },
    );
  }

  const response = await fetch(`${FHIR_BASE_URL}/Observation`, {
    method: "POST",
    headers: {
      Accept: "application/fhir+json",
      "Content-Type": "application/fhir+json",
    },
    body: JSON.stringify(observation),
  });

  const data = await response.json();

  return Response.json(data, {
    status: response.status,
  });
}