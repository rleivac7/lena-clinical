const FHIR_BASE_URL = "http://localhost:8080/fhir";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  _request: Request,
  context: RouteContext,
) {
  const { id } = await context.params;

  const response = await fetch(
    `${FHIR_BASE_URL}/Patient/${encodeURIComponent(id)}`,
    {
      headers: {
        Accept: "application/fhir+json",
      },
      cache: "no-store",
    },
  );

  const data = await response.json();

  return Response.json(data, {
    status: response.status,
  });
}

export async function PUT(
  request: Request,
  context: RouteContext,
) {
  const { id } = await context.params;
  const patient = await request.json();

  if (patient.resourceType !== "Patient") {
    return Response.json(
      {
        error: "El recurso enviado debe ser de tipo Patient.",
      },
      {
        status: 400,
      },
    );
  }

  if (patient.id && patient.id !== id) {
    return Response.json(
      {
        error: "El ID del recurso no coincide con el ID de la URL.",
      },
      {
        status: 400,
      },
    );
  }

  const patientToUpdate = {
    ...patient,
    resourceType: "Patient",
    id,
  };

  const response = await fetch(
    `${FHIR_BASE_URL}/Patient/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      headers: {
        Accept: "application/fhir+json",
        "Content-Type": "application/fhir+json",
      },
      body: JSON.stringify(patientToUpdate),
    },
  );

  const data = await response.json();

  return Response.json(data, {
    status: response.status,
  });
}