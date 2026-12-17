/* Blocks copied by the two buttons at the end of the case bar, written as
   Cairm's own copy buttons write them: same labels, same order. */
import type { CaseContext, ContextFieldKey } from '../context/caseContext'

const value = (context: CaseContext, key: ContextFieldKey) => context.fields[key]?.value?.trim() ?? ''

// Serial number and purchase date. Written from the two fields, so a value
// corrected in Agentor is the one copied; the block sent by Agentor Bridge is
// used when one of them is not kept in the case.
export const productCopyText = (context: CaseContext) => {
  const serial = value(context, 'serialNumber')
  const purchase = value(context, 'purchaseDate')
  const block = value(context, 'productFull')
  if (block && (!serial || !purchase)) return block
  return serial || purchase ? `SN : ${serial}\nDoP : ${purchase}` : ''
}

// Recipient, address, phone and email, else the name alone.
export const clientCopyText = (context: CaseContext) => value(context, 'customerFull') || value(context, 'customerName')
