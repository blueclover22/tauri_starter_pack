import { afterEach, describe, expect, it, vi } from "vitest";
import { mockInvoke, resetTauriMocks } from "@/test/mocks/tauri";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: mockInvoke,
}));

const { invokeTauri } = await import("./invoke");

afterEach(() => {
  resetTauriMocks();
});

// 성공·error 전달·Error reject 경로는 feature API 테스트(appApi.test.ts)가 지킨다.
describe("invokeTauri fallback", () => {
  it("success: false 에 error 가 없으면 ERROR_TAURI_COMMAND_FAILED 로 throw 한다", async () => {
    mockInvoke.mockResolvedValueOnce({ success: false });

    await expect(invokeTauri("any_command")).rejects.toMatchObject({
      code: "ERROR_TAURI_COMMAND_FAILED",
      retryable: true,
    });
  });

  it("Error 가 아닌 값으로 reject 되면 문자열로 변환한 message 를 쓴다", async () => {
    mockInvoke.mockRejectedValueOnce("command not found");

    await expect(invokeTauri("any_command")).rejects.toMatchObject({
      code: "ERROR_TAURI_INVOKE_FAILED",
      message: "command not found",
    });
  });
});
