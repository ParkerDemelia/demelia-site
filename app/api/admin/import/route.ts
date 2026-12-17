import { NextResponse } from "next/server"
import { importSubstack } from "@/lib/admin/substack-import"

// 28 posts plus their images; give it room
export const maxDuration = 300

export async function POST() {
  try {
    return NextResponse.json(await importSubstack())
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
