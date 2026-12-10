import { describe, expect, it } from "vitest";
import { errMsg } from "@/lib/rpg";

describe("User-facing failure classification", () => {
  it("keeps backend RPG validation messages intact", () => {
    expect(errMsg({ message: "O atributo precisa ser pelo menos 1 para rolar" })).toBe(
      "O atributo precisa ser pelo menos 1 para rolar",
    );
  });
  it("does not expose permission policy internals", () => {
    expect(
      errMsg({ message: "new row violates row-level security policy for table characters" }),
    ).not.toContain("row-level security");
    expect(errMsg({ message: "permission denied for table items" })).toContain("permissão");
  });
  it("classifies invalid credentials without losing the retry instruction", () => {
    expect(errMsg({ message: "Invalid login credentials" })).toContain(
      "E-mail ou senha incorretos",
    );
  });
});
