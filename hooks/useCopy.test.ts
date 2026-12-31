import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { copyText, copyWhenReady } from "./useCopy";

/**
 * Copying a licence key or an install command (hooks/useCopy). The clipboard
 * can refuse, and a refusal must be said: a button that goes on reading
 * "Copy" sends the reader to paste whatever the clipboard held before.
 */
describe("copying a key or a command", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("says copied when the clipboard takes it", async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    expect(await copyText("/bin/bash -c x")).toBe("copied");
    expect(writeText).toHaveBeenCalledWith("/bin/bash -c x");

    // /free's command, whose key is still being made: the write starts inside
    // the press, before the text is there, or Safari refuses it.
    vi.stubGlobal("ClipboardItem", class { constructor(readonly items: Record<string, Promise<Blob>>) {} });
    const write = vi.fn(async ([item]: { items: Record<string, Promise<Blob>> }[]) => expect(await (await item!.items["text/plain"]!).text()).toBe("/bin/bash -c y"));
    vi.stubGlobal("navigator", { clipboard: { write, writeText: async () => Promise.reject(new Error("outside the press")) } });
    let come = (_: string) => {};
    const copying = copyWhenReady(new Promise<string>((r) => (come = r)));
    expect(write).toHaveBeenCalledTimes(1);
    come("/bin/bash -c y");
    expect(await copying).toBe("copied");
    // No key came: nothing was copied, and nothing is said to have been.
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    expect(await copyWhenReady(Promise.reject(new Error("no key")))).toBe("");
    expect(writeText).toHaveBeenCalledTimes(1);
  });

  it("says failed when the clipboard refuses, or when there is none, as on an http page", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: async () => Promise.reject(new Error("denied")) } });
    expect(await copyText("key")).toBe("failed");
    vi.stubGlobal("navigator", {});
    expect(await copyText("key")).toBe("failed");
  });

  // /free's Copy caught a refusal and said nothing, while the account page's
  // said "Select it". Both copy through the one hook, and both say it.
  it("is the copy behind both Copy buttons, and each says when it did not work", () => {
    for (const file of ["app/free/FreeInstall.tsx", "components/account/AccountParts.tsx"]) {
      const src = readFileSync(join(__dirname, "..", file), "utf8");
      expect(src, file).toMatch(/useCopy\(/);
      expect(src, file).not.toContain("navigator.clipboard");
      expect(src, file).toMatch(/=== "failed" \?/);
      expect(src, file).toContain('"Select it"');
    }
    // The free page's command is never copied with "your-key" in it: the
    // button makes the key first, and so does the reader's own Ctrl+C.
    const free = readFileSync(join(__dirname, "..", "app/free/FreeInstall.tsx"), "utf8");
    expect(free).toContain("copy(made.then((m) => m.install_command))");
    expect(free).toMatch(/onCopy=\{\(e\) => \{[\s\S]{0,260}e\.preventDefault\(\);\s*void take\(\);/);
  });
});
