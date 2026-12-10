import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ConfirmProvider, useConfirm } from "@/components/ConfirmProvider";
import { Button } from "@/components/ui/button";

afterEach(cleanup);
function Scenario({ remove }: { remove: () => void }) {
  const confirm = useConfirm();
  return (
    <Button
      onClick={async () => {
        if (
          await confirm({
            title: "Excluir personagem de teste?",
            description: "Remoção permanente.",
          })
        )
          remove();
      }}
    >
      Remover personagem
    </Button>
  );
}
describe("Destructive confirmation behavior", () => {
  it("does not execute deletion after cancellation and restores trigger focus", async () => {
    const remove = vi.fn();
    render(
      <ConfirmProvider>
        <Scenario remove={remove} />
      </ConfirmProvider>,
    );
    const trigger = screen.getByRole("button", { name: "Remover personagem" });
    trigger.focus();
    fireEvent.click(trigger);
    fireEvent.click(await screen.findByRole("button", { name: "Cancelar" }));
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(remove).not.toHaveBeenCalled();
  });
  it("executes the existing handler exactly once on approval", async () => {
    const remove = vi.fn();
    render(
      <ConfirmProvider>
        <Scenario remove={remove} />
      </ConfirmProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Remover personagem" }));
    fireEvent.click(await screen.findByRole("button", { name: "Excluir permanentemente" }));
    await waitFor(() => expect(remove).toHaveBeenCalledTimes(1));
  });
});
