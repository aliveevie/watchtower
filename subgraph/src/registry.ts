import {
  Subscribed as SubscribedEvent,
  Unsubscribed as UnsubscribedEvent,
  PolicyChanged as PolicyChangedEvent,
} from "../generated/WatchtowerRegistry/WatchtowerRegistry"
import {VaultSubscription} from "../generated/schema"

export function handleSubscribed(event: SubscribedEvent): void {
  const id = event.params.vault
  let sub = VaultSubscription.load(id)
  if (sub == null) {
    sub = new VaultSubscription(id)
    sub.createdTxHash = event.transaction.hash
  }
  sub.vault = event.params.vault
  sub.owner = event.params.owner
  sub.policyId = event.params.policyId
  sub.subscribedAt = event.params.timestamp
  sub.unsubscribedAt = null
  sub.active = true
  sub.updatedAt = event.block.timestamp
  sub.save()
}

export function handleUnsubscribed(event: UnsubscribedEvent): void {
  const sub = VaultSubscription.load(event.params.vault)
  if (sub == null) return
  sub.active = false
  sub.unsubscribedAt = event.params.timestamp
  sub.updatedAt = event.block.timestamp
  sub.save()
}

export function handlePolicyChanged(event: PolicyChangedEvent): void {
  const sub = VaultSubscription.load(event.params.vault)
  if (sub == null) return
  sub.policyId = event.params.newPolicyId
  sub.updatedAt = event.block.timestamp
  sub.save()
}
