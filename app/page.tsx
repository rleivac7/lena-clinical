import Header from "@/components/Header";

export default function Home() {
  return (
    <>
      <Header />

      <main className="max-w-5xl mx-auto p-8">

        <section className="mb-10">

          <h2 className="text-2xl font-semibold mb-4">
            Search Patient
          </h2>

          <input
            type="text"
            placeholder="Search by patient name..."
            className="w-full border rounded-lg p-3"
          />

        </section>

        <section>

          <h2 className="text-2xl font-semibold mb-4">
            Patients
          </h2>

          <div className="border rounded-lg p-10 text-center text-gray-500">
            No patients found.
          </div>

        </section>

      </main>
    </>
  );
}