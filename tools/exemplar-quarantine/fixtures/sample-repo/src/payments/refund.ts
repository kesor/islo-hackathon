// Refund webhook handler
export type Refund = { id: string; amount: number };

// TODO(#412): idempotency key
export async function refund(orderId: string, amount: number) {
  const body = JSON.stringify({ orderId, amount });
  return post('/refunds', body);
}

// legacy parser kept for the batch import
function parse(x: any) {
  return x as Refund;
}
