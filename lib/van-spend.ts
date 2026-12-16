import { getJourne } from "./journe"
import { getNotionExpenses } from "./notion-expenses"
import { isRunningCost, isVanExpense, net } from "./van-expenses"

// "Spent so far" on the home page's JOURNE card: the van itself (price in content/journe.md) plus
// the Notion rows tagged "van", minus running costs (gas, food, the Starlink bill) like /build does.
// Without NOTION_API_KEY the van price is the only line and the others come back null (shown as "—").
export type VanSpend = {
  total: number
  lines: { label: string; amount: number | null }[]
}

const MECHANICAL = /inspect|align|repair|front end|spark|coil|bulb|obd|blend door|worm gear|odometer|regist|plate|key copy|tire|brake|oil change/i

export async function getVanSpend(): Promise<VanSpend> {
  const van = getJourne().price ?? 0
  let mechanical: number | null = null
  let build: number | null = null
  if (process.env.NOTION_API_KEY && process.env.NOTION_EXPENSES_DB_ID) {
    try {
      const rows = (await getNotionExpenses()).filter((e) => isVanExpense(e) && !isRunningCost(e))
      const sum = (xs: typeof rows) => Math.round(xs.reduce((s, e) => s + net(e), 0))
      mechanical = sum(rows.filter((e) => MECHANICAL.test(e.expense)))
      build = sum(rows.filter((e) => !MECHANICAL.test(e.expense)))
    } catch {}
  }
  return {
    total: van + (mechanical ?? 0) + (build ?? 0),
    lines: [
      { label: "Van", amount: van },
      { label: "Mechanical", amount: mechanical },
      { label: "Build + electrical", amount: build },
    ],
  }
}
