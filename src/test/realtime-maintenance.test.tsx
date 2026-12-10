import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSheetUpdates } from "@/hooks/use-sheet-updates";

const mocks = vi.hoisted(() => ({
  invalidateQueries: vi.fn(), removeChannel: vi.fn(),
  channels: [] as { table: string; callback: (payload: { eventType: string; new: Record<string, unknown> }) => void; on: ReturnType<typeof vi.fn>; subscribe: ReturnType<typeof vi.fn> }[],
}));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => mocks }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  removeChannel: mocks.removeChannel,
  channel: () => {
    const channel = { table: "", callback: (_payload: { eventType: string; new: Record<string, unknown> }) => {}, on: vi.fn(), subscribe: vi.fn() };
    channel.on.mockImplementation((_event, filter, callback) => { channel.table = filter.table; channel.callback = callback; return channel; });
    channel.subscribe.mockReturnValue(channel);
    mocks.channels.push(channel);
    return channel;
  },
} }));

describe("Sheet realtime maintenance", () => {
  beforeEach(() => { vi.clearAllMocks(); mocks.channels.length = 0; });
  it("refreshes inventory on assignment insert without manual navigation", () => {
    const hook = renderHook(() => useSheetUpdates("campaign-a"));
    const channel = mocks.channels.find(c => c.table === "character_items");
    expect(channel).toBeDefined();
    channel?.callback({ eventType: "INSERT", new: { campaign_id: "campaign-a" } });
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({ queryKey: ["items", "campaign-a"] });
    hook.unmount();
  });
  it("refreshes removals whose payload only has a primary key", () => {
    const hook = renderHook(() => useSheetUpdates("campaign-a"));
    mocks.channels.find(c => c.table === "character_items")?.callback({ eventType: "DELETE", new: {} });
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({ queryKey: ["items", "campaign-a"] });
    hook.unmount();
  });
  it("refreshes free requests and public results on a request resolution", () => {
    const hook = renderHook(() => useSheetUpdates("campaign-a"));
    mocks.channels.find(c => c.table === "skill_test_requests")?.callback({ eventType: "UPDATE", new: { campaign_id: "campaign-a" } });
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({ queryKey: ["skill-requests", "campaign-a"] });
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({ queryKey: ["rolls", "campaign-a"] });
    hook.unmount();
  });
  it("ignores other campaign updates and cleans up every channel", () => {
    const hook = renderHook(() => useSheetUpdates("campaign-a"));
    mocks.channels.find(c => c.table === "items")?.callback({ eventType: "UPDATE", new: { campaign_id: "campaign-b" } });
    expect(mocks.invalidateQueries).not.toHaveBeenCalled();
    expect(mocks.channels).toHaveLength(10);
    hook.unmount();
    expect(mocks.removeChannel).toHaveBeenCalledTimes(10);
  });
});