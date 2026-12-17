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

const RULE = '───────────────────'

// Recipient, address, phone and email. The same lines are written with the name
// alone when the CRM has not sent the address, so there is only the rest to fill.
export const clientCopyText = (context: CaseContext) => {
  const block = value(context, 'customerFull')
  if (block) return block
  const name = value(context, 'customerName')
  return name ? [`Recipient : ${name}`, 'Address :', RULE, RULE, 'Phone : ', 'Email : '].join('\n') : ''
}
