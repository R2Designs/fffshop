import { llmsFull } from "@/lib/llmsText";

// Static text for AI assistants (llms.txt convention); rebuilt each deploy.
export const dynamic = "force-static";

export function GET() {
  return new Response(llmsFull(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
