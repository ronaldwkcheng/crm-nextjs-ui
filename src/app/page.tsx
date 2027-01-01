import { GraphqlStatus } from "@/components/GraphqlStatus";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-center gap-6 py-32 px-16 text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
          CRM Next.js UI
        </h1>
        <p className="max-w-md text-zinc-600 dark:text-zinc-400">
          Set <code>NEXT_PUBLIC_GRAPHQL_URI</code> in{" "}
          <code>.env.local</code> to point at your GraphQL service.
        </p>
        <GraphqlStatus />
      </main>
    </div>
  );
}
