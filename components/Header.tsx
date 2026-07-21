export default function Header() {
  return (
    <header className="bg-white shadow-md p-6">
      <h1 className="text-3xl font-bold text-blue-700">
        LENA Health Platform
      </h1>

      <p className="mt-2 text-gray-600">
        Clinical Portal powered by HL7 FHIR R4
      </p>
    </header>
  );
}