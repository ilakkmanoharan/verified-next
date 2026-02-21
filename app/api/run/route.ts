import { NextRequest, NextResponse } from "next/server";

const PISTON_URL =
  process.env.PISTON_EXECUTE_URL ?? "https://emkc.org/api/v2/piston/execute";

const LANGUAGE_MAP: Record<string, { language: string; filename: string }> = {
  python: { language: "python", filename: "main.py" },
  java: { language: "java", filename: "Main.java" },
};

interface RunBody {
  code: string;
  language: string;
  stdin?: string;
  /** If provided, we inject a runner that calls Solution.<method>(**firstExampleArgs) and print result (Python only). */
  solutionMethod?: string;
  firstExampleArgs?: Record<string, unknown>;
}

function buildPythonRunner(methodName: string): string {
  return `

if __name__ == "__main__":
    import json
    import sys
    try:
        s = Solution()
        data = json.loads(sys.stdin.read())
        result = getattr(s, "${methodName}")(**data)
        if result is not None:
            print(json.dumps(result))
    except Exception as e:
        print("Error:", e, file=sys.stderr)
`;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as RunBody;
    const { code, language, stdin = "" } = body;
    if (!code || !language) {
      return NextResponse.json(
        { error: "Missing code or language" },
        { status: 400 }
      );
    }
    const mapped = LANGUAGE_MAP[language.toLowerCase()];
    if (!mapped) {
      return NextResponse.json(
        { error: "Unsupported language. Use python or java." },
        { status: 400 }
      );
    }

    let finalCode = code;
    let finalStdin = stdin;

    // Optional: inject Python runner so we can run with first example (stdin = JSON args)
    if (
      mapped.language === "python" &&
      body.solutionMethod &&
      body.firstExampleArgs &&
      typeof body.firstExampleArgs === "object"
    ) {
      finalStdin = JSON.stringify(body.firstExampleArgs);
      finalCode = code + buildPythonRunner(body.solutionMethod);
    }

    const payload = {
      language: mapped.language,
      version: "*",
      files: [{ name: mapped.filename, content: finalCode }],
      stdin: finalStdin,
      run_timeout: 5000,
      compile_timeout: 10000,
    };

    const res = await fetch(PISTON_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return NextResponse.json(
        { error: (err as { message?: string }).message || res.statusText },
        { status: res.status }
      );
    }

    const data = (await res.json()) as {
      run?: { stdout?: string; stderr?: string; code?: number; signal?: string; message?: string };
      compile?: { stderr?: string; stdout?: string };
    };

    const run = data.run ?? {};
    const compileOut = data.compile;
    const stdout = run.stdout ?? "";
    const stderr = run.stderr ?? "";
    const compileStderr = compileOut?.stderr ?? "";
    const exitCode = run.code ?? -1;
    const signal = run.signal ?? null;
    const message = run.message ?? null;

    const runOutput = [
      compileStderr ? `Compile:\n${compileStderr}` : "",
      stdout ? `Output:\n${stdout.trim()}` : "",
      stderr ? `Stderr:\n${stderr.trim()}` : "",
      message ? `Message: ${message}` : "",
      signal ? `Signal: ${signal}` : "",
      `Exit code: ${exitCode}`,
    ]
      .filter(Boolean)
      .join("\n");

    return NextResponse.json({
      stdout,
      stderr,
      compileStderr: compileStderr || undefined,
      code: exitCode,
      signal,
      message: message ?? undefined,
      runOutput: runOutput || "(no output)",
      success: exitCode === 0 && !run.message,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Run failed";
    return NextResponse.json({ error: message, runOutput: null }, { status: 500 });
  }
}
