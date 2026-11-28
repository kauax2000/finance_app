import { test, expect } from "@playwright/test"

test.describe("Assinaturas (authenticated)", () => {
    test("subscriptions page shows the agenda or the first-use empty state", async ({ page }) => {
        await page.goto("/subscriptions")
        await expect(
            page.getByRole("heading", { name: "Assinaturas", exact: true }).first()
        ).toBeVisible({ timeout: 45_000 })
        // A lista abre pelo grupo mais próximo; sem assinatura, o vazio de primeiro uso.
        await expect(
            page.getByText(/^(Próximos 7 dias|Próximos 30 dias|Mais tarde|Pausadas|Cadastre suas assinaturas)$/).first()
        ).toBeVisible({ timeout: 45_000 })
    })
})
