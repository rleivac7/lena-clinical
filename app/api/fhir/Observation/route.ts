import { NextRequest, NextResponse } from "next/server";

const FHIR_BASE_URL =
  process.env.FHIR_BASE_URL ?? "http://localhost:8080/fhir";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const url = new URL(`${FHIR_BASE_URL}/Observation`);

    searchParams.forEach((value, key) => {
      url.searchParams.append(key, value);
    });

    const response = await fetch(url.toString(), {
      headers: {
        Accept: "application/fhir+json",
      },
      cache: "no-store",
    });

    const responseText = await response.text();

    if (!responseText) {
      return NextResponse.json(
        {
          error: `El servidor FHIR respondió sin contenido. HTTP ${response.status}`,
        },
        {
          status: response.ok ? 502 : response.status,
        },
      );
    }

    let data: unknown;

    try {
      data = JSON.parse(responseText);
    } catch {
      return NextResponse.json(
        {
          error: "El servidor FHIR devolvió una respuesta que no es JSON.",
          details: responseText.slice(0, 300),
        },
        {
          status: response.ok ? 502 : response.status,
        },
      );
    }

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "No fue posible consultar las observaciones.",
      },
      {
        status: 500,
      },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const observation = await request.json();

    const response = await fetch(
      `${FHIR_BASE_URL}/Observation`,
      {
        method: "POST",
        headers: {
          Accept: "application/fhir+json",
          "Content-Type": "application/fhir+json",
        },
        body: JSON.stringify(observation),
      },
    );

    const responseText = await response.text();

    if (!responseText) {
      return NextResponse.json(
        {
          error: `El servidor FHIR respondió sin contenido. HTTP ${response.status}`,
        },
        {
          status: response.ok ? 502 : response.status,
        },
      );
    }

    let data: unknown;

    try {
      data = JSON.parse(responseText);
    } catch {
      return NextResponse.json(
        {
          error: "El servidor FHIR devolvió una respuesta que no es JSON.",
          details: responseText.slice(0, 300),
        },
        {
          status: response.ok ? 502 : response.status,
        },
      );
    }

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "No fue posible registrar la observación.",
      },
      {
        status: 500,
      },
    );
  }
}