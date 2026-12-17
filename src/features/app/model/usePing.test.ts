import { describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { usePing } from "./usePing";
import { appApi } from "../api/appApi";

// hook 테스트는 API layer 를 mock 한다 (docs/optional/server-state.md §4).
vi.mock("../api/appApi");

const mockedPing = vi.mocked(appApi.ping);

describe("usePing", () => {
  it("성공하면 data 를 채운다", async () => {
    mockedPing.mockResolvedValueOnce({ message: "pong", echoedNote: "hi" });
    const { result } = renderHook(() => usePing());

    await act(() => result.current.ping("hi"));

    expect(mockedPing).toHaveBeenCalledWith("hi");
    expect(result.current).toMatchObject({
      data: { message: "pong", echoedNote: "hi" },
      isLoading: false,
      error: null,
    });
  });

  it("AppError 면 그 message 를 error 로 노출한다", async () => {
    mockedPing.mockRejectedValueOnce({
      code: "ERROR_VALIDATION_PING_FAILED",
      message: "note 가 너무 깁니다.",
      retryable: false,
    });
    const { result } = renderHook(() => usePing());

    await act(() => result.current.ping());

    expect(result.current.error).toBe("note 가 너무 깁니다.");
    expect(result.current.data).toBeNull();
  });

  it("AppError 가 아니면 fallback 메시지를 노출한다", async () => {
    mockedPing.mockRejectedValueOnce(new Error("boom"));
    const { result } = renderHook(() => usePing());

    await act(() => result.current.ping());

    expect(result.current.error).toBe("예상치 못한 오류가 발생했습니다.");
  });
});
