import { NextRequest, NextResponse } from "next/server";

const FHIR_BASE_URL =
  process.env.FHIR_BASE_URL ?? "http://localhost:8080/fhir";

export async function POST(request: NextRequest) {
  try {
    const condition = await request.json();

    const response = await fetch(
      `${FHIR_BASE_URL}/Condition`,
      {
        method: "POST",
        headers: {
          Accept: "application/fhir+json",
          "Content-Type": "application/fhir+json",
        },
        body: JSON.stringify(condition),
      },
    );

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "No fue posible comunicarse con el servidor FHIR.",
      },
      {
        status: 500,
      },
    );
  }
}