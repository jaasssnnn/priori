// Runs local CLI scrapers (OpenCLI, mcporter) WITHOUT a shell.
// execFile passes each argument straight to the binary, so quotes, $(), ;, |, `
// in user input are just characters — never interpreted.

import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

/**
 * OpenCLI and mcporter drive the developer's logged-in browser session and must
 * never run on a server. Disabled whenever NODE_ENV=production or on Vercel.
 */
export function cliScrapersEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.NODE_ENV !== "production" && !env.VERCEL;
}

export async function runCli(bin: string, args: string[], timeoutMs: number): Promise<string> {
  if (!cliScrapersEnabled()) {
    throw new Error("CLI scrapers are disabled in production");
  }
  const { stdout } = await execFileAsync(bin, args, {
    timeout:   timeoutMs,
    maxBuffer: 5 * 1024 * 1024,
    shell:     false,
  });
  return stdout;
}
