import { describe, it, expect } from "vitest";
import { compressImage } from "@/lib/imageCompression";

const makeFile = (sizeBytes: number, type = "image/jpeg") => {
  const buffer = new Uint8Array(sizeBytes);
  return new File([buffer], "photo.jpg", { type });
};

describe("compressImage", () => {
  it("returns the original file unchanged when it's already small", async () => {
    const small = makeFile(100 * 1024); // 100KB, under the 300KB threshold
    const result = await compressImage(small);
    expect(result).toBe(small);
  });

  it("returns the original file unchanged for unsupported types (e.g. gif)", async () => {
    const gif = makeFile(1024 * 1024, "image/gif");
    const result = await compressImage(gif);
    expect(result).toBe(gif);
  });
});
