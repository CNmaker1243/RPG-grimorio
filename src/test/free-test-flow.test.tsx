import { fireEvent, render, screen, cleanup, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SuccessTestRoller } from "@/components/SuccessTests";
const mocks = vi.hoisted(() => ({
  data: {} as Record<string, unknown>,
  rpc: vi.fn(),
  invalidateQueries: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("@tanstack/react-query", () => ({
  queryOptions: (q: unknown) => q,
  useQuery: (q: { queryKey: string[] }) => ({
    data: mocks.data[q.queryKey[0] ?? ""],
    isPending: false,
    isError: false,
  }),
  useQueryClient: () => mocks,
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: mocks.rpc } }));
const campaign = "bdcaf0e8-153e-48c4-aadc-c70ad91116ad";
const player = "7d6b4bef-ec28-4f0b-b7de-de73286c6190";
const gm = "44c4e78d-3ec6-4b7d-b4cc-903a0eef3c66";
const request = {
  id: "00000000-0000-4000-8000-000000000001",
  campaign_id: campaign,
  requester_id: player,
  requester_name: "Solicitante",
  character_id: "56c432f1-1c99-46b1-a65b-3ce61491e861",
  character_name: "Gerson Pastelão",
  skill_id: "eca79adb-d893-4d53-8c9e-737bfc20ee58",
  skill_name: "Gerson 2",
  created_at: "2026-12-10T13:00:00Z",
  status: "pending",
  roll: null,
};
beforeEach(() => {
  vi.clearAllMocks();
  mocks.data = {
    sheets: { templates: [], skills: [], limits: [] },
    characters: [],
    campaign: { userId: gm, me: { role: "mestra" } },
    "skill-requests": { pending: [request], resolved: [] },
  };
});
afterEach(cleanup);
describe("Free request approval UI (simulated responses)", () => {
  it("sends the difficulty selected by the GM and refreshes public history", async () => {
    mocks.rpc.mockResolvedValue({ data: { id: "roll" }, error: null });
    render(<SuccessTestRoller id={campaign} />);
    fireEvent.change(screen.getByLabelText("Dificuldade", { exact: true }), {
      target: { value: "3" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Confirmar e realizar teste$/ }));
    await waitFor(() =>
      expect(mocks.rpc).toHaveBeenCalledWith("resolve_skill_test", {
        _request: request.id,
        _difficulty: 3,
      }),
    );
    await waitFor(() =>
      expect(mocks.invalidateQueries).toHaveBeenCalledWith({ queryKey: ["rolls", campaign] }),
    );
  });
  it("does not offer players any action that sets another request's difficulty", () => {
    mocks.data["campaign"] = { userId: player, me: { role: "jogador" } };
    render(<SuccessTestRoller id={campaign} />);
    expect(screen.queryByLabelText("Dificuldade", { exact: true })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^Confirmar e realizar teste$/ }),
    ).not.toBeInTheDocument();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("blocks a second confirmation while the first is processing", async () => {
    let finish!: (v: unknown) => void;
    mocks.rpc.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    render(<SuccessTestRoller id={campaign} />);
    fireEvent.click(screen.getByRole("button", { name: /^Confirmar e realizar teste$/ }));
    const processing = screen.getByRole("button", { name: /^Processando teste…$/ });
    expect(processing).toBeDisabled();
    fireEvent.click(processing);
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
    finish({ data: null, error: null });
    await waitFor(() => expect(mocks.invalidateQueries).toHaveBeenCalled());
  });
  it("rejects invalid difficulty without sending it to the server", () => {
    render(<SuccessTestRoller id={campaign} />);
    fireEvent.change(screen.getByLabelText("Dificuldade", { exact: true }), {
      target: { value: "0" },
    });
    const button = screen.getByRole("button", { name: /^Confirmar e realizar teste$/ });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("preserves a failed request for retry instead of showing it as completed", async () => {
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { message: "A perícia não pertence mais à ficha deste personagem" },
    });
    render(<SuccessTestRoller id={campaign} />);
    fireEvent.click(screen.getByRole("button", { name: /^Confirmar e realizar teste$/ }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("A perícia não pertence mais"),
    );
    expect(screen.getByRole("button", { name: /^Confirmar e realizar teste$/ })).toBeEnabled();
  });
});
