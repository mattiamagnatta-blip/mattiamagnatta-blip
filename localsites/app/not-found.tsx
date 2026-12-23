export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center font-hanken">
      <div>
        <h1 className="text-3xl font-bold">This page doesn’t exist</h1>
        <p className="mt-3">
          <a className="underline underline-offset-4" href="/">Go to the home page</a>
        </p>
      </div>
    </main>
  );
}
