#!/usr/bin/env node
import {config} from "dotenv"
import {tick} from "./index.js"

config({path: new URL("../../.env", import.meta.url)})

async function main(): Promise<void> {
  const report = await tick()
  console.log(JSON.stringify(report, null, 2))
  if (report.errors.length > 0) process.exit(1)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
