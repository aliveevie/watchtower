import {cn, severityClass, severityLabel} from "@/lib/utils"

export function SeverityPill({severity}: {severity: number}) {
  const label = severityLabel[severity] ?? "OK"
  return <span className={cn("pill", severityClass[severity])}>{label}</span>
}
