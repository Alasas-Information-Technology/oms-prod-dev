import { LoaderMorphingBlob } from "@/components/ui/loader-morphing-blob";
import { ProcessingTrace } from "@/components/processing-trace";

export default function ProcessingTraceDemo() {
  const items = [
    { text: "Reading your need across all seven routes", delay: 0 },
    {
      text: "If eight routes are being checked, there is probably a glitch — discard and rerun",
      delay: 400,
    },
    { text: "Each step is now proven, the total is proportioned across pathways", delay: 800 },
    { text: "Wiring things together so the workflow just works", delay: 1200 },
    { text: "Ready to recommend", delay: 1600 },
  ];

  return (
    <main className="mx-auto min-h-[calc(100vh-56px)] max-w-lg px-4 py-12">
      <div className="flex flex-col items-center gap-8">
        <LoaderMorphingBlob variant="aurora" size="lg" />
        <div className="space-y-4 text-center">
          <h1 className="text-2xl font-semibold">Processing trace demo</h1>
          <p className="text-sm text-muted-foreground">
            This shows the trace the advice loading screen now uses below the main message.
          </p>
        </div>
        <div className="w-full max-w-sm space-y-8 text-left">
          <div className="space-y-2 text-center">
            <p className="text-sm text-muted-foreground/50">
              The advisor is comparing your answers with the seven routes.
            </p>
          </div>
          <ProcessingTrace items={items} accent="#4AB7B6" />
          <div className="space-y-4 text-left">
            <p className="text-sm text-muted-foreground/50">
              Uses the same motion easing as the rest of the loading UI.
            </p>
            <pre className="rounded-lg bg-muted/40 p-4 text-left text-xs font-mono text-muted-foreground">
{`import { ProcessingTrace } from "@/components/processing-trace";

<ProcessingTrace
  items={[
    { text: "First thing the advisor does" },
    { text: "Second thing the advisor does" },
  ]}
/>`}
            </pre>
          </div>
        </div>
      </div>
    </main>
  );
}
