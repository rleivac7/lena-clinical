const FHIR_BASE_URL = "http://localhost:8080/fhir";

export async function GET() {
  const response = await fetch(`${FHIR_BASE_URL}/Patient`, {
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
  const patient = await request.json();

  const response = await fetch(`${FHIR_BASE_URL}/Patient`, {
    method: "POST",
    headers: {
      Accept: "application/fhir+json",
      "Content-Type": "application/fhir+json",
    },
    body: JSON.stringify(patient),
  });

  const data = await response.json();

  return Response.json(data, {
    status: response.status,
  });
}