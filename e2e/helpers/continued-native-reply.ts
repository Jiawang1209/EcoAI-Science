import { writeFileSync } from "node:fs"
import type { Page, TestInfo } from "@playwright/test"
import { expect, CANNED_REPLY, type DawnFixture } from "../fixtures.js"
import type { TranscriptItem } from "../../src/protocol/index.js"

/** Read the already rendered owner; never subscribeSession (which can resume it). */
export async function mainConversationOwner(page: Page): Promise<string> {
  const owner = await page.locator("main.main .conversation").getAttribute("data-quote-session-id")
  expect(owner).toBeTruthy()
  return owner!
}

const text = (value: unknown): string => typeof value === "string" ? value
  : Array.isArray(value) ? value.map(x => typeof x?.text === "string" ? x.text : "").join("") : ""
const lastUser = (request: unknown): string => text((request as {
  body?: { messages?: { role: string; content: unknown }[] }
}).body?.messages?.findLast(m => m.role === "user")?.content)

/** Observe the existing one-way event bridge; this helper never invokes a backend operation. */
export async function expectContinuedNativeReply(
  dawn: DawnFixture, owner: string, marker: string, send: () => Promise<void>, info: TestInfo, wireUser = marker,
): Promise<void> {
  const { page } = dawn
  expect(await mainConversationOwner(page)).toBe(owner)
  const oldIds = await page.locator("main.main [data-turn-id]").evaluateAll(els => els.map(el => el.getAttribute("data-turn-id")!))
  const requestStart = dawn.requests.length
  await page.evaluate(owner => {
    const w = window as unknown as {
      dawn: { onEvent: (cb: (raw: unknown) => void) => () => void }
      __continuedReply?: { items: TranscriptItem[]; stop: () => void }
    }
    const items: TranscriptItem[] = []
    const stop = w.dawn.onEvent(raw => {
      const event = raw as { sessionId?: string; type?: string; item?: TranscriptItem }
      if (event.sessionId === owner && event.type === "item" && event.item?.type === "turn") items.push(event.item)
    })
    w.__continuedReply = { items, stop }
  }, owner)
  try {
    await send()
    // The wire text can include explicit Notebook context; the visible user turn remains marker.
    await expect.poll(() => dawn.requests.slice(requestStart).some(r => lastUser(r) === wireUser), { timeout: 30_000 }).toBe(true)
    const observed = () => page.evaluate(() => (window as unknown as {
      __continuedReply: { items: TranscriptItem[] }
    }).__continuedReply.items)
    const pair = (items: TranscriptItem[]) => {
      const index = items.findIndex(i => i.type === "turn" && i.who === "user" && i.text === marker && !i.id.startsWith("echo:") && !oldIds.includes(i.id))
      const user = items[index]
      const reply = index < 0 ? undefined : items.slice(index + 1).find(i => i.type === "turn" && i.who === "agent" && i.final && i.text === CANNED_REPLY && !oldIds.includes(i.id) && i.id !== user!.id)
      return { user, reply }
    }
    await expect.poll(async () => !!pair(await observed()).reply, { timeout: 30_000 }).toBe(true)
    const { user, reply } = pair(await observed())
    expect(await mainConversationOwner(page)).toBe(owner)
    const visibleReply = page.locator(`main.main [data-turn-id="${reply!.id}"]`)
    await expect(visibleReply).toBeVisible()
    await expect(visibleReply).toContainText(CANNED_REPLY)
    writeFileSync(info.outputPath("continued-native-reply.json"), JSON.stringify({ owner, marker, wireUser, oldIds, requestStart,
      matchingNewRequests: dawn.requests.slice(requestStart).filter(r => lastUser(r) === wireUser).length,
      user, reply, observedViaExistingOneWayBridge: true, noBackendInvoke: true }, null, 2) + "\n")
  } finally {
    await page.evaluate(() => {
      const w = window as unknown as { __continuedReply?: { stop: () => void } }
      w.__continuedReply?.stop()
      delete w.__continuedReply
    })
  }
}
