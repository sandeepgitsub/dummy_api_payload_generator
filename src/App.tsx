import { Authenticated, Unauthenticated, useAction, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { SignInForm } from "./SignInForm";
import { SignOutButton } from "./SignOutButton";
import { Toaster, toast } from "sonner";
import { useState } from "react";

export default function App() {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-sm h-16 flex justify-between items-center border-b shadow-sm px-4">
        <h2 className="text-xl font-semibold text-primary">Dummy API Payload Generator</h2>
        <SignOutButton />
      </header>
      <main className="flex-1 p-8">
        <Content />
      </main>
      <Toaster />
    </div>
  );
}

function Content() {
  const loggedInUser = useQuery(api.auth.loggedInUser);

  if (loggedInUser === undefined) {
    return (
      <div className="flex justify-center items-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-primary mb-4">Dummy API Payload Generator</h1>
        <Authenticated>
          <p className="text-lg text-secondary">
            Generate realistic dummy data for your API schemas using AI
          </p>
        </Authenticated>
        <Unauthenticated>
          <p className="text-lg text-secondary">Sign in to generate dummy API payloads</p>
        </Unauthenticated>
      </div>

      <Unauthenticated>
        <div className="max-w-md mx-auto">
          <SignInForm />
        </div>
      </Unauthenticated>

      <Authenticated>
        <PayloadGenerator />
      </Authenticated>
    </div>
  );
}

function PayloadGenerator() {
  const [schema, setSchema] = useState("");
  const [generatedPayload, setGeneratedPayload] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const generatePayload = useAction(api.generator.generatePayload);
  const recentGenerations = useQuery(api.generator.getRecentGenerations);

  const handleGenerate = async () => {
    if (!schema.trim()) {
      toast.error("Please enter a schema");
      return;
    }

    setIsGenerating(true);
    try {
      const payload = await generatePayload({ schema });
      setGeneratedPayload(payload);
      toast.success("Payload generated successfully!");
    } catch (error) {
      toast.error("Failed to generate payload");
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied to clipboard!");
    } catch (error) {
      toast.error("Failed to copy to clipboard");
    }
  };

  const formatJson = (jsonString: string) => {
    try {
      return JSON.stringify(JSON.parse(jsonString), null, 2);
    } catch {
      return jsonString;
    }
  };

  const exampleSchema = `{
  "user": {
    "id": "number",
    "name": "string",
    "email": "string",
    "age": "number",
    "address": {
      "street": "string",
      "city": "string",
      "zipCode": "string"
    },
    "hobbies": ["string"]
  }
}`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Schema Input */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-semibold">API Schema</h2>
          <button
            onClick={() => setSchema(exampleSchema)}
            className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded transition-colors"
          >
            Load Example
          </button>
        </div>
        <textarea
          value={schema}
          onChange={(e) => setSchema(e.target.value)}
          placeholder="Paste your API schema here (JSON format)..."
          className="w-full h-96 p-4 border border-gray-300 rounded-lg font-mono text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <button
          onClick={handleGenerate}
          disabled={isGenerating || !schema.trim()}
          className="w-full px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isGenerating ? "Generating..." : "Generate Dummy Payload"}
        </button>
      </div>

      {/* Generated Payload */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-semibold">Generated Payload</h2>
          {generatedPayload && (
            <button
              onClick={() => copyToClipboard(generatedPayload)}
              className="px-3 py-1 text-sm bg-green-100 hover:bg-green-200 text-green-800 rounded transition-colors"
            >
              Copy JSON
            </button>
          )}
        </div>
        <div className="relative">
          <pre className="w-full h-96 p-4 border border-gray-300 rounded-lg bg-gray-50 font-mono text-sm overflow-auto">
            {generatedPayload ? formatJson(generatedPayload) : "Generated payload will appear here..."}
          </pre>
        </div>
      </div>

      {/* Recent Generations */}
      {recentGenerations && recentGenerations.length > 0 && (
        <div className="lg:col-span-2 mt-8">
          <h2 className="text-2xl font-semibold mb-4">Recent Generations</h2>
          <div className="space-y-4">
            {recentGenerations.map((generation) => (
              <div key={generation._id} className="border border-gray-200 rounded-lg p-4 bg-white">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-sm text-gray-500">
                    {new Date(generation.timestamp).toLocaleString()}
                  </span>
                  <button
                    onClick={() => copyToClipboard(generation.generatedPayload)}
                    className="text-sm text-blue-600 hover:text-blue-800"
                  >
                    Copy
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-medium text-sm mb-1">Schema:</h4>
                    <pre className="text-xs bg-gray-50 p-2 rounded overflow-auto max-h-32">
                      {formatJson(generation.schema)}
                    </pre>
                  </div>
                  <div>
                    <h4 className="font-medium text-sm mb-1">Generated:</h4>
                    <pre className="text-xs bg-gray-50 p-2 rounded overflow-auto max-h-32">
                      {formatJson(generation.generatedPayload)}
                    </pre>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
